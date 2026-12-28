"""Sounds for js/entrance.js and two small cues, built from the voices in make_sounds.py.

Usage: python tools/make_entrance_sounds.py [name ...]
Times are seconds from the first frame of the entrance and follow the timings in js/entrance.js.
"""
import sys
import tempfile
from pathlib import Path

import numpy as np

import make_sounds as M
from make_sounds import (FS, add, bell, bubble, celesta, cinema_space, creak, env_curve, fade, falling_sub, grain,
                         impact_body, koto, living, noise, phase, shape, splash, sweep, time, wood)

# The camera tour of js/entrance.js lasts 3.15 s. What happens after it in a UR scene starts that much later than 1.86 s.
LATE = 1.29
LENGTH = {"star-job-application": 6.0, "star-sea-monster": 6.1, "star-synthetic-data": 5.9, "star-dummy-variable": 6.1,
          "tour": 4.4, "unlock": .42, "lock": .3}


def whip(d, rng, up=True):
    t = time(d)
    return (.8*noise(d, rng, 260, 2600) + .35*sweep(d, rng, up)) * np.sin(np.pi*t/d)**2.2


def thump(d, hz=52):
    t = time(d)
    return np.sin(phase(hz*(1+.7*np.exp(-t/.03)), t))*shape(t, .004, .11)


def shoji(d, rng):
    # A light wooden door on its rail: a dry run with small knocks.
    t = time(d)
    return noise(d, rng, 240, 2100)*env_curve(t, .05, .07)*(.62+.38*np.sin(2*np.pi*31*t)**2)


def tour(put, rng, notes, gain=1):
    for i, at in enumerate((0, 1.03, 2.08)):
        put("texture", whip(.56, rng, i != 1), at, .30*gain, (-.5, .5, 0)[i])
        put("body", celesta(notes[i], 1.2, .5), at+.22, .30*gain, (-.3, .3, 0)[i])


