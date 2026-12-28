"""Checks and imports replacement character paintings into art/.

    python tools/import_art.py <folder> [--write] [--sheet <path>]

Without --write, it only inspects the folder, reports what is present, missing,
badly named, wrongly sized, opaque, or touching the border, and writes a contact
sheet so every character can be checked on light and dark backgrounds.

With --write, it imports only complete valid sets, backs up replaced WebP files
into docs/art-before/<date>/, reuses tools/cut_art.py for chroma-key cutouts,
creates a face-centred 4:5 bust crop, and bumps ART_VER in js/gacha.js once.
"""
import argparse
import datetime as dt
import os
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import cut_art  # noqa: E402

# Optional per-character overrides for bust crop: (left, top, width) as fractions of the trimmed cutout.
BUST_OVERRIDES = dict(cut_art.BUST)

# The bust is a crop of the wide painting: left, top and width as fractions of it. The height is 1.25 times the width.
# A character that is not listed gets a bust from the cut out figure.
SCENE_BUST = {
    "attention": (0.525, 0.155, 0.225),
    "black-box": (0.42, 0.08, 0.22),
    "bootstrap-sample": (0.385, 0.046, 0.21),
    "cold-start": (0.567, 0.108, 0.237),
    "confounder": (0.4, 0.03, 0.235),
    "data-leakage": (0.525, 0.135, 0.235),
    "dropout": (0.54, 0.081, 0.251),
    "dummy-variable": (0.588, 0.19, 0.225),
    "early-stopping": (0.541, 0.097, 0.221),
    "fish-ascended": (0.508, 0.052, 0.265),
    "gradient-descent": (0.508, 0.18, 0.231),
    "ground-truth": (0.409, 0.116, 0.185),
    "hallucination": (0.527, 0.112, 0.21),
    "legacy-code": (0.468, 0.055, 0.185),
    "local-minimum": (0.515, 0.107, 0.231),
    "monte-carlo": (0.452, 0.17, 0.2),
    "null-knight": (0.448, 0.235, 0.19),
    "outlier": (0.352, 0.05, 0.235),
    "overfit": (0.448, 0.055, 0.235),
    "p-value": (0.492, 0.2, 0.22),
    "random-forest": (0.505, 0.145, 0.235),
    "recursion": (0.505, 0.012, 0.34),
    "rubber-duck": (0.455, 0.065, 0.19),
    "sea-monster": (0.535, 0.17, 0.262),
    "synthetic-data": (0.46, 0.235, 0.24),
}

PART_RATIOS = {
    "wide": 16 / 9,
    "back": 16 / 9,
    "tall": 9 / 16,
    "cut": 3 / 4,
    "eyes": 21 / 9,
}
KNOWN_PARTS = tuple(PART_RATIOS.keys())
RATIO_TOL = 0.08
NAME_RE = re.compile(r"^([a-z0-9-]+)-(wide|tall|cut|back|eyes)\.png$")


def parse_pool(gacha_js: Path):
    """Reads character entries and their flags from js/gacha.js."""
    text = gacha_js.read_text(encoding="utf-8")
    chars = {}
    pat = re.compile(r'\{\s*id:\s*"([a-z0-9-]+)",\s*r:\s*(\d+),([^}]*)\}')
    for m in pat.finditer(text):
        cid, tier, rest = m.group(1), int(m.group(2)), m.group(3)
        if tier < 4:
            continue
        chars[cid] = {
            "r": tier,
            "art": bool(re.search(r"\bart\s*:\s*1\b", rest)),
            "eyes": tier >= 5 and cid != "synthetic-data",
            "scene": True,
        }
    return chars


