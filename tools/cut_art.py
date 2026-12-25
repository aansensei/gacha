"""Cuts the character pictures out of their flat green or magenta background.

    python tools/cut_art.py <folder with the PNG files> <output folder>

Writes <id>.webp (the whole figure, trimmed), <id>-bust.webp (head and shoulders, for
the album and the result strips) and <id>-eyes.webp for the close-ups.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage


# where the head and shoulders are: left, top and width as parts of the trimmed picture, always 4 to 5
BUST = {
    "cold-start": (0.2, 0, 0.62), "confounder": (0.24, 0, 0.5), "fish-ascended": (0.2, 0, 0.72),
    "ground-truth": (0.16, 0, 0.72), "local-minimum": (0.24, 0.42, 0.36), "null-knight": (0.2, 0, 0.56),
    "p-value": (0.22, 0, 0.5), "random-forest": (0.27, 0.05, 0.62), "rubber-duck": (0.1, 0, 0.6),
}
# pictures that have a green of their own
GREEN = {"null-knight"}


def cut(path):
    p = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    green = p[4, 4, 1] > 128
    back = np.array([0, 255, 0] if green else [255, 0, 255], np.float32)
    # how much of the background colour is in each pixel, from 0 to 1
    if green:
        key = p[..., 1] - np.maximum(p[..., 0], p[..., 2])
    else:
        key = np.minimum(p[..., 0], p[..., 2]) - p[..., 1]
    key = np.clip(key / 255, 0, 1)
    # only pixels that touch the background can be see-through, so a green leaf inside the figure stays solid
    label, n = ndimage.label(key > 0.07, np.ones((3, 3)))
    peak = ndimage.maximum(key, label, np.arange(n + 1))
    peak[0] = 0
    zone = (peak > 0.45)[label]
    # gaps between hair, rings and strings are often a duller shade: measure them against their own shade
    key = np.where(zone, np.clip(key / np.where(peak > 0.45, np.minimum(peak, 0.94), 1)[label], 0, 1), key)
    a = np.where(zone, 1 - key, 1)
    a = np.clip((a - 0.06) / 0.9, 0, 1)
    c = np.where(a[..., None] > 0.02, (p - (1 - a[..., None]) * back) / np.maximum(a[..., None], 0.02), 0)
    c = np.clip(c, 0, 255)
    # take the last tint of the background out of the outline
    edge = ndimage.binary_dilation(a < 0.98, iterations=3)
    if green:
        c[..., 1] = np.where(edge, np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2])), c[..., 1])
    else:
        spill = np.maximum(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0) * edge
        c[..., 0] -= spill
        c[..., 2] -= spill
    if green and os.path.basename(path)[:-4] not in GREEN:
        c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
    # specks that belong to nothing
    label, n = ndimage.label(a > 0.1)
    size = ndimage.sum_labels(np.ones_like(a), label, np.arange(n + 1))
    a[(size < 60)[label]] = 0
    im = Image.fromarray(np.dstack([c, a * 255]).round().astype(np.uint8), "RGBA")
    y, x = np.where(a > 0.05)
    return im.crop((max(x.min() - 8, 0), max(y.min() - 8, 0), x.max() + 9, y.max() + 9))


if __name__ == "__main__":
    src, out = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if not name.endswith(".png"):
            continue
        path = os.path.join(src, name)
        if name.endswith("-eyes.png"):
            im = Image.open(path).convert("RGB").resize((2100, 900), Image.LANCZOS)
        else:
            im = cut(path)
        to = os.path.join(out, name[:-4] + ".webp")
        im.save(to, quality=90, method=5)
        if name[:-4] in BUST:
            x, y, w = (BUST[name[:-4]][0] * im.width, BUST[name[:-4]][1] * im.height, BUST[name[:-4]][2] * im.width)
            bust = im.crop((round(x), round(y), round(x + w), round(y + w * 1.25))).resize((560, 700), Image.LANCZOS)
            bust.save(to[:-5] + "-bust.webp", quality=88, method=5)
        print(name, im.size, os.path.getsize(to) // 1024, "KB")