def scene(name):
    d = LENGTH[name]; t = time(d); rng = np.random.default_rng(6100+list(LENGTH).index(name))
    L = {k: np.zeros((len(t), 2)) for k in ("sub", "body", "texture", "tail", "dry")}

    def put(layer, x, at=0, g=1, pan=0):
        add(L[layer], x, at, g, pan)

    if name == "star-job-application":
        # A cheerful little ladder climbs with the letter, and the stamp cuts it off.
        tour(put, rng, (69, 73, 76))
        put("texture", whip(.86, rng), 1.92+LATE, .55, .35)
        for i, n in enumerate((69, 73, 76, 81, 85, 88)):
            put("body", koto(n, .7, rng), 2.02+LATE+i*.19, .34+.03*i, -.4+i*.16)
        put("tail", living([57, 61, 64], 1.45, rng, "strings", .5, .06), 1.95+LATE, .30)
        put("dry", whip(.13, rng), 3.27+LATE, .32)
        put("dry", impact_body(.42, rng, 1.2), 3.42+LATE, 1.05); put("dry", wood(.2, rng, 128), 3.42+LATE, .72); put("sub", falling_sub(.8, 66, 40), 3.42+LATE, .72)
        put("body", bell(57, .8, .4, .25), 3.80+LATE, .30); put("body", bell(53, .9, .5, .25), 4.05+LATE, .30)
        put("texture", whip(.5, rng, False), 3.94+LATE, .34, -.3); put("dry", grain(.12, rng, 500, 3200, .03), 4.46+LATE, .20, .3)
    elif name == "star-sea-monster":
        for i, at in enumerate((0, 1.03, 2.08)):
            put("texture", whip(.62, rng, False), at, .26, (-.5, .5, 0)[i])
        put("sub", falling_sub(3.1+LATE, 50, 36, True), 0, .55); put("texture", noise(3.1+LATE, rng, 60, 480)*env_curve(time(3.1+LATE), .5, .3), 0, .15)
        for at in (.30, .62, 1.40, 1.72, 2.50, 2.82, 2.12+LATE, 2.38+LATE, 2.74+LATE, 2.94+LATE):
            put("sub", thump(.3), at, .62); put("dry", thump(.2, 118), at, .20)
        tt = time(1.15)
        growl = sum(np.sin(phase((58+7*np.sin(2*np.pi*.9*tt))*h, tt)+h)/h**.8 for h in range(1, 14))*(.55+.45*np.sin(2*np.pi*23*tt))
        put("body", growl*env_curve(tt, .25, .4), 2.02+LATE, .11)
        put("body", bell(75, .5, .2, .9), 2.08+LATE, .24, .2); put("dry", grain(.05, rng, 900, 4000, .012), 2.66+LATE, .14)
        # The tab, the seal and what was waiting behind it.
        put("dry", grain(.03, rng, 1500, 7000, .006), 3.09+LATE, .7); put("dry", bell(88, .16, .04, 1.4), 3.10+LATE, .34); put("dry", wood(.12, rng, 420), 3.16+LATE, .55)
        hiss = time(1.3); put("texture", noise(1.3, rng, 2300, 9000)*np.exp(-hiss/.42)*np.minimum(hiss/.004, 1), 3.17+LATE, .36, .15)
        put("sub", falling_sub(1.1, 74, 37), 3.28+LATE, 1.0); put("body", impact_body(.8, rng, 1.2), 3.28+LATE, .85); put("texture", splash(1.2, rng, 1.1), 3.30+LATE, .55, -.25)
        for i in range(22):
            put("texture", bubble(.11, rng), 3.25+LATE+i*.05+rng.uniform(0, .03), .20, rng.uniform(-.8, .8))
        put("tail", living([45, 52, 57], 1.4, rng, "brass", .10, .7), 3.28+LATE, .40)
    elif name == "star-synthetic-data":
        tour(put, rng, (81, 76, 78), .8)
        # Three pulls on a dry pulley, paper that rattles, one unimpressed fish and a scanner.
        for i, at in enumerate((1.98+LATE, 2.32+LATE, 2.68+LATE)):
            put("dry", creak(.21, rng, 330+i*70, 900+i*120), at, .42, -.15+i*.15); put("dry", wood(.12, rng, 205+i*18), at+.20, .46)
            put("texture", noise(.24, rng, 1500, 6200)*env_curve(time(.24), .01, .16)*(.4+.6*np.sin(2*np.pi*27*time(.24))**2), at+.08, .16, .2)
            put("body", koto((57, 61, 64)[i], .5, rng), at, .30)
        for j, at in enumerate((3.12+LATE, 3.19+LATE)):
            put("texture", bubble(.2, rng), at, .5, .25)
        put("texture", splash(.42, rng, .7), 3.13+LATE, .30, .2); put("body", bell(62, .4, .16, .3), 3.42+LATE, .20)
        s = time(.62); put("texture", (.5*np.sin(phase(380+900*s/.62, s))+.25*np.sin(phase(761+1800*s/.62, s)))*env_curve(s, .05, .08), 3.74+LATE, .10)
        for at in (3.74+LATE, 4.36+LATE):
            b = time(.13); put("dry", (np.sin(phase(1760, b))+.28*np.sin(phase(3520, b)))*env_curve(b, .004, .02), at, .24)
    elif name == "star-dummy-variable":
        # A music box that only knows two notes, and three pairs of doors.
        for i, at in enumerate((0, 1.03, 2.08)):
            put("texture", whip(.56, rng, i != 1), at, .20, (-.5, .5, 0)[i])
        box = [81, 88, 81, 88, 81, 85, 88, 81, 88, 81, 88, 85, 81, 88, 93, 88, 85, 81, 88, 81, 85, 88, 93, 88]
        for i, n in enumerate(box):
            put("body", celesta(n, .75, .30)+.35*bell(n+12, .75, .09, .2), .12+i*.215, .27, -.35+.7*(i % 2))
        put("tail", living([57, 61, 64], 3.5+LATE, rng, "strings", .9, 1.0), 1.2, .24)
        for i, at in enumerate((2.42+LATE, 2.96+LATE, 3.50+LATE)):
            put("dry", shoji(.40, rng), at, .42+.04*i); put("dry", wood(.16, rng, 190-i*16), at+.40, .72+.08*i, -.4); put("dry", wood(.16, rng, 204-i*16), at+.415, .62+.08*i, .4)
        put("tail", living([69, 73, 76], 1.2, rng, "choir", .3, .5), 3.55+LATE, .30)
        p = time(.3); put("dry", noise(.3, rng, 900, 5200)*env_curve(p, .06, .18), 4.30+LATE, .13, .1)
    elif name == "tour":
        tour(put, rng, (69, 76, 73), 1.1)
        put("texture", whip(1.0, rng), 3.10, .42); put("sub", falling_sub(1.1, 60, 40, True), 3.15, .4)
        put("tail", living([57, 64, 69], 1.6, rng, "strings", .5, .6), 2.60, .40); put("body", celesta(81, .9, .4), 3.62, .26)
    elif name == "unlock":
        put("dry", grain(.03, rng, 900, 5200, .008), 0, .5); put("dry", wood(.1, rng, 520), .05, .5); put("dry", bell(83, .34, .10, .8), .07, .38); put("dry", bell(88, .30, .10, .6), .13, .30)
    elif name == "lock":
        put("dry", grain(.03, rng, 700, 4200, .008), 0, .5); put("dry", wood(.14, rng, 300), .05, .7); put("dry", bell(71, .2, .05, .8), .05, .26)
    y = L["sub"]+L["dry"]+cinema_space(L["body"]+L["texture"]+L["tail"], .10, .15, .20)
    end = .30 if d > 2 else .08
    y *= np.interp(t, [0, d-end, d], [1, 1, .03])[:, None]
    y = fade(y, .001, .02)
    w = env_curve(t, .002, .03)[:, None]
    return y-w*y.sum(axis=0)/w.sum()


def render(name):
    long = LENGTH[name] > 2
    y = M.plain_master(scene(name), -19.0 if long else -20.0)
    path = M.OUT/(name+".mp3")
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp)/"master.wav"
        M.wav24(wav, y)
        M.run(["-i", wav, "-ac", 2 if long else 1, "-ar", 44100, "-c:a", "libmp3lame", "-b:a", "96k" if long else "64k", path])
    x = M.decode(path); k = 441
    level = 20*np.log10(np.maximum(np.sqrt(np.mean(x[:len(x)//k*k].reshape(-1, k, 2)**2, axis=(1, 2))), 1e-5))
    print(name, "bytes", path.stat().st_size, "seconds", round(len(x)/44100, 2), "peak dB", round(M.peak(path and x), 1), "LUFS", round(M.lufs(x, 44100), 1),
          "per 0.2 s", " ".join(str(int(level[i:i+20].max())) for i in range(0, len(level), 20)), flush=True)


if __name__ == "__main__":
    # The themes of the UR cards belong to make_ur_themes.py, so a bare run leaves them alone.
    for n in sys.argv[1:] or [n for n in LENGTH if not n.startswith("star-")]:
        render(n)