def read_art_targets(art_dir: Path):
    """Reads output dimensions and median byte weights from the existing art/ WebP files."""
    targets = {
        "wide": {"size": (1920, 1080), "bytes": 160_000},
        "back": {"size": (1920, 1080), "bytes": 130_000},
        "tall": {"size": (1080, 1920), "bytes": 170_000},
        "eyes": {"size": (2100, 900), "bytes": 120_000},
        "bust": {"size": (560, 700), "bytes": 50_000},
        "cut": {"max_h": 1800, "bytes": 170_000},
    }
    sizes = {k: [] for k in targets}
    weights = {k: [] for k in targets}
    if not art_dir.is_dir():
        return targets
    for p in sorted(art_dir.glob("*.webp")):
        stem = p.stem
        kind = "cut"
        for suffix in ("-wide", "-back", "-tall", "-eyes", "-bust"):
            if stem.endswith(suffix):
                kind = suffix[1:]
                break
        with Image.open(p) as im:
            sizes[kind].append(im.size)
        weights[kind].append(p.stat().st_size)
    for k, vals in weights.items():
        if vals:
            targets[k]["bytes"] = int(np.median(vals))
    for k in ("wide", "back", "tall", "eyes", "bust"):
        if sizes[k]:
            targets[k]["size"] = max(set(sizes[k]), key=sizes[k].count)
    if sizes["cut"]:
        targets["cut"]["max_h"] = int(max(h for _, h in sizes["cut"]))
    return targets


def check_checkerboard(rgb: np.ndarray):
    """Detects a painted fake checkerboard around the corners of an opaque cutout."""
    h, w, _ = rgb.shape
    patch = rgb[0:min(48, h), 0:min(48, w)].astype(np.float32)
    sat = patch.max(axis=2) - patch.min(axis=2)
    lum = patch.mean(axis=2)
    grey_frac = float((sat < 14).mean())
    if grey_frac < 0.85:
        return False
    return float(lum.std()) > 10.0 and float(lum.max() - lum.min()) > 22.0


def analyze_cutout(path: Path):
    """Inspects transparency, chroma key background, and border contact on a cutout PNG."""
    issues = []
    with Image.open(path) as raw:
        has_alpha_mode = "A" in raw.getbands()
        if has_alpha_mode:
            rgba = np.asarray(raw.convert("RGBA"))
            alpha = rgba[..., 3]
            transparent_frac = float((alpha < 250).mean())
        else:
            rgba = np.asarray(raw.convert("RGBA"))
            alpha = rgba[..., 3]
            transparent_frac = 0.0
        rgb = rgba[..., :3]
        mode = "transparent"
        if transparent_frac < 0.05:
            tl = rgb[4, 4] if rgb.shape[0] > 4 and rgb.shape[1] > 4 else rgb[0, 0]
            is_green = int(tl[1]) > 180 and int(tl[0]) < 90 and int(tl[2]) < 90
            is_magenta = int(tl[0]) > 180 and int(tl[2]) > 180 and int(tl[1]) < 90
            if is_green or is_magenta:
                mode = "chroma-green" if is_green else "chroma-magenta"
            elif check_checkerboard(rgb):
                mode = "checkerboard"
                issues.append("cutout appears to have a painted checkerboard instead of real transparency")
            else:
                mode = "opaque"
                issues.append("cutout has no real transparency and no flat green or magenta background")
        if mode == "transparent":
            ys, xs = np.where(alpha > 20)
            if len(xs) == 0:
                issues.append("cutout is completely empty")
            else:
                pad = 2
                h, w = alpha.shape
                if xs.min() <= pad or ys.min() <= pad or xs.max() >= w - 1 - pad or ys.max() >= h - 1 - pad:
                    issues.append("figure touches the border of the cutout image")
    return mode, issues


def clean_transparent_cutout(path: Path, max_h: int):
    """Keeps real RGBA transparency, drops tiny stray specks, and trims with 8 px margin."""
    im = Image.open(path).convert("RGBA")
    arr = np.asarray(im).copy()
    alpha = arr[..., 3]
    from scipy import ndimage
    label, n = ndimage.label(alpha > 25)
    if n > 0:
        counts = ndimage.sum_labels(np.ones_like(alpha, dtype=np.int32), label, np.arange(n + 1))
        arr[counts[label] < 60, 3] = 0
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 12)
    if len(xs) == 0:
        return im
    out = despill(Image.fromarray(arr, "RGBA")).crop((max(int(xs.min()) - 8, 0), max(int(ys.min()) - 8, 0), int(xs.max()) + 9, int(ys.max()) + 9))
    if out.height > max_h:
        new_w = max(1, round(out.width * max_h / out.height))
        out = out.resize((new_w, max_h), Image.LANCZOS)
    return out


def despill(im: Image.Image):
    """Takes the green or magenta of the old background out of the half transparent edge and out of the invisible pixels."""
    from scipy import ndimage
    a = np.asarray(im.convert("RGBA")).astype(np.int16).copy()
    r, g, b, alpha = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    edge = (alpha > 0) & (alpha < 250)
    green = edge & (g > np.maximum(r, b) + 12)
    g[green] = np.maximum(r, b)[green] + 6
    magenta = edge & (np.minimum(r, b) > g + 28)
    over = (np.minimum(r, b) - g - 10)[magenta]
    r[magenta] -= over
    b[magenta] -= over
    # Invisible pixels take the colour of the nearest solid one, because resizing and WebP mix neighbours.
    near = ndimage.distance_transform_edt(alpha < 200, return_distances=False, return_indices=True)
    hidden = alpha < 24
    a[hidden, :3] = a[near[0], near[1]][hidden, :3]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def prepare_cutout(path: Path, max_h: int, mode: str):
    """Produces a trimmed RGBA cutout using cut_art.py for chroma keys or direct cleaning for RGBA."""
    if mode.startswith("chroma-"):
        out = cut_art.cut(str(path))
        if out.height > max_h:
            new_w = max(1, round(out.width * max_h / out.height))
            out = out.resize((new_w, max_h), Image.LANCZOS)
        return out
    return clean_transparent_cutout(path, max_h)


def estimate_bust_box(cid: str, cut_im: Image.Image):
    """Finds a 4:5 head-and-shoulders crop, checking BUST_OVERRIDES first."""
    w, h = cut_im.size
    if cid in BUST_OVERRIDES:
        lx, ty, cw = BUST_OVERRIDES[cid]
        x0 = round(lx * w)
        y0 = round(ty * h)
        bw = max(64, round(cw * w))
        bh = round(bw * 1.25)
        return (max(0, x0), max(0, y0), min(w, x0 + bw), min(h, y0 + bh))

    # Inspect the upper 45% of the silhouette to locate the head centre and shoulder span.
    arr = np.asarray(cut_im.convert("RGBA"))
    alpha = arr[..., 3] > 80
    top_end = max(16, int(h * 0.42))
    rows = alpha[:top_end]
    row_sums = rows.sum(axis=1)
    valid_rows = np.where(row_sums > max(8, w * 0.06))[0]
    if len(valid_rows) == 0:
        bw = round(min(w, h * 0.8) * 0.62)
        x0 = (w - bw) // 2
        return (x0, 0, x0 + bw, min(h, round(bw * 1.25)))

    head_y0 = int(valid_rows[0])
    sample_band = rows[head_y0:min(top_end, head_y0 + int(h * 0.22))]
    col_sums = sample_band.sum(axis=0)
    dense = np.where(col_sums > max(4, sample_band.shape[0] * 0.22))[0]
    if len(dense) > 0:
        cx = float(np.average(np.arange(w), weights=np.maximum(col_sums, 0)))
        span = float(dense[-1] - dense[0])
    else:
        cx = w / 2
        span = w * 0.48
    bw = int(np.clip(span * 1.18, w * 0.42, w * 0.78))
    bh = round(bw * 1.25)
    y0 = max(0, head_y0 - round(bh * 0.04))
    if y0 + bh > h:
        y0 = max(0, h - bh)
    x0 = int(np.clip(round(cx - bw / 2), 0, max(0, w - bw)))
    return (x0, y0, min(w, x0 + bw), min(h, y0 + bh))


def make_bust(cid: str, wide_path, cut_im: Image.Image, size):
    """Crops the bust from the wide painting, or from the cut out figure when no crop is listed."""
    if cid in SCENE_BUST and wide_path:
        wide = Image.open(wide_path).convert("RGB")
        lx, ty, bw = SCENE_BUST[cid]
        x0, y0, w = lx * wide.width, ty * wide.height, bw * wide.width
        return wide.crop((round(x0), round(y0), round(x0 + w), round(y0 + w * 1.25))).resize(size, Image.LANCZOS)
    return cut_im.crop(estimate_bust_box(cid, cut_im)).convert("RGBA").resize(size, Image.LANCZOS)


def save_webp_near_weight(im: Image.Image, dest: Path, target_bytes: int, is_rgba: bool = False):
    """Saves WebP adjusting quality within [78, 92] so file size stays near the target weight."""
    best_q = 88
    best_diff = float("inf")
    tmp = dest.with_suffix(".tmp.webp")
    for q in (90, 86, 82, 78):
        kw = {"format": "WEBP", "quality": q, "method": 5}
        if is_rgba:
            kw["alpha_quality"] = 90
        im.save(tmp, **kw)
        sz = tmp.stat().st_size
        diff = abs(sz - target_bytes)
        if diff < best_diff:
            best_diff = diff
            best_q = q
        if sz <= target_bytes * 1.18:
            break
    kw = {"format": "WEBP", "quality": best_q, "method": 5}
    if is_rgba:
        kw["alpha_quality"] = 90
    im.save(dest, **kw)
    if tmp.exists():
        tmp.unlink()
    return best_q, dest.stat().st_size


def paste_fit(sheet: Image.Image, src: Image.Image, box, bg):
    """Pastes an image scaled inside box on a solid background."""
    x, y, bw, bh = box
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((x, y, x + bw, y + bh), fill=bg)
    if src is None:
        return
    im = src.copy()
    im.thumbnail((bw - 8, bh - 8), Image.LANCZOS)
    px = x + (bw - im.width) // 2
    py = y + (bh - im.height) // 2
    if im.mode == "RGBA":
        sheet.paste(im, (px, py), im)
    else:
        sheet.paste(im, (px, py))


def build_contact_sheet(entries, dest: Path):
    """Renders one contact sheet with bust, hero, card, cut in, wide, and tall tiles per character."""
    cols = [("Bust", 136), ("Hero light", 150), ("Card dark", 150), ("Cut in", 210), ("Wide", 210), ("Tall", 110)]
    label_w = 180
    pad = 12
    row_h = 172
    head_h = 44
    total_w = label_w + sum(w + pad for _, w in cols) + pad
    total_h = head_h + max(1, len(entries)) * (row_h + pad) + pad
    sheet = Image.new("RGB", (total_w, total_h), (24, 34, 52))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()
    cx = label_w
    for title, cw in cols:
        draw.text((cx + 4, 14), title, fill=(230, 240, 250), font=font)
        cx += cw + pad
    ry = head_h
    for entry in entries:
        cid = entry["id"]
        status = "READY" if entry["ready"] else "SKIP"
        col = (94, 224, 165) if entry["ready"] else (255, 126, 140)
        draw.text((14, ry + 56), cid, fill=(255, 255, 255), font=font)
        draw.text((14, ry + 78), status, fill=col, font=font)
        x = label_w
        paste_fit(sheet, entry.get("bust"), (x, ry, cols[0][1], row_h), (234, 246, 253))
        x += cols[0][1] + pad
        paste_fit(sheet, entry.get("cut"), (x, ry, cols[1][1], row_h), (234, 246, 253))
        x += cols[1][1] + pad
        paste_fit(sheet, entry.get("cut"), (x, ry, cols[2][1], row_h), (14, 36, 66))
        x += cols[2][1] + pad
        paste_fit(sheet, entry.get("eyes"), (x, ry, cols[3][1], row_h), (14, 36, 66))
        x += cols[3][1] + pad
        paste_fit(sheet, entry.get("wide"), (x, ry, cols[4][1], row_h), (14, 36, 66))
        x += cols[4][1] + pad
        paste_fit(sheet, entry.get("tall"), (x, ry, cols[5][1], row_h), (14, 36, 66))
        ry += row_h + pad
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest)


def bump_art_version(gacha_js: Path):
    """Increments var ART_VER = "..." in js/gacha.js so browsers load fresh paintings."""
    text = gacha_js.read_text(encoding="utf-8")
    m = re.search(r'(var\s+ART_VER\s*=\s*")(\d+)(";\s*)', text)
    if not m:
        print("Warning: could not find ART_VER in", gacha_js)
        return None
    old_v = int(m.group(2))
    new_v = old_v + 1
    updated = text[:m.start(2)] + str(new_v) + text[m.end(2):]
    gacha_js.write_text(updated, encoding="utf-8")
    return old_v, new_v


def scan_folder(folder: Path, pool: dict):
    """Scans input PNG files and flags bad filenames, missing parts, shapes, and cutout faults."""
    found = {}
    bad_names = []
    for p in sorted(folder.rglob("*.png")):
        rel = p.relative_to(folder).as_posix()
        name = p.name
        if name.endswith("-steps.png") or name == "contact-sheet.png":
            continue
        if any(ch.isupper() for ch in name) or " " in name:
            bad_names.append(f"{rel} (uppercase letters or spaces in filename)")
            continue
        m = NAME_RE.match(name)
        if not m:
            bad_names.append(f"{rel} (does not match <id>-<part>.png)")
            continue
        cid, part = m.group(1), m.group(2)
        found.setdefault(cid, {})[part] = p
    reports = []
    for cid in sorted(found):
        parts = found[cid]
        meta = pool.get(cid)
        required = ["wide", "tall", "cut", "back"] + (["eyes"] if (meta and meta["eyes"]) else [])
        missing = [r for r in required if r not in parts]
        issues = []
        sizes = {}
        cut_mode = "unknown"
        if meta is None:
            issues.append("character id not found in POOL (tier 4+)")
        for part, path in sorted(parts.items()):
            with Image.open(path) as im:
                w, h = im.size
            sizes[part] = (w, h)
            want = PART_RATIOS[part]
            got = w / max(1, h)
            if abs(got - want) / want > RATIO_TOL:
                issues.append(f"{part}: wrong shape {w}x{h} (ratio {got:.2f}, expected ~{want:.2f})")
            if part == "cut":
                cut_mode, c_issues = analyze_cutout(path)
                issues.extend(c_issues)
        ready = not missing and not issues
        reports.append({
            "id": cid,
            "parts": parts,
            "missing": missing,
            "sizes": sizes,
            "cut_mode": cut_mode,
            "issues": issues,
            "ready": ready,
            "meta": meta,
        })
    return reports, bad_names


def main():
    ap = argparse.ArgumentParser(description="Inspect and safely import character paintings.")
    ap.add_argument("folder", help="Folder containing <id>-wide/tall/cut/back/eyes.png files")
    ap.add_argument("--write", action="store_true", help="Replace complete valid sets in art/")
    ap.add_argument("--sheet", help="Custom output path for the contact sheet PNG")
    ap.add_argument("--art-dir", default=str(REPO / "art"), help="Destination art directory")
    ap.add_argument("--gacha-js", default=str(REPO / "js" / "gacha.js"), help="Path to js/gacha.js")
    ap.add_argument("--backup-dir", default=str(REPO / "docs" / "art-before"), help="Backup root directory")
    args = ap.parse_args()

    folder = Path(args.folder).resolve()
    art_dir = Path(args.art_dir).resolve()
    gacha_js = Path(args.gacha_js).resolve()
    today = dt.date.today().isoformat()
    backup_root = Path(args.backup_dir).resolve() / today
    sheet_path = Path(args.sheet).resolve() if args.sheet else (backup_root / "contact-sheet.png" if args.write else folder / "contact-sheet.png")

    if not folder.is_dir():
        print(f"Error: folder not found: {folder}", file=sys.stderr)
        return 2

    pool = parse_pool(gacha_js)
    targets = read_art_targets(art_dir)
    reports, bad_names = scan_folder(folder, pool)

    print(f"Mode: {'WRITE' if args.write else 'DRY RUN (report only)'}")
    print(f"Targets from {art_dir}: wide={targets['wide']['size']}, tall={targets['tall']['size']}, back={targets['back']['size']}, eyes={targets['eyes']['size']}, bust={targets['bust']['size']}, cut_max_h={targets['cut']['max_h']}")
    if bad_names:
        print("Bad filenames:")
        for b in bad_names:
            print("  -", b)
    if not reports:
        print("No valid character PNG files found.")
        return 1

    sheet_entries = []
    wrote_any = False
    for rep in reports:
        cid = rep["id"]
        parts = rep["parts"]
        print(f"\n[{cid}] {'READY' if rep['ready'] else 'INCOMPLETE / HAS ISSUES'}")
        print("  present:", ", ".join(sorted(parts.keys())) or "none")
        if rep["missing"]:
            print("  missing:", ", ".join(rep["missing"]))
        for p_name, sz in sorted(rep["sizes"].items()):
            extra = f" ({rep['cut_mode']})" if p_name == "cut" else ""
            print(f"  {p_name}: {sz[0]}x{sz[1]}{extra}")
        for iss in rep["issues"]:
            print("  ISSUE:", iss)

        # Build preview images for the contact sheet without modifying art/.
        entry = {"id": cid, "ready": rep["ready"]}
        cut_preview = None
        if "cut" in parts and rep["cut_mode"] in ("transparent", "chroma-green", "chroma-magenta"):
            cut_preview = prepare_cutout(parts["cut"], targets["cut"]["max_h"], rep["cut_mode"])
            entry["bust"] = make_bust(cid, parts.get("wide"), cut_preview, targets["bust"]["size"])
            entry["cut"] = cut_preview
        for k in ("wide", "tall", "eyes"):
            if k in parts:
                entry[k] = Image.open(parts[k]).convert("RGB").resize(targets[k]["size"], Image.LANCZOS)
        sheet_entries.append(entry)

        if not args.write:
            continue
        if not rep["ready"]:
            print("  SKIPPED on --write (incomplete or invalid set)")
            continue

        backup_root.mkdir(parents=True, exist_ok=True)
        for existing in sorted(art_dir.glob(f"{cid}*.webp")):
            if existing.stem == cid or any(existing.stem == f"{cid}-{s}" for s in ("wide", "tall", "back", "eyes", "bust")):
                shutil.copy2(existing, backup_root / existing.name)

        # Save all outputs matching existing art/ dimensions and byte weight.
        for p_name in ("wide", "back", "tall", "eyes"):
            if p_name not in parts:
                continue
            out_im = Image.open(parts[p_name]).convert("RGB").resize(targets[p_name]["size"], Image.LANCZOS)
            q, sz = save_webp_near_weight(out_im, art_dir / f"{cid}-{p_name}.webp", targets[p_name]["bytes"])
            print(f"  wrote {cid}-{p_name}.webp q={q} {sz // 1024} KB")
        q, sz = save_webp_near_weight(cut_preview, art_dir / f"{cid}.webp", targets["cut"]["bytes"], is_rgba=True)
        print(f"  wrote {cid}.webp q={q} {sz // 1024} KB")
        q, sz = save_webp_near_weight(entry["bust"], art_dir / f"{cid}-bust.webp", targets["bust"]["bytes"], is_rgba=entry["bust"].mode == "RGBA")
        print(f"  wrote {cid}-bust.webp q={q} {sz // 1024} KB")
        if rep["meta"] and not rep["meta"]["art"]:
            print(f"  NOTE: flip art/eyes/scene to 1 for '{cid}' in js/gacha.js when ready.")
        wrote_any = True

    build_contact_sheet(sheet_entries, sheet_path)
    print(f"\nContact sheet: {sheet_path}")

    if args.write and wrote_any:
        res = bump_art_version(gacha_js)
        if res:
            print(f"Updated ART_VER in {gacha_js.name}: {res[0]} -> {res[1]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
