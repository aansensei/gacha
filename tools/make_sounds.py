"""Render the original fishing sounds, diagnostic plots and UR sequence."""

import argparse
import json
import math
import shutil
import struct
import subprocess
import tempfile
import wave
import zlib
from pathlib import Path

import numpy as np
from scipy import signal

FS = 48000
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "audio"
QC = ROOT / "tools" / "sound-qc"
# The delivered songs are read-only inputs, never generator outputs.
PROTECTED_SONGS = {"theme", "market-loop"}
NAMES = {
    "sea": 24, "tap": .09, "dive": 1.5, "approach": 1.9, "bite": .45,
    "reel": 2, "upgrade": .9, "snap": 1, "awake": 1.6, "breach": .9,
    "cutin": 1.2, "flip": 1.1, "stamp": .35, "reveal-low": .5,
    "reveal-sr": 1.2, "reveal-ssr": 2.6, "reveal-ur": 6, "coins": .8,
}
NEW_NAMES = {
    "press": .12, "hover": .05, "cast": .7, "cast-ten": .9,
    "open": .35, "close": .25, "filter": .08, "turn": .4,
    "new": .45, "land": .22, "haul": 1.4, "denied": .35,
    "count": .05, "approve": .5, "bankrupt": 1.6,
    "poke-1": .3, "poke-2": .3, "poke-3": .3,
    "milestone": 1.6, "skip": .35, "theme": 48.0,
}
ALL_NAMES = {**NAMES, **NEW_NAMES}
STEREO_NEW = {"haul", "milestone", "theme"}
LOOPS = {"sea", "reel", "theme"}
IMPACTS = {"tap", "bite", "snap", "stamp", "flip", "reveal-ssr", "reveal-ur", "press", "filter", "land", "approve", "count", "new"}
TARGETS = {
    "sea": -30, "reveal-ssr": -14, "reveal-ur": -14,
    "hover": -27, "count": -25, "filter": -22, "press": -20,
    "open": -19, "close": -19, "turn": -19, "land": -19, "skip": -19,
    "new": -18, "denied": -18, "poke-1": -18, "poke-2": -18, "poke-3": -18,
    "approve": -17.5, "cast": -17.5, "cast-ten": -17,
    "haul": -17, "milestone": -17, "bankrupt": -17, "theme": -24,
}
FF = shutil.which("ffmpeg")


def time(d):
    return np.arange(round(d * FS)) / FS


def freq(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def phase(f, t):
    return 2 * np.pi * (f * t if np.ndim(f) == 0 else np.cumsum(f) / FS)


def unit(x):
    return x / max(np.sqrt(np.mean(x*x)), 1e-10)


def fade(x, a=.002, b=.002):
    x = x.copy()
    for secs, start in ((a, True), (b, False)):
        n = min(len(x), round(secs * FS))
        if n > 1:
            w = np.sin(np.linspace(0, np.pi/2, n))**2
            if x.ndim == 2:
                w = w[:, None]
            if start:
                x[:n] *= w
            else:
                x[-n:] *= w[::-1]
    return x


def shape(t, attack=.01, release=.3):
    return np.minimum(t/max(attack, .0001), 1) * np.exp(-t/release)


def noise(d, rng, lo, hi, periodic=False):
    x = rng.standard_normal(len(time(d)))
    if periodic:
        f = np.fft.rfftfreq(len(x), 1/FS)
        w = (1-np.exp(-(f/max(lo,1))**4))*np.exp(-(f/hi)**4)
        return unit(np.fft.irfft(np.fft.rfft(x)*w, n=len(x)))
    return unit(signal.sosfilt(signal.butter(2, [lo, hi], "bandpass", fs=FS, output="sos"), x))


def stereo(x, pan=0):
    return x[:, None] * np.sqrt([1-pan, 1+pan])[None, :]


def add(y, x, at=0, gain=1, pan=0, wrap=False):
    if x.ndim == 1:
        x = stereo(x, pan)
    i = round(at * FS)
    if wrap:
        np.add.at(y, (i + np.arange(len(x))) % len(y), gain*x)
    elif i < len(y):
        n = min(len(x), len(y)-i)
        y[i:i+n] += gain*x[:n]


def bell(note, d, decay=.32, bright=.8):
    t = time(d); p = phase(freq(note), t)
    return shape(t, .0015, decay)*(np.sin(p+bright*np.exp(-t/.11)*np.sin(2.0*p)) + .18*np.sin(2.76*p)*np.exp(-t/.12))


def celesta(note, d, decay=.28):
    t = time(d); p = phase(freq(note), t)
    return shape(t, .003, decay)*(np.sin(p)+.28*np.sin(2*p)*np.exp(-t/.09)+.09*np.sin(4.03*p)*np.exp(-t/.055))


def koto(note, d, rng):
    n = len(time(d)); period = max(2, FS / freq(note)); length = round(period-.5)
    exc = rng.uniform(-1, 1, length)
    exc -= exc.mean()
    out = np.zeros(n)
    # The delay line recirculates a damped string excitation.
    for i in range(n):
        if i < length:
            out[i] = exc[i]
        else:
            out[i] = .996*(out[i-length]+out[max(0,i-length-1)])/2
    return fade(out, .001, .015)


def pad(notes, d, choir=False, attack=.08, release=.25):
    t = time(d); y = np.zeros((len(t), 2))
    for i, note in enumerate(notes):
        f = freq(note)
        for ch, det in enumerate((-.003, .003)):
            p = phase(f*(1+det), t)
            saw = sum(np.sin(h*p + .15*np.sin(2*np.pi*(.7+i*.16)*t)) / h for h in range(1, 17))
            if choir:
                bands = [(350, 800, .8), (1050, 1650, .42), (1800, 2300, .13)]
                v = sum(w * signal.sosfilt(signal.butter(2, [a,b], "bandpass", fs=FS, output="sos"), saw) for a,b,w in bands)
                v += .14*np.sin(p)
            else:
                v = .65*np.sin(p) + .18*np.sin(2*p) + .14*saw
            y[:, ch] += v / np.sqrt(len(notes))
    envelope = np.minimum(t/max(attack,.001), 1) * np.minimum((d-t)/max(release,.001), 1)
    return y*envelope[:, None]


def bass(note, d, decay=.45):
    t = time(d); p = phase(freq(note), t)
    return shape(t, .003, decay)*(np.sin(p)+.35*np.sin(2*p)+.19*np.sin(4*p))


def drum(d, rng, heavy=1):
    t = time(d); p = phase(61+115*np.exp(-t/.036),t)
    return shape(t,.0005,.15)*(.92*np.sin(p)+.25*np.sin(2.2*p)) * heavy + .19*noise(d,rng,500,2800)*shape(t,.0006,.024)


def sweep(d, rng, up=True):
    t=time(d); f=250+3400*(t/d)**1.7 if up else 3500-3200*(t/d)**.65
    n=noise(d,rng,150,7500)
    # A narrow swept resonance colours a broad air sound.
    carrier=np.sin(phase(f,t))
    env=(.08+.92*np.sin(np.pi*np.clip(t/d,0,1))**.65)
    return (.32*n + .18*n*carrier + .13*carrier)*env


def splash(d, rng, bright=1):
    t=time(d)
    wet=.5*noise(d,rng,170,1800)*np.exp(-t/.16)
    hiss=.18*bright*noise(d,rng,1500,6800)*np.exp(-t/.21)
    plop=.7*np.sin(phase(230*np.exp(-t/.11)+75,t))*np.exp(-t/.075)
    return (wet+hiss+plop)*np.minimum(t/.002,1)


def bubble(d, rng):
    t=time(d); a=rng.uniform(240,850)
    return np.sin(phase(a*(1+.55*t/d),t))*shape(t,.004,.029)


def room_ir():
    rng=np.random.default_rng(817)
    t=time(1.8); ir=np.zeros((len(t), 2))
    for ch in range(2):
        n=noise(1.8,rng,180,7800)
        ir[:,ch]=n*np.exp(-t*6.91/1.8)*(.35+.65*np.minimum(t/.045,1))
        ir[:round(.019*FS),ch]=0
        for at, a in ((.023,.7),(.041,.5),(.073,.32),(.112,.19)):
            ir[round((at+ch*.003)*FS),ch]+=a*40
        ir[:,ch]/=np.sqrt(np.sum(ir[:,ch]**2))
    return ir


IR=room_ir()


def room(y, wet, loop=False):
    if not wet:
        return y
    r=np.zeros_like(y)
    for c in range(2):
        x=signal.fftconvolve(.76*y[:,c]+.24*y[:,1-c],IR[:,c])
        r[:,c]=x[:len(y)]
        if loop:
            rest=x[len(y):]
            for i in range(0,len(rest),len(y)):
                z=rest[i:i+len(y)]
                r[:len(z),c]+=z
    return y+wet*r


def make_theme(d, rng):
    # The delivered home theme is an immutable input rather than a generated cue.
    raise ValueError("Delivered songs cannot be regenerated")


def legacy_make(name, second=False):
    if name in PROTECTED_SONGS:
        raise ValueError("Delivered songs cannot be regenerated")
    d=ALL_NAMES[name]; t=time(d); y=np.zeros((len(t),2))
    rng=np.random.default_rng(6500+list(ALL_NAMES).index(name))
    wet=.14
    if name=="sea":
        for c in range(2):
            n=noise(d,rng,80,2100,True)
            wind=noise(d,rng,500,5700,True)
            a=.50+.34*np.sin(2*np.pi*t/6+c*.55)+.12*np.sin(2*np.pi*t/4+c*1.1)
            y[:,c]=.19*n*a+.047*wind*(.7+.3*np.cos(2*np.pi*t/12+c))
        for i,(at,note) in enumerate([(3.8,81),(9.7,78),(15.2,85),(20.8,76)]):
            add(y,bell(note,1.8,.55,.46),at,.024,(-1)**i*.55,True)
        wet=.25
    elif name=="tap":
        add(y,drum(d,rng),0,.22)
        add(y,np.sin(phase(470+620*t/d,t))*shape(t,.0005,.016),0,.55)
        add(y,noise(d,rng,900,3100)*shape(t,.0005,.012),0,.16)
        wet=.025
    elif name=="dive":
        add(y,sweep(.76,rng,False),0,.61,-.18)
        add(y,splash(.75,rng,.6),.75,.8)
        for i in range(10):
            at=.81+i*.059
            add(y,bubble(.11,rng),at,.16*(1-i/14),rng.uniform(-.65,.65))
        filtered=signal.sosfilt(signal.butter(2,1000,fs=FS,output="sos"),y,axis=0)
        transition=np.clip((t-.84)/.035,0,1)[:,None]
        y=y*(1-transition)+filtered*transition
    elif name=="approach":
        p=phase(2.1+3.5*t/d,t)
        pulse=(.45+.55*np.sin(p)**6)*(.19+.81*t/d)
        add(y,(np.sin(phase(freq(38),t))+.38*np.sin(phase(freq(50),t)))*pulse,0,.45)
        add(y,pad([50,57],d,attack=.6,release=.08),0,.24)
        add(y,noise(d,rng,120,700)*(.04+.16*t/d),0,.25)
    elif name=="bite":
        add(y,noise(.12,rng,650,3600)*shape(time(.12),.0005,.014),0,.59)
        add(y,drum(.16,rng),0,.27 if second else .16)
        for i,note in enumerate([81,86]):
            add(y,bell(note,.29,.085 if second else .11,.58 if second else 1.15),.055*i,.75,(-1)**i*.19)
            if second: add(y,celesta(note-12,.19,.09),.055*i,.32)
        wet=.08 if second else .16
    elif name=="reel":
        for i in range(28):
            click=drum(.07,rng)*.27+noise(.07,rng,600,3300)*shape(time(.07),.0005,.012)*.40
            add(y,click,i/14,.77,(-1)**i*.21,True)
        # Integer-cycle FM resets seamlessly, with a periodic pitch contour.
        w=2*np.pi*t/d
        for c in range(2):
            p=2*np.pi*294*t + 2.4*np.sin(w+c*.12) + .75*np.sin(2*w)
            y[:,c]+=.074*(np.sin(p)+.32*np.sin(2*p))*(.65+.35*np.sin(w-np.pi/2))
        if second:
            for start in (.0,1.0):
                tt=time(1.28)
                p=phase(249+46*tt/1.28,tt)
                add(y,(np.sin(p)+.22*np.sin(2*p))*np.sin(np.pi*tt/1.28)**2,start,.039,.18 if start else -.18,True)
        wet=.075
    elif name=="upgrade":
        add(y,drum(.35,rng),0,.48 if second else .30)
        notes=[62,66,69,74,78,81,86] if second else [62,66,69,74,78,81]
        for i,note in enumerate(notes):
            at=.068*i
            add(y,koto(note,.35,rng),at,.38,(-1)**i*.32)
            add(y,bell(note+12 if note<76 else note,.48,.17,.52 if second else .92),at,.27,(-1)**i*.32)
        if second:
            add(y,pad([74,78,81],.5,attack=.03,release=.27),.37,.18)
        wet=.24
    elif name=="snap":
        add(y,noise(.09,rng,450,5200)*shape(time(.09),.0003,.009),0,1)
        add(y,drum(.12,rng),0,.43)
        add(y,np.sin(phase(110,t))*shape(t,.07,.55),0,.012)
        wet=.012
    elif name=="awake":
        f=55+36*np.sin(np.pi*t/d)
        add(y,(np.sin(phase(f,t))+.37*np.sin(phase(f*3,t)))*(.04+.96*np.sin(np.pi*t/(2*d))**2),0,.61)
        whale=phase(160+95*np.sin(np.pi*t/d)**1.4,t)
        add(y,(np.sin(whale+.37*np.sin(2*whale))+.33*np.sin(2*whale))*(.03+.97*np.sin(np.pi*t/d)**1.5),0,.48 if second else .28)
        add(y,pad([50,57,62,69] if second else [50,57],d,True,.42,.035),0,.56 if second else .35)
        if second:
            y*=np.minimum((d-t)/.04,1)[:,None]
        wet=.24
    elif name=="breach":
        add(y,sweep(.55,rng,True),0,.70)
        add(y,splash(.62,rng,1.25 if second else .7),.28,.90)
        add(y,drum(.42,rng),.28,.36)
        for i,note in enumerate([74,81,86]):
            add(y,bell(note,.45,.14,.43),.31+i*.045,.19 if second else .08,(-1)**i*.4)
        wet=.18
    elif name=="cutin":
        add(y,sweep(.33,rng,True),0,.69,-.45)
        add(y,drum(.65,rng),.18,.95)
        add(y,bell(74,.8,.25,.95),.18,.25)
        add(y,noise(.65,rng,1200,5800)*shape(time(.65),.005,.15),.18,.23)
        add(y,sweep(.32,rng,False),.88,.58,.55)
    elif name=="flip":
        for i,at in enumerate([0,.10,.19]):
            dt=.055; tt=time(dt)
            add(y,noise(dt,rng,2000,7500)*shape(tt,.0006,.016),at,.72,(-1)**i*.6)
            add(y,bell(86+i,.09,.026,.9),at,.28)
        add(y,drum(.35,rng),.365,.60)
        add(y,pad([62,66,69,74],.70,attack=.01,release=.30),.365,.36)
        add(y,bell(86,.70,.21,.72),.365,.60)
        wet=.14
    elif name=="stamp":
        add(y,drum(d,rng,1.3),0,1)
        add(y,noise(.15,rng,150,1750)*shape(time(.15),.0005,.035),0,.48)
        add(y,np.sin(phase(400-175*t/d,t))*shape(t,.0005,.046),0,.40 if second else .26)
        wet=.06
    elif name=="reveal-low":
        add(y,splash(.3,rng,.55),0,.58)
        add(y,celesta(66,.43,.13),.065,.48)
        wet=.09
    elif name=="reveal-sr":
        for i,note in enumerate([69,74,78]):
            add(y,bell(note,.75,.25,.58),i*.145,.64,(-1)**i*.28)
        add(y,pad([62,66,69],.8,attack=.035,release=.27),.27,.37)
        wet=.22
    elif name=="reveal-ssr":
        add(y,drum(.55,rng),0,.55)
        for i,(at,note) in enumerate([(0,74),(.125,78),(.25,81),(.5,85),(.75,83),(1,81),(1.25,86)]):
            add(y,bell(note,1,.31,.74),at,.52,(-1)**i*.34)
            add(y,koto(note-12,.55,rng),at,.38,(-1)**i*.3)
        add(y,pad([50,62,66,69,74],2.25,attack=.06,release=.75),0,.43)
        add(y,bass(38,1.2),0,.38)
        add(y,bell(90,1.2,.45,.40),1.35,.25,.4)
        wet=.28
    elif name=="reveal-ur":
        add(y,drum(.8,rng),0,.95)
        add(y,splash(.65,rng,.7),0,.28)
        add(y,bass(38,1.8,.7),0,.53)
        add(y,pad([50,62,66,69,74],2.8,attack=.035,release=.48),0,.52)
        add(y,pad([50,57,62,66,69],2.8,True,.07,.45),0,.65 if second else .38)
        melody=[(0,74),(.25,78),(.50,81),(.875,76),(1.25,83),(1.75,81),(2.60,85),(2.95,90),(3.5,88),(4.05,86)]
        for i,(at,note) in enumerate(melody):
            add(y,bell(note,1.5,.50 if second else .37,.55 if second else .95),at,.60,(-1)**i*.23)
            add(y,celesta(note-12,1.0,.3),at,.31)
            add(y,koto(note-12,.65,rng),at,.34,(-1)**i*.38)
        add(y,drum(.8,rng),2.6,.82)
        add(y,bass(45,1.5,.65),2.6,.40)
        add(y,pad([57,62,66,69,73,78],1.7,attack=.025,release=.48),2.60,.58)
        add(y,pad([50,62,66,69,74,78],2.1,True,.08,.9),3.9,.66 if second else .4)
        add(y,pad([50,57,62,66,69,74],2.1,attack=.08,release=1.1),3.9,.62)
        for i,note in enumerate([93,90,88,86,81,78]):
            add(y,bell(note,.9,.26,.35),4.05+i*.19,.16,(-1)**i*.62)
        wet=.32 if second else .21
    elif name=="coins":
        for i in range(22):
            note=rng.choice([74,76,78,81,83,86,90])
            at=.022*i+rng.uniform(0,.014)
            add(y,bell(note,.33,.075,.59),at,.20+rng.uniform(0,.11),rng.uniform(-.65,.65))
        add(y,noise(.36,rng,800,4400)*shape(time(.36),.008,.10),0,.08)
    elif name=="press":
        add(y,drum(d,rng,.85),0,.38)
        add(y,np.sin(phase(310+260*t/d,t))*shape(t,.0006,.022),0,.55)
        add(y,noise(.06,rng,500,2400)*shape(time(.06),.0005,.016),0,.24)
        wet=.03
    elif name=="hover":
        add(y,noise(d,rng,650,2400)*shape(t,.004,.010),0,.58)
        add(y,noise(d,rng,2500,4600)*shape(t,.005,.008),0,.12)
        add(y,np.sin(phase(630-110*t/d,t))*shape(t,.004,.009),0,.12)
        wet=.01
    elif name=="cast":
        add(y,sweep(.42,rng,True),0,.75)
        add(y,noise(.45,rng,1200,5600)*shape(time(.45),.04,.16),.16,.28)
        add(y,np.sin(phase(480-160*t/d,t))*shape(t,.002,.04),.02,.18)
        wet=.10
    elif name=="cast-ten":
        add(y,sweep(.62,rng,True),0,.72,-.25)
        add(y,sweep(.58,rng,False),.18,.48,.25)
        for i in range(5):
            at=.34+i*.07
            add(y,np.sin(phase(220+i*18,time(.14)))*shape(time(.14),.001,.035),at,.20,rng.uniform(-.4,.4))
            add(y,noise(.09,rng,900,4200)*shape(time(.09),.001,.02),at,.14)
        wet=.14
    elif name=="open":
        add(y,sweep(.22,rng,True),0,.34)
        add(y,noise(.25,rng,800,3600)*shape(time(.25),.01,.08),0,.22)
        add(y,celesta(74,.28,.12),.03,.42)
        add(y,celesta(81,.26,.11),.11,.46)
        wet=.14
    elif name=="close":
        add(y,sweep(.18,rng,False),0,.30)
        add(y,celesta(81,.18,.08),.01,.36)
        add(y,celesta(74,.22,.09),.07,.40)
        wet=.10
    elif name=="filter":
        add(y,noise(.04,rng,1400,5400)*shape(time(.04),.0004,.008),0,.55)
        add(y,np.sin(phase(620+260*t/d,t))*shape(t,.001,.012),0,.35)
        wet=.02
    elif name=="turn":
        add(y,noise(.24,rng,700,3800)*np.sin(np.pi*np.clip(time(.24)/.24,0,1))**1.1,0,.62)
        add(y,drum(.14,rng,.75),.20,.50)
        add(y,celesta(78,.22,.08),.20,.22)
        wet=.08
    elif name=="new":
        add(y,drum(.22,rng,.9),0,.58)
        add(y,bell(86,.42,.18,.52),.02,.65)
        add(y,celesta(93,.34,.14),.08,.36)
        wet=.18
    elif name=="land":
        add(y,drum(.16,rng,.95),0,.72)
        add(y,noise(.08,rng,600,2600)*shape(time(.08),.0005,.018),0,.65)
        add(y,np.sin(phase(370-100*t/d,t))*shape(t,.001,.028),0,.48)
        wet=.05
    elif name=="haul":
        add(y,noise(1.1,rng,180,2400)*np.sin(np.pi*np.clip(time(1.1)/1.1,0,1))**1.2,0,.16)
        for i,note in enumerate([62,66,69,74,78]):
            add(y,koto(note,1.2,rng),.04*i,.32,(-1)**i*.35)
            add(y,celesta(note+12 if note<70 else note,1.15,.42),.04*i,.25,(-1)**i*.25)
        add(y,pad([50,62,66,69,74],1.3,False,.09,.55),0,.40)
        wet=.26
    elif name=="denied":
        add(y,celesta(69,.22,.10),0,.52)
        add(y,celesta(64,.28,.13),.11,.55)
        add(y,np.sin(phase(196,time(.18)))*shape(time(.18),.01,.07),.11,.20)
        wet=.10
    elif name=="count":
        add(y,noise(d,rng,1650,4200)*shape(t,.004,.010),0,.43)
        add(y,bell(86,.048,.009,.19)*np.minimum(time(.048)/.004,1),0,.23)
        wet=.01
    elif name=="approve":
        add(y,drum(.26,rng,1.25),0,.90)
        add(y,noise(.12,rng,180,1900)*shape(time(.12),.0005,.030),0,.45)
        add(y,bell(86,.40,.14,.42),.10,.52)
        add(y,bell(93,.35,.12,.36),.15,.46)
        wet=.08
    elif name=="bankrupt":
        # A sad little brassy slide downward followed by one rolling coin.
        tt=time(1.05)
        f=np.interp(tt,[0,.24,.34,.52,.65,.81,.92,1.05],[146.8,146.8,138.6,138.6,130.8,130.8,110,82])
        env=np.minimum(tt/.03,1)*np.where(tt<.92,1,np.exp(-(tt-.92)/.08))
        p=phase(f,tt)
        tuba=(.65*np.sin(p)+.32*np.sin(2*p)+.18*np.sin(3*p)+.09*np.sin(4*p))*env
        tuba=signal.sosfilt(signal.butter(2,720,fs=FS,output="sos"),tuba)
        add(y,tuba,0,.78)
        for i in range(9):
            at=.95+i*.055*(1-i*.05)
            add(y,bell(93+((i%2)*2),.10,.024,.35),at,.14*(1-i/12))
        add(y,impact_body(.15,rng,.22),1.43,.11)
        wet=.14
    elif name in ("poke-1","poke-2","poke-3"):
        idx={"poke-1":0,"poke-2":1,"poke-3":2}[name]
        f0=[360,440,320][idx]
        f1=[620,290,540][idx]
        f2=[480,520,390][idx]
        f=np.where(t<.12,f0+(f1-f0)*(t/.12),f1+(f2-f1)*((t-.12)/.18))
        p=phase(f,t)
        v=(np.sin(p)+.35*np.sin(2*p))*shape(t,.006,.095)
        add(y,v,0,.62)
        add(y,bubble(.14,rng),.02+idx*.03,.42)
        wet=.10
    elif name=="milestone":
        for i,note in enumerate([69,74,78,81,86]):
            add(y,bell(note,1.1,.34,.52),i*.09,.48,(-1)**i*.30)
            add(y,koto(note-12,.6,rng),i*.09,.28,(-1)**i*.25)
        add(y,pad([62,66,69,74],1.45,False,.05,.55),.08,.36)
        wet=.24
    elif name=="skip":
        add(y,sweep(.20,rng,True),0,.55)
        add(y,noise(.16,rng,2200,7600)*shape(time(.16),.002,.045),.01,.36)
        add(y,splash(.22,rng,.55),.14,.52)
        wet=.09
    y=room(y,wet, name in LOOPS)
    # A high-mid shelf keeps glass, noise and transients comfortable on small speakers.
    if name in LOOPS:
        f=np.fft.rfftfreq(len(y),1/FS)
        weight=1-.29*np.exp(-.5*((f-3700)/1250)**2)
        y=np.fft.irfft(np.fft.rfft(y,axis=0)*weight[:,None],n=len(y),axis=0)
    else:
        harsh=signal.sosfilt(signal.butter(2,[2500,5000],"bandpass",fs=FS,output="sos"),y,axis=0)
        y-=.29*harsh
    y-=y.mean(axis=0)
    if name not in LOOPS:
        y=fade(y,.0005 if name in IMPACTS else .002,.012 if name in NEW_NAMES else .002)
        if name=="bite":
            end=round(.40*FS); y[end:]=0; y[end-round(.015*FS):end]*=np.linspace(1,0,round(.015*FS))[:,None]
        if name=="flip":
            y[round(.245*FS):round(.365*FS)]=0
            y[round(.24*FS):round(.245*FS)]*=np.linspace(1,0,round(.005*FS))[:,None]
        # Removing residual mean with a tapered correction preserves zero endpoints.
        w=np.ones(len(y)); n=min(round(.002*FS),len(y)//2); w[:n]=np.linspace(0,1,n); w[-n:]=np.linspace(1,0,n)
        if name=="bite": w[round(.40*FS):]=0
        if name=="flip": w[round(.245*FS):round(.365*FS)]=0
        y-=w[:,None]*y.sum(axis=0)/w.sum()
    return y


def lufs(x, fs=FS):
    if fs != FS:
        g=math.gcd(fs, FS); x=signal.resample_poly(x,FS//g,fs//g,axis=0)
    z=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0)
    z=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],z,axis=0)
    p=np.sum(z*z,axis=1); n=round(.4*FS)
    if len(p)<n:
        return -0.691+10*np.log10(max(p.mean(),1e-20))
    sums=np.concatenate(([0],np.cumsum(p)))
    i=np.arange(0,len(p)-n+1,round(.1*FS))
    e=(sums[i+n]-sums[i])/n
    e=e[e>10**((-70+.691)/10)]
    if not len(e): return -70.
    e=e[e>e.mean()/10]
    return -0.691+10*np.log10(max(e.mean(),1e-20))


def peak(x):
    return 20*np.log10(max(np.max(np.abs(signal.resample_poly(x,4,1,axis=0))),1e-12))


def master(y,target,loop=False,cap=-2.1):
    # The soft ceiling controls transients without changing intentional silence.
    ceiling=10**(cap/20)
    y=y*10**((target-lufs(y))/20)
    for _ in range(5):
        p=peak(y)
        if p>cap:
            y=ceiling*np.tanh(y/ceiling)
        delta=target-lufs(y)
        if abs(delta)<.16: break
        y*=10**(delta/20)
    y*=min(1,10**((cap-peak(y))/20))
    if loop:
        y-=y.mean(axis=0)
        n=round(.05*FS)
        e=np.sum(y*y,axis=1)
        extended=np.tile(e,3)
        cum=np.concatenate(([0.],np.cumsum(extended)))
        i=np.arange(len(y),2*len(y),11)
        before=(cum[i]-cum[i-n])/n
        after=(cum[i+n]-cum[i])/n
        jump=np.max(np.abs(y[i%len(y)]-y[(i-1)%len(y)]),axis=1)
        delta=np.abs(10*np.log10(np.maximum(after,1e-12)/np.maximum(before,1e-12)))
        k=i[np.argmin(delta+8*jump)]%len(y)
        y=np.roll(y,-k,axis=0)
    else:
        # Taper the DC correction so quiet endings remain quiet.
        w=np.max(np.abs(y),axis=1)
        w=np.minimum(w/max(np.max(w)*.025,1e-8),1)
        y-=w[:,None]*y.sum(axis=0)/max(w.sum(),1.)
    return y


def wav24(path,x):
    q=np.round(np.clip(x,-1,1-2**-23)*8388608).astype(np.int32).ravel()
    a=np.column_stack((q&255,(q>>8)&255,(q>>16)&255)).astype(np.uint8)
    with wave.open(str(path),"wb") as w:
        w.setnchannels(2); w.setsampwidth(3); w.setframerate(FS); w.writeframes(a.tobytes())


def run(args):
    return subprocess.run([FF,"-hide_banner","-loglevel","error","-y",*map(str,args)],check=True,stdout=subprocess.PIPE).stdout


def decode(path):
    raw=run(["-i",path,"-f","f32le","-ac","2","-ar","44100","pipe:1"])
    return np.frombuffer(raw,dtype="<f4").reshape(-1,2).astype(float)


def write_audio(name,y):
    if name in PROTECTED_SONGS:
        raise ValueError("Delivered songs cannot be overwritten")
    OUT.mkdir(exist_ok=True)
    if not FF:
        path=OUT/(name+".wav"); wav24(path,y); return [path]
    is_new=name in NEW_NAMES
    is_mono=is_new and name not in STEREO_NEW
    if is_mono:
        y_out=np.repeat(y.mean(axis=1,keepdims=True),2,axis=1)
    else:
        y_out=y
    targets=[OUT/(name+".mp3")]
    if name in LOOPS: targets.append(OUT/(name+".ogg"))
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/"master.wav"
        for attempt in range(3):
            wav24(p,y_out)
            for path in targets:
                if path.suffix==".mp3":
                    br="128k" if name=="theme" else ("96k" if name in STEREO_NEW else ("64k" if is_mono else "160k"))
                    ac="1" if is_mono else "2"
                    codec=["-c:a","libmp3lame","-b:a",br]
                else:
                    q="4" if name=="theme" else "5"
                    ac="2"
                    codec=["-c:a","libvorbis","-q:a",q]
                run(["-i",p,"-ar","44100","-ac",ac,*codec,path])
            highest=max(peak(decode(path)) for path in targets)
            if highest<=-1: break
            y_out*=10**((-1.25-highest)/20)
    return targets


def png(path,img):
    h,w,_=img.shape
    def chunk(typ,data):
        return struct.pack(">I",len(data))+typ+data+struct.pack(">I",zlib.crc32(typ+data)&0xffffffff)
    raw=b"".join(b"\0"+row.tobytes() for row in img)
    path.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))


def plot(x, fs=FS, width=360, height=178):
    img=np.full((height,width,3),[9,19,32],np.uint8)
    mono=x.mean(axis=1); buckets=np.linspace(0,len(x),width+1,dtype=int)
    img[30,:, :]=[45,62,77]
    for i in range(width):
        a=x[buckets[i]:max(buckets[i]+1,buckets[i+1])]
        low,high=a.min(),a.max()
        top=int(np.clip(30-high*28,0,59)); bottom=int(np.clip(31-low*28,1,60))
        img[top:bottom,i]=[80,218,213]
    f,tt,z=signal.stft(mono,fs,nperseg=min(1024,len(mono)),noverlap=min(768,len(mono)//2))
    wanted=np.geomspace(70,15000,height-64)[::-1]
    col=np.minimum(np.searchsorted(tt,np.linspace(0,tt[-1],width)),len(tt)-1)
    rows=np.minimum(np.searchsorted(f,wanted),len(f)-1)
    db=20*np.log10(np.maximum(np.abs(z[rows[:,None],col]),1e-8))
    zz=np.clip((db-(db.max()-65))/65,0,1)
    img[64:]=np.stack([np.clip(zz*480-45,0,255),np.clip(zz*280-20,0,255),np.clip(zz*190+18,0,255)],axis=2).astype(np.uint8)
    return img


def metrics(path):
    fs=44100 if FF else FS
    if FF:
        x=decode(path)
    else:
        with wave.open(str(path),"rb") as w:
            a=np.frombuffer(w.readframes(w.getnframes()),np.uint8).reshape(-1,3).astype(np.int32)
        q=a[:,0]+256*a[:,1]+65536*a[:,2]; x=((q+8388608)%16777216-8388608).reshape(-1,2)/8388608
    hp=signal.sosfilt(signal.butter(4,180,"highpass",fs=fs,output="sos"),x,axis=0)
    n=round(.05*fs)
    # Measure leading silence below -45 dB relative to peak.
    env=np.max(np.abs(x),axis=1)
    thr=max(np.max(env)*10**(-45/20),1e-6)
    nz=np.flatnonzero(env>thr)
    lead_ms=round(float(nz[0]/fs*1000),2) if len(nz) else round(len(x)/fs*1000,2)
    return {"file":path.name,"seconds":round(len(x)/fs,4),"peak_dbtp":round(peak(x),2),"lufs":round(lufs(x,fs),2),"bytes":path.stat().st_size,
            "lead_ms":lead_ms,
            "dc":round(float(np.max(np.abs(x.mean(axis=0)))),7),
            "above_180_db":round(10*np.log10(max(np.mean(hp**2)/max(np.mean(x*x),1e-20),1e-20)),2),
            "seam_jump":round(float(np.max(np.abs(x[0]-x[-1]))),6),
            "seam_rms_delta_db":round(float(10*np.log10(max(np.mean(x[:n]**2),1e-20)/max(np.mean(x[-n:]**2),1e-20))),2)}


# The motif is shared by the theme and the UR fanfare.
MOTIF = [74, 78, 76, 81, 78, 83, 81, 85, 88, 86]
CINEMA = ["dive", "approach", "bite", "reel", "upgrade", "snap", "awake",
          "breach", "cutin", "stamp", "flip", "reveal-sr", "reveal-ssr", "reveal-ur", "sea"]
CINEMA_LUFS = {"sea": -30, "dive": -19, "approach": -23, "bite": -17, "reel": -22,
               "upgrade": -18, "snap": -24, "awake": -18, "breach": -17, "cutin": -19,
               "stamp": -18, "flip": -18, "reveal-sr": -22, "reveal-ssr": -17, "reveal-ur": -12.5}
UI_REDO = {"hover", "count", "filter", "land", "milestone", "bankrupt", "press", "skip"}


def cinema_ir(duration, dark, seed):
    # Three rooms use separated early reflections and a diffuse frequency-dependent decay.
    rng = np.random.default_rng(seed)
    t = time(duration)
    ir = np.zeros((len(t),2))
    for c in range(2):
        for lo,hi,level,decay in [(110,650,.7,duration*.32),(650,2500,.52,duration*.22),(2500,7500,.27 if dark else .48,duration*.12)]:
            n = noise(duration,rng,lo,hi)
            ir[:,c] += level*n*np.exp(-t/decay)*np.clip((t-.026)/.07,0,1)
        for at,g in ((.017,.75),(.031,.54),(.048,.42),(.076,.32),(.115,.22)):
            i = round((at+c*.004)*FS)
            ir[i,c] += g*28
        ir[:,c] *= np.minimum((duration-t)/.1,1)
        ir[:,c] /= np.sqrt(np.sum(ir[:,c]**2))
    return ir


CIN_IR = [cinema_ir(2.1,False,821), cinema_ir(2.9,False,822), cinema_ir(3.8,True,823)]


def reverb_only(y, ir, loop=False):
    out=np.zeros_like(y)
    for c in range(2):
        data=signal.fftconvolve(.83*y[:,c]+.17*y[:,1-c], ir[:,c])
        out[:,c]=data[:len(y)]
        if loop:
            rest=data[len(y):]
            for i in range(0,len(rest),len(y)):
                block=rest[i:i+len(y)]
                out[:len(block),c]+=block
    return out


def cinema_space(y, near=.08, middle=.18, far=.14, loop=False):
    return y+sum(w*reverb_only(y,ir,loop) for w,ir in zip((near,middle,far),CIN_IR) if w)


def env_curve(t, attack, release):
    return np.sin(np.pi/2*np.clip(t/attack,0,1))**1.4 * np.sin(np.pi/2*np.clip((len(t)/FS-t)/release,0,1))**1.4


def falling_sub(d, hi=67, lo=38, swell=False):
    t=time(d)
    f=lo+(hi-lo)*np.exp(-t/.14)
    e=env_curve(t,.05 if swell else .003,.12)*np.exp(-t/(.8 if swell else .28))
    return np.sin(phase(f,t))*e


def impact_body(d,rng,weight=1):
    t=time(d)
    body=drum(d,rng,weight)*.72
    for f,a,decay in ((120,.52,.105),(237,.36,.063),(356,.22,.042),(580,.09,.025)):
        body+=a*np.sin(phase(f*(.85+.15*np.exp(-t/.04)),t))*shape(t,.001,decay)
    body+=noise(d,rng,230,1900)*shape(t,.001,.036)*.26
    return body


def breath(d,rng,up=True):
    t=time(d)
    return noise(d,rng,180,5400)*np.sin(np.pi*t/d)**1.2*(.3+.7*t/d) + sweep(d,rng,up)*.30


def living(notes,d,rng,kind="strings",attack=.08,release=.3,spread=1):
    # Each section uses four detuned voices per note with delayed vibrato, breathing and evolving harmonic weights.
    t=time(d); y=np.zeros((len(t),2))
    for ni,note in enumerate(notes):
        f=freq(note)
        for j in range(4):
            det=[-.0045,-.0015,.0017,.0043][j]
            vib=(1-np.exp(-np.maximum(t-.15,0)/.32))*np.sin(2*np.pi*(4.6+j*.38)*t+rng.uniform(0,6.28))
            motion=1+.0015*np.sin(2*np.pi*(.34+j*.08)*t+j)+det+.0027*vib
            p=phase(f*motion,t)+rng.uniform(0,2*np.pi)
            sound=np.zeros_like(t)
            color=.45+.55*np.sin(np.pi*np.clip(t/d,0,1))
            for h in range(1,min(13,int(10500/f))+1):
                hf=h*f
                if kind=="choir":
                    form=.14+1.05*np.exp(-.5*((hf-650)/260)**2)+.65*np.exp(-.5*((hf-1200)/380)**2)+.12*np.exp(-.5*((hf-2300)/410)**2)
                    a=form/(h**.73)
                elif kind=="brass":
                    a=1/(h**(.66+.65*(1-color)))
                else:
                    a=(1 if h%2 else .72)/(h**1.22)
                sound+=a*np.sin(h*p+.12*np.sin(2*np.pi*(.6+j*.05)*t+h))
            sound*=env_curve(t,attack*(1+j*.08),release)*( .78+.22*np.sin(2*np.pi*(.27+j*.041)*t+j)**2)
            sound+=noise(d,rng,320,1800)*env_curve(t,attack,release)*(.019 if kind=="choir" else .009)
            pan=spread*([-.87,-.31,.35,.85][j])
            y+=stereo(sound,pan)/np.sqrt(len(notes)*4)
    return y


def prepare_hit(layers,at,rng,d=.24,gain=.26,gap=.045):
    # The breath precedes the hit and leaves a short pocket of air.
    start=max(0,at-d-gap)
    length=at-gap-start
    if length>.025:
        add(layers["texture"],breath(length,rng,True),start,gain,-.32)


def cinematic(name,stage):
    d=NAMES[name]; t=time(d); rng=np.random.default_rng(9020+CINEMA.index(name))
    L={k:np.zeros((len(t),2)) for k in ("sub","body","texture","tail")}
    sub,body,texture,tail=(L[k] for k in L)
    far=.17; middle=.16; near=.06
    if name=="sea":
        for c in range(2):
            surf=noise(d,rng,95,2850,True)
            wind=noise(d,rng,500,6800,True)
            wave=.40+.29*np.sin(2*np.pi*t/6+c*.7)+.22*np.sin(2*np.pi*t/8+c*.36)
            texture[:,c]=.20*surf*wave+.028*wind*(.6+.4*np.sin(2*np.pi*t/12+c))
        add(sub,.018*np.sin(2*np.pi*48*t)*(.6+.4*np.sin(2*np.pi*t/8)),0)
        a=noise(d,rng,120,750,True)
        add(body,a*(.035+.05*np.sin(2*np.pi*t/6)**2))
        for i,(at,n) in enumerate([(3.2,81),(10.7,78),(16.1,85),(21.1,76)]):
            add(tail,bell(n,2.3,.7,.25),at,.022,(-1)**i*.7,True)
        far=.25; middle=.13
    elif name=="dive":
        prepare_hit(L,.75,rng,.32,.26,.065)
        add(texture,sweep(.66,rng,False),0,.35,-.65)
        add(texture,breath(.62,rng,False),.02,.28,.65)
        add(sub,falling_sub(.75),.75,.85)
        add(body,splash(.72,rng,.48),.75,1.12)
        add(body,impact_body(.62,rng,.8),.75,.58)
        add(tail,living([38,45],.72,rng,"strings",.035,.15),.78,.21)
        for i in range(10):
            add(texture,bubble(.10,rng),.81+i*.062,.12,rng.uniform(-.9,.9))
    elif name=="approach":
        for at,g in ((.04,.17),(.49,.24),(.88,.34),(1.23,.43),(1.49,.54)):
            add(sub,falling_sub(.27,64,42),at,g)
            add(body,impact_body(.22,rng,.6),at,g*.55)
        add(body,living([38,45,50],1.77,rng,"strings",.47,.20),0,.62)
        add(tail,living([45,57],1.78,rng,"choir",.7,.17),0,.11)
        add(texture,breath(1.77,rng,True),0,.13)
        add(texture,noise(.18,rng,180,620)*shape(time(.18),.002,.05),0,.06)
    elif name=="bite":
        add(sub,falling_sub(.27),0,.6)
        add(body,impact_body(.26,rng),0,.86)
        add(texture,noise(.09,rng,750,6500)*shape(time(.09),.0004,.012),0,.9,-.55)
        for i,n in enumerate((69,74)):
            add(body,celesta(n,.27,.085),i*.055,.65)
            add(texture,bell(n+12,.26,.075,.5),i*.055,.52,(-1)**i*.50)
        add(tail,noise(.27,rng,230,1800)*shape(time(.27),.0008,.065),0,.18,.45)
        far=.07
    elif name=="reel":
        for i in range(28):
            at=i/14
            add(body,impact_body(.047,rng,.35),at,.19,(-1)**i*.19,True)
            add(texture,noise(.045,rng,650,3500)*shape(time(.045),.001,.010),at,.29,(-1)**i*.4,True)
        # Octave glissandi crossfade as each rises through the register and wrap into a continuous Shepard cycle.
        tt=time(4)
        for i,n in enumerate((26,38,50,62,74,86)):
            f=freq(n)*2**(tt/2)
            p=phase(f,tt)
            weight=np.exp(-.5*(np.log2(f/340)/1.45)**2)*np.sin(np.pi*tt/4)**2
            v=(np.sin(p)+.23*np.sin(2*p)+.09*np.sin(3*p))*weight
            add(body,v,0,.16,(-1)**i*.48,True)
        add(sub,.036*np.sin(2*np.pi*48*t)*(.7+.3*np.cos(2*np.pi*t)),0)
        add(tail,noise(d,rng,180,700,True)*(.12+.1*np.sin(2*np.pi*t)**2),0,.15,.55)
        far=.06; middle=.10
    elif name=="upgrade":
        add(sub,falling_sub(.6),0,.70)
        add(body,impact_body(.4,rng,.8),0,.55)
        for i,n in enumerate([62,66,69,74,78,81,86]):
            add(texture,koto(n,.38,rng),.065*i,.31,(-1)**i*.62)
            add(texture,bell(n+12 if n<78 else n,.5,.20,.43),.065*i,.38,(-1)**i*.69)
        add(body,living([62,66,69,74],.86,rng,"brass",.055,.28),0,.37)
        add(tail,living([66,69,74,81],.7,rng,"choir",.12,.34),.15,.3)
    elif name=="snap":
        add(sub,falling_sub(.13,70,39),0,.17)
        add(body,impact_body(.08,rng,.5),0,.32)
        add(texture,noise(.075,rng,400,7200)*shape(time(.075),.0004,.007),0,1)
        add(tail,.006*np.sin(2*np.pi*49*t)*shape(t,.025,.5),0)
        near=middle=far=0
    elif name=="awake":
        add(sub,falling_sub(d,64,38,True),0,.85)
        f=78+68*np.sin(np.pi*t/d)**1.2
        p=phase(f,t); e=env_curve(t,.28,.12)
        for i in range(3):
            v=e*(np.sin(p*(1+i*.004))+.56*np.sin(2*p+i*.7)+.37*np.sin(3*p+i*1.5)+.20*np.sin(5*p))
            add(body,v,0,.18,(-1)**i*.5)
        add(body,living([38,45,50,57],d,rng,"strings",.35,.17),0,.38)
        add(tail,living([50,57,62,69],d,rng,"choir",.52,.09),0,.80)
        add(texture,breath(d,rng,False),0,.10)
        far=.28
    elif name=="breach":
        prepare_hit(L,.28,rng,.21,.38,.045)
        add(texture,sweep(.59,rng,True),0,.32,-.6)
        add(sub,falling_sub(.6),.28,.82)
        add(body,splash(.62,rng,1.25),.28,.92)
        add(body,impact_body(.5,rng,1),.28,.74)
        add(texture,noise(.53,rng,1700,6500)*shape(time(.53),.008,.15),.30,.42,.8)
        add(body,living([50,57,62,66,69],.59,rng,"brass",.03,.22),.29,.60)
        add(tail,living([62,66,69,74],.57,rng,"choir",.045,.20),.30,.48)
        for i,n in enumerate((74,81,86)):
            add(texture,bell(n,.45,.16,.35),.31+i*.046,.19,(-1)**i*.83)
    elif name=="cutin":
        prepare_hit(L,.18,rng,.15,.38,.020)
        add(sub,falling_sub(.7),.18,.74)
        add(body,impact_body(.78,rng,1.12),.18,.9)
        add(texture,noise(.72,rng,1100,6500)*shape(time(.72),.002,.15),.18,.29,.56)
        add(tail,bell(74,.9,.33,.46),.18,.24,-.82)
        add(texture,sweep(.31,rng,False),.88,.44,.87)
    elif name=="stamp":
        add(sub,falling_sub(d),0,.65)
        add(body,impact_body(d,rng,1.15),0,.97)
        add(texture,noise(.12,rng,550,3200)*shape(time(.12),.001,.027),0,.45)
        add(tail,bell(50,d,.10,.19),0,.09)
        far=.05
    elif name=="flip":
        for i,at in enumerate((0,.10,.19)):
            add(texture,noise(.05,rng,1900,7000)*shape(time(.05),.0005,.012),at,.62,(-1)**i*.75)
            add(body,bell(86+i,.055,.016,.4),at,.29)
        add(sub,falling_sub(.51),.365,.75)
        add(body,impact_body(.56,rng),.365,.69)
        add(body,living([62,66,69,74],.71,rng,"brass",.016,.30),.365,.37)
        add(tail,living([66,69,74],.71,rng,"choir",.04,.30),.365,.34)
        add(texture,bell(86,.69,.27,.47),.365,.6,.67)
    else:
        # The three reveal cues use the same motif with successively larger sections and drum layers.
        isur=name=="reveal-ur"; isssr=name=="reveal-ssr"
        count=10 if isur else 6 if isssr else 3
        times=[0,.31,.64,1.0,1.52,2.6,2.91,3.25,3.6,4.05] if isur else ([0,.17,.38,.69,1.08,1.48] if isssr else [0,.19,.42])
        power=1 if isur else .63 if isssr else .32
        add(sub,falling_sub(min(d,.95)),0,power*.92)
        add(body,impact_body(min(d,.85),rng,1.4 if isur else .9),0,power)
        for i,(at,n) in enumerate(zip(times,MOTIF[:count])):
            remain=d-at
            add(texture,bell(n,min(1.15,remain),.38,.40),at,.44,(-1)**i*.83)
            add(texture,koto(n-12,min(.65,remain),rng),at,.26,(-1)**i*.42)
            add(body,celesta(n-12,min(.80,remain),.28),at,.24)
            if isur or isssr:
                span=min(.35 if i<count-1 else .7,remain)
                add(body,living([n-12,n],span,rng,"brass",.035,.10),at,.33 if isur else .18)
                if isur:
                    add(tail,living([n,n+12],span,rng,"strings",.025,.12),at,.24)
        span=2.36 if isur else d
        add(body,living([50,57,62,66,69],span,rng,"strings",.045,.32),0,power*.62)
        add(tail,living([50,57,62,66,69,74],span,rng,"choir",.05,.30),0,power*.85)
        if isur:
            add(body,living([50,57,62,66,69],2.25,rng,"brass",.028,.38),0,.47)
            prepare_hit(L,2.6,rng,.24,.30,.09)
            add(sub,falling_sub(1.1),2.6,1.18)
            add(body,impact_body(1.05,rng,1.35),2.6,1.05)
            add(body,living([45,57,62,66,69,73,78],1.65,rng,"brass",.025,.40),2.6,.63)
            add(tail,living([57,62,66,69,74,78],1.76,rng,"choir",.025,.4),2.6,.9)
            add(body,living([50,62,66,69,74],1.73,rng,"strings",.028,.48),2.6,.64)
            add(texture,celesta(86,1.9,.70),4.10,.34)
            far=.28; middle=.24
        else:
            far=.15 if isssr else .10
    # The dry near field and the middle and far reflections remain independent of the centered sub.
    non_sub=body+texture+tail
    if stage>=2:
        sub*=1.32 if name not in ("stamp","snap","sea") else .84 if name=="stamp" else 1.0
        if name=="stamp":
            add(non_sub,np.sin(phase(360-95*t/d,t))*shape(t,.001,.048),0,.78)
            add(non_sub,noise(.12,rng,260,950)*shape(time(.12),.001,.032),0,.30)
        if name=="awake":
            q=time(.48)
            wave=phase(255+48*np.sin(np.pi*q/.48),q)
            add(non_sub,(np.sin(wave)+.36*np.sin(2*wave))*env_curve(q,.018,.18),0,.28,.18)
        if name=="cutin":
            add(non_sub,noise(.15,rng,300,2600)*shape(time(.15),.008,.06),0,.12,-.68)
        if name=="reveal-ur":
            for at,note in zip(times,MOTIF):
                add(non_sub,celesta(note,min(.65,d-at),.28),at,.24,(-1)**note*.55)
        # A restrained midrange lift preserves the main hit on small speakers.
        mid=signal.sosfilt(signal.butter(2,[220,650],"bandpass",fs=FS,output="sos"),body,axis=0)
        non_sub+=.27*mid
        if name=="reveal-ur":
            non_sub=(non_sub.mean(axis=1,keepdims=True)+1.40*(non_sub-non_sub.mean(axis=1,keepdims=True)))
        elif name not in ("sea","reel"):
            m=non_sub.mean(axis=1,keepdims=True); non_sub=m+.83*(non_sub-m)
        if name=="stamp":
            non_sub+=.24*mid
    if stage>=3:
        if name=="awake":
            q=time(.40)
            p=phase(285+44*q/.40,q)
            add(non_sub,(np.sin(p)+.37*np.sin(2*p))*env_curve(q,.012,.18),0,.55,.18)
        if name=="cutin":
            q=time(.34)
            add(non_sub,np.sin(phase(410-125*q/.34,q))*shape(q,.001,.062),.18,.57)
        if name=="reveal-ur":
            m=non_sub.mean(axis=1,keepdims=True); non_sub=m+1.16*(non_sub-m)
        if name in ("bite","breach","stamp","cutin","dive"):
            non_sub+=.14*signal.sosfilt(signal.butter(2,[300,950],"bandpass",fs=FS,output="sos"),body,axis=0)
    y=sub+cinema_space(non_sub,near,middle,far,name in LOOPS)
    if name=="dive":
        muffled=signal.sosfilt(signal.butter(2,800,fs=FS,output="sos"),y,axis=0)
        k=np.clip((t-.78)/.16,0,1)[:,None]; y=y*(1-k)+muffled*k
    if name=="approach":
        y*=np.clip((1.81-t)/.055,0,1)[:,None]
    if name=="bite":
        y*=np.clip((.37-t)/.035,0,1)[:,None]
    if name=="flip":
        y*=np.where((t>=.245)&(t<.365),0,np.where((t>=.234)&(t<.245),(.245-t)/.011,1))[:,None]
    if name=="snap":
        y*=np.where(t<.09,1,np.exp(-(t-.09)/.016)+.10)[:,None]
    if name=="reveal-ur":
        if stage>=2:
            pocket=np.interp(t,[0,2.43,2.49,2.58,2.60,d],[1,1,.13,.13,1,1])
            y*=pocket[:,None]
        # The last instrument remains while the surrounding orchestra falls away.
        late=np.clip((5.1-t)/.75,0,1)[:,None]
        solo=np.zeros_like(y)
        add(solo,celesta(86,1.78,.83 if stage>=2 else .65),4.22,.44 if stage>=2 else .22)
        y=y*late+solo
    if name in LOOPS:
        y-=y.mean(axis=0)
    else:
        y=fade(y,.0005 if name in IMPACTS else .002,.035 if name!="awake" else .024)
        mask=np.maximum(np.max(np.abs(y),axis=1),0)
        mask=np.clip(mask/(max(mask.max(),1e-10)*.02),0,1)
        y-=mask[:,None]*y.sum(axis=0)/max(mask.sum(),1)
    return y


def plain_master(y,target,cap=-2.0):
    # A single gain change preserves the transient crest and quiet passages.
    return y*min(10**((target-lufs(y))/20),10**((cap-peak(y))/20))


def loop_seam(x,fs):
    # Compare the join with a thousand ordinary points around the circular waveform.
    n=round(.05*fs); e=np.sum(x*x,axis=1)
    cs=np.concatenate(([0.],np.cumsum(np.tile(e,3))))
    i=np.arange(len(x),2*len(x),max(1,len(x)//1200))
    a=(cs[i]-cs[i-n])/n; b=(cs[i+n]-cs[i])/n
    changes=np.abs(10*np.log10(np.maximum(a,1e-16)/np.maximum(b,1e-16)))
    slope=np.sqrt(np.mean(np.diff(x,axis=0)**2,axis=0))
    jump=np.sqrt(np.mean((x[0]-x[-1])**2))
    seam_level=abs(10*np.log10(np.mean(x[:n]**2)/np.mean(x[-n:]**2)))
    return {"level_delta_db":float(seam_level),"level_p95_db":float(np.percentile(changes,95)),
            "slope_jump":float(jump),"ordinary_slope_rms":float(np.sqrt(np.mean(slope**2))),
            "slope_p95":float(np.percentile(np.sqrt(np.mean(np.diff(x,axis=0)**2,axis=1)),95))}


def trim_seam(y, search_all=True):
    # Choose a quiet natural boundary without changing the sound or its period.
    n=round(.05*FS); e=np.sum(y*y,axis=1)
    cs=np.concatenate(([0.],np.cumsum(np.tile(e,3))))
    i=np.arange(len(y),len(y)*2 if search_all else len(y)+round(.045*FS),11)
    a=(cs[i]-cs[i-n])/n; b=(cs[i+n]-cs[i])/n
    delta=np.abs(10*np.log10(np.maximum(a,1e-16)/np.maximum(b,1e-16)))
    jump=np.sqrt(np.mean((y[i%len(y)]-y[(i-1)%len(y)])**2,axis=1))
    k=i[np.argmin(delta+25*jump)]%len(y)
    return np.roll(y,-k,axis=0)


def sound_array(path):
    return signal.resample_poly(decode(path),160,147,axis=0)


def timeline(full=False):
    # Timing follows the unskipped, unflipped, no-tap UR branch of gacha.js.
    a=1.53; b=a+1.9; r=b+.52
    snap=r+.86/.30+.14/.12
    awake=snap+1.41; breach=awake+.62+1.15+.26
    cutin=breach+1.5; stamp=cutin+1.2; card=stamp+.35+.95
    reveal=card+.9
    events=[("dive",0,.8),("approach",a,.7),("bite",b,1),("reel",r,.5),
            ("upgrade",r+.42/.30,.8),("upgrade",r+.76/.30,1),("snap",snap,1),
            ("awake",awake,1),("breach",breach,1),("cutin",cutin,1),
            ("stamp",stamp,1),("stamp",stamp+.35,1),("stamp",card,.5),("reveal-ur",reveal,.9)]
    if full:
        events=[("cast",0,.85)]+events+[("new",reveal+.18,.65),("land",reveal+6+.28,.60)]
    return events


def cinematic_mix(sounds,stage,full=False):
    events=timeline(full)
    times={name:at for name,at,g in events}
    reel_at=times["reel"]; snap_at=times["snap"]; breach_at=times["breach"]
    total=times["reveal-ur"]+(8.65 if full else 7.1)
    t=time(total); y=np.zeros((len(t),2))
    # The sea ducks and the camera drives the same low-pass range as the page.
    sea=np.tile(sounds["sea"],(2,1))[:len(t)]
    duck=.42+.58*np.exp(-t/.08)
    if stage>=2:
        duck*=np.interp(t,[0,snap_at,snap_at+.12,times["awake"]-.02,times["awake"]+.16,total],[1,1,.12,.12,1,1])
        end=times["reveal-ur"]+6
        duck+=.58*np.clip((t-end)/.25,0,1)
    y+=sea*duck[:,None]
    count=0
    for name,at,g in events:
        x=sounds[name]
        if name=="reel":
            x=fade(np.tile(x,(4,1))[:round((snap_at-reel_at+.04)*FS)],.005,.04)
        if name=="upgrade":
            count+=1
            if count==2: x=signal.resample_poly(x,400,449,axis=0)
        if name=="land": x=signal.resample_poly(x,100,94,axis=0)
        add(y,x,at,g)
    def io(k):
        return np.where(k<.5,4*k**3,1-(-2*k+2)**3/2)
    dive=io(np.clip((t-.23)/1.30,0,1))*1.05-.05
    cam=np.where(t<breach_at,dive,1-1.5*io(np.clip((t-breach_at)/1.5,0,1)))
    depth=np.clip(cam*1.5,0,1)
    cutoff=20000*(700/20000)**depth
    z=np.zeros_like(y)
    state=np.zeros((1,2,2))
    for i in range(0,len(y),round(.015*FS)):
        j=min(len(y),i+round(.015*FS))
        sos=signal.butter(2,float(cutoff[(i+j-1)//2]),fs=FS,output="sos")
        z[i:j],state=signal.sosfilt(sos,y[i:j],axis=0,zi=state)
    if full:
        # The theme uses the same pause offset and separate, unfiltered music bus as the player.
        music=sounds["theme"]
        base=6*FS; stop=round(.5*FS)
        start_return=round((times["reveal-ur"]+7)*FS)
        z[:stop]+=music[base:base+stop]*np.linspace(.48,0,stop)[:,None]
        length=len(z)-start_return
        z[start_return:]+=music[base+stop:base+stop+length]*np.minimum(np.arange(length)/(1.5*FS),1)[:,None]*.48
    return fade(z*.88*min(1,10**((-2.0-peak(z*.88))/20)),.005,.12)


def arc_stats(x,events):
    t=time(len(x)/FS); n=FS
    f,P=signal.welch(x,FS,nperseg=16384,axis=0)
    total=P.sum()
    side=(x[:,0]-x[:,1])/2; mid=(x[:,0]+x[:,1])/2
    widths=[]; powers=[]
    for i in range(0,len(x)-n+1,round(.10*FS)):
        a=x[i:i+n]
        m=(a[:,0]+a[:,1])/2; s=(a[:,0]-a[:,1])/2
        powers.append((i/FS,10*np.log10(max(np.mean(a*a),1e-14))))
        widths.append((i/FS,10*np.log10(max(np.mean(s*s),1e-14)),10*np.log10(max(np.mean(s*s),1e-14)/max(np.mean(m*m),1e-14))))
    loud=max(powers,key=lambda v:v[1]); quiet=min(powers,key=lambda v:v[1])
    wide=max(widths,key=lambda v:v[1])
    hp=signal.sosfilt(signal.butter(4,200,"highpass",fs=FS,output="sos"),x,axis=0)
    hits={}
    for name,at,g in events:
        offset={"dive":.75,"breach":.28,"cutin":.18}.get(name,0)
        i=round((at+offset)*FS); j=min(len(x),i+round(.12*FS))
        loss=10*np.log10(max(np.mean(hp[i:j]**2),1e-14)/max(np.mean(x[i:j]**2),1e-14))
        hits[f"{name}@{at:.3f}"]=round(float(loss),2)
    return {"sub80_percent":float(P[f<80].sum()*100/total),
            "side_mid_db":float(10*np.log10(np.mean(side*side)/np.mean(mid*mid))),
            "loudest_second":loud,"quietest_second":quiet,"dynamic_range_db":loud[1]-quiet[1],
            "widest_second":wide,"phone_hit_loss_db":hits}


SOUND3 = {"paper-in":.45,"pencil":2.4,"pencil-dot":.09,"wipe-paper":.4,"scribble":.46,
          "peel":.3,"bend":.5,"squash":.55,"paint":.5,"round":.35,"hook-in":.4,
          "hook-catch":.25,"bait-burst":.35,"bait-loop":16,"frame":.4,"print":2.5,
          "seal":.6,"shutter":.35,"send":.6,"badge":.5,"star-gradient-descent":3.0,
          "star-cold-start":3.1,"star-fish-ascended":3.0,"star-ground-truth":3.2}
SOUND3_LOOPS={"pencil","bait-loop"}
SOUND3_STEREO={"bait-loop","print","star-gradient-descent","star-cold-start","star-fish-ascended","star-ground-truth"}


def grain(d,rng,lo,hi,release=.09):
    t=time(d)
    return noise(d,rng,lo,hi)*shape(t,.001,release)


def wood(d,rng,low=175):
    t=time(d)
    return sum(a*np.sin(phase(low*f*(.88+.12*np.exp(-t/.013)),t))*shape(t,.0008,dec)
               for f,a,dec in [(1,.83,.06),(1.91,.35,.034),(3.17,.2,.018),(5.21,.11,.01)]) + .31*grain(d,rng,350,3600,.014)


def creak(d,rng,low=110,high=700):
    t=time(d); p=phase(low+(high-low)*(t/d)**1.7,t)
    e=env_curve(t,.006,.09)*( .38+.62*np.sin(2*np.pi*(10*t+17*t*t))**2)
    return e*(.24*np.sin(p)+.18*np.sin(2.03*p)+.08*np.sin(3.17*p)+.27*noise(d,rng,250,3000))


def graphite(d,rng,periodic=False):
    t=time(d); n=noise(d,rng,550,4600,periodic); soft=noise(d,rng,180,1150,periodic)
    grit=(.58+.28*np.sin(2*np.pi*t*40/d)+.14*np.cos(2*np.pi*t*71/d))
    return (.60*n+.40*soft)*grit


def desk_cue(name,stage):
    d=SOUND3[name]; t=time(d); rng=np.random.default_rng(17400+list(SOUND3).index(name)); y=np.zeros((len(t),2))
    def put(x,at=0,g=1,pan=0):add(y,x,at,g,pan)
    def rustle(length,g=1):
        tt=time(length);return noise(length,rng,400,5900)*env_curve(tt,.012,.035)*(.4+.6*np.sin(np.pi*tt/length)**.6)*g
    def wet(length):
        tt=time(length);return (.55*splash(length,rng,.45)+.25*noise(length,rng,130,1000)*env_curve(tt,.004,.06))
    if name=="paper-in":
        put(rustle(.28),0,.60,-.12);put(wood(.18,rng,155),.27,.55)
        for at,g in [(.30,.28),(.385,.20)]:put(wood(.062,rng,410),at,g)
    elif name=="pencil":
        g=graphite(d,rng,True); g*=.88+.12*np.sin(2*np.pi*t/d*3);put(g,0,.52)
    elif name=="pencil-dot":
        put(wood(.065,rng,530),0,.33);put(grain(.07,rng,950,4500,.018),0,.50)
    elif name=="wipe-paper":
        for at,g in [(0,.65),(.18,.53)]:
            tt=time(.18);put(noise(.18,rng,220,2600)*env_curve(tt,.014,.047)*(.6+.4*np.sin(2*np.pi*35*tt)**2),at,g)
        put(rustle(.15),.25,.16)
    elif name=="scribble":
        for i,at in enumerate(np.arange(0,.45,.040)):
            put(graphite(.063,rng)*env_curve(time(.063),.002,.018),at,.43 if i%2 else .59)
    elif name=="peel":
        put(creak(.27,rng,150,450),0,.66);put(rustle(.22),.01,.23);put(wet(.10),.20,.29)
    elif name=="bend":
        put(creak(d,rng,95,480),0,.79);put(wood(.19,rng,225),.27,.23)
    elif name=="squash":
        put(wet(.16)*env_curve(time(.16),.008,.035),0,.61);put(creak(.16,rng,95,245),.06,.50)
        # The round pop belongs to the ring at reference time 0.90 minus the squeeze start at 0.68.
        put(wet(.30),.22,.86);put(wood(.12,rng,108),.22,.55);put(grain(.1,rng,350,1800,.04),.23,.18)
    elif name=="paint":
        put(wet(.28),0,.75)
        for i in range(5):put(wet(.12),.06+i*.025,.25-i*.03,(-1)**i*.42)
    elif name=="round":
        put(wood(.20,rng,115),0,1.1);put(grain(.07,rng,250,1800,.016),0,.43)
        for i,at in enumerate([.044,.09,.14,.19]):put(wood(.11,rng,355+i*34),at,.26/(1+i*.32))
    elif name=="hook-in":
        put(rustle(.31),0,.23);put(creak(.28,rng,480,1000),0,.20);put(bell(81,.24,.075,.35),.105,.22)
    elif name=="hook-catch":
        put(grain(.08,rng,1200,6100,.017),0,.45);put(wet(.18),0,.52);put(wood(.09,rng,280),.01,.25)
    elif name=="bait-burst":
        put(wet(d),0,.86);put(wood(.16,rng,115),0,.36)
        for i,at in enumerate([.035,.075,.14]):put(bubble(.11,rng),at,.10-i*.02)
        y=signal.sosfilt(signal.butter(2,1800,"lowpass",fs=FS,output="sos"),y,axis=0)
    elif name=="frame":
        put(rustle(.12),0,.23);put(wood(.27,rng,134),.085,.78);put(wood(.18,rng,220),.145,.29)
    elif name=="print":
        for j,at in enumerate(np.arange(0,1.95,.145)):
            length=.138;tt=time(length);p=phase(245+75*np.sin(np.pi*tt/length),tt)
            motor=(.35*np.sin(p)+.21*np.sin(2*p)+.20*noise(length,rng,420,3200))*env_curve(tt,.004,.018)
            put(motor,at,.52,(-1)**j*.72);put(wood(.052,rng,290),at,.32,(-1)**j*.62)
        for i in range(6):put(wood(.065,rng,155),2+i*.0375,.47-i*.026,(-1)**i*.34)
        put(rustle(.18),2.24,.49);put(wood(.105,rng,340),2.39,.7)
    elif name=="seal":
        put(wet(.38),0,.47);put(creak(.32,rng,205,110),0,.40);put(wood(.27,rng,108),.18,.73);put(bell(74,.33,.22,.16),.24,.10)
    elif name=="shutter":
        put(wood(.07,rng,520),0,.53);put(grain(.06,rng,700,6200,.015),0,.82);put(grain(.09,rng,400,4900,.018),.075,.58)
        for at in np.arange(.13,.31,.027):put(wood(.04,rng,490),at,.19)
    elif name=="send":
        put(rustle(.15),0,.47);put(wood(.115,rng,360),.16,.51);put(wet(.28),.29,.8)
        put(bubble(.14,rng),.42,.22)
    elif name=="badge":
        put(rustle(.13),0,.30);put(wood(.12,rng,390),0,.45)
        for i,n in enumerate([74,78,81]):put(celesta(n,.30,.16),.08+i*.095,.22)
    if name=="pencil":
        y-=y.mean(axis=0); return trim_seam(y,True)
    if stage>=2:
        # Keep tactile attacks legible without a piercing paper or metal band.
        if name in {"pencil-dot","scribble","wipe-paper","peel","bend","hook-in","shutter","print"}:
            y=signal.sosfilt(signal.butter(2,5300,"lowpass",fs=FS,output="sos"),y,axis=0)
        if name=="squash":
            put(wood(.12,rng,230),.22,.28)
        if name in {"round","frame","hook-catch"}:put(wood(.13,rng,240),.012,.18)
        if name=="paint":
            for i in range(5):put(wood(.035,rng,290+i*21),.06+i*.025,.11-i*.009)
    # A tiny room reflection keeps objects near the desk rather than in the cinematic hall.
    y=cinema_space(y,.018 if stage>=2 else .045,0,0)
    y=fade(y,.0008,.048 if stage>=3 and name=="scribble" else .022 if stage>=2 else .014); y-=env_curve(t,.002,.045 if stage>=3 and name=="scribble" else .02)[:,None]*y.sum(axis=0)/max(env_curve(t,.002,.045 if stage>=3 and name=="scribble" else .02).sum(),1)
    return y


def bait_tune(stage):
    d=16; t=time(d);rng=np.random.default_rng(17803);y=np.zeros((len(t),2))
    for j,(bassnote,third,fifth) in enumerate([(50,54,57),(47,54,59),(43,50,54),(45,52,57),(50,54,57),(47,54,59),(43,50,54),(45,49,57)]):
        at=j*2
        for i,n in enumerate([bassnote,fifth,third,fifth]):
            add(y,koto(n+12,.85,rng),at+i*.5,.29 if i==0 else .18,(-1)**i*.38,True)
            if i in (0,2):add(y,wood(.16,rng,220),at+i*.5,.045,(-1)**i*.31,True)
    for i,n in enumerate(MOTIF[:5]):
        length=1.36;tt=time(length);p=phase(freq(n-12)*(1+.003*np.sin(2*np.pi*4.4*tt)*(1-np.exp(-tt/.45))),tt)
        wh=(np.sin(p)+.075*np.sin(2*p)+.032*noise(length,rng,650,2200))*env_curve(tt,.075,.36)
        add(y,wh,1.1+i*1.45,.20 if stage>=2 else .27,-.17,True)
    # The answer is a quiet plucked cadence with long rests and no extra lead melody.
    for at,n in [(10.0,66),(11.5,64),(13.0,61),(14.5,57)]:add(y,koto(n,.95,rng),at,.26,.25,True)
    y=cinema_space(y,.05,.01,0,True);y-=y.mean(axis=0)
    y=trim_seam(y,False)
    # A tiny boundary taper also controls MP3 decoder edge ringing at the quiet tune join.
    return fade(y,.012,.012) if stage>=3 else y


def star_cue(name,stage):
    d=SOUND3[name];t=time(d);rng=np.random.default_rng(19310+list(SOUND3).index(name));L={k:np.zeros((len(t),2)) for k in ("sub","body","texture","tail")};sub,body,texture,tail=L.values()
    def put(layer,x,at=0,g=1,pan=0):add(layer,x,at,g,pan)
    if name=="star-gradient-descent":
        put(sub,falling_sub(2.25,63,39,True),0,.65);put(texture,noise(d,rng,70,1100)*env_curve(t,.06,.6),0,.19,-.48)
        tt=time(2.3); whale=np.sin(phase(132-50*np.sin(np.pi*tt/2.3)+7*np.sin(2*np.pi*.8*tt),tt));whale=(whale+.35*np.sin(phase(240-80*np.sin(np.pi*tt/2.3),tt)))*env_curve(tt,.22,.65)
        put(body,whale,.15,.72,-.48);put(tail,living([45,52],2.08,rng,"choir",.35,.55),.23,.23)
        for i,at in enumerate([.32,.89,1.34,1.70,1.98,2.21]):put(texture,celesta([69,73,76,81,85,88][i],.58,.29),at,.24+i*.015,-.7+i*.26)
        put(texture,creak(.19,rng,1200,800),.47,.12,.28)
    elif name=="star-cold-start":
        put(sub,falling_sub(1.7,58,37,True),.32,.32);wind=noise(d,rng,190,4400)*env_curve(t,.1,.45);put(texture,wind,0,.16,-.72)
        put(texture,noise(2.2,rng,210,1700)*env_curve(time(2.2),.22,.59),.15,.20,.73)
        tt=time(1.2);put(body,(noise(1.2,rng,80,690)+.42*np.sin(phase(108-50*tt,tt)))*env_curve(tt,.16,.35),.35,.58)
        for at,n in [(.42,81),(.71,78),(1.42,81),(1.69,78),(1.96,76),(2.21,73)]:put(body,celesta(n,.54,.23),at,.28,.12)
        put(texture,noise(.42,rng,320,3300)*env_curve(time(.42),.05,.13),1.18,.16,.45)
        put(tail,living([57,64],1.7,rng,"strings",.26,.45),1.18,.19)
    elif name=="star-fish-ascended":
        put(sub,falling_sub(1.35,68,40,True),.10,.74);put(texture,breath(.85,rng,True),0,.53,-.61);put(texture,splash(1.5,rng,1.2),.67,.62,.7)
        put(body,living([50,57,62,66],1.8,rng,"brass",.16,.52),.58,.62)
        put(tail,living([57,62,69],1.9,rng,"choir",.26,.45),.48,.39)
        put(sub,falling_sub(.9,69,38),1.58,.88);put(body,impact_body(.85,rng,1.3),1.58,1.05);put(texture,splash(1.02,rng,1.1),1.60,.82,-.28)
        put(texture,bubble(.16,rng),d-.19,.13,.22)
    else:
        put(sub,falling_sub(2.7,62,36,True),0,.54);put(body,living([45,52,57],2.7,rng,"strings",.11,.48),0,.56)
        for i,at in enumerate(np.arange(.05,1.68,.09)):
            tt=time(.20);put(texture,noise(.20,rng,340,5800)*env_curve(tt,.013,.07),at,.20,(-1)**i*.72)
        for i,at in enumerate([.62,1.23,1.91]):
            put(body,creak(.45,rng,135+i*45,390+i*30),at-.27,.37,(-1)**i*.64);put(body,impact_body(.28,rng,.88),at,.86);put(texture,bell(57+i*4,.35,.20,.35),at,.26)
        put(texture,noise(.23,rng,500,3200)*env_curve(time(.23),.022,.06),2.43,.11,-.50)
        put(tail,living([45,57,61],2.3,rng,"choir",.32,.52),.44,.33)
    if stage>=2:
        # Keep the characteristic detail and phone-range body above the deepest pressure.
        if name=="star-gradient-descent":
            put(body,creak(.23,rng,480,710),.48,.12,.35)
            put(body,living([57],1.2,rng,"strings",.05,.52),0,.12)
        if name=="star-cold-start":
            put(texture,grain(.24,rng,700,2800,.09),1.26,.11,.37)
            put(texture,noise(.37,rng,300,1250)*env_curve(time(.37),.012,.10),0,.13,-.45)
        if name=="star-fish-ascended":put(body,wood(.38,rng,145),1.58,.33)
        if name=="star-ground-truth":
            for i,at in enumerate([.62,1.23,1.91]):put(body,wood(.22,rng,210+i*25),at,.34)
    # The same three rooms as the UR fanfare supply depth, leaving a quiet A into D major.
    y=sub+cinema_space(body+texture+tail,.10,.16,.22)
    e=np.interp(t,[0,d-.84,d-.42,d],[1,1,.28,.015]) if stage>=2 else np.interp(t,[0,d-.6,d],[1,1,.07])
    y*=e[:,None];put_tail=celesta(69,.84,.48)*env_curve(time(.84),.025,.07)
    add(y,put_tail,d-.84,.19 if stage>=2 else .25,.05)
    if name=="star-fish-ascended":add(y,bubble(.14,rng),d-.17,.14,.24)
    y=fade(y,.001,.035);y-=env_curve(t,.002,.04)[:,None]*y.sum(axis=0)/max(env_curve(t,.002,.04).sum(),1)
    return y


def write_sound3(name,y):
    if name in PROTECTED_SONGS:
        raise ValueError("Delivered songs cannot be overwritten")
    # The new payload uses compact mono effects and stereo music or cinematic cues.
    ac=2 if name in SOUND3_STEREO or name.startswith('preview-') else 1
    br='64k' if name in {'bait-loop','preview-bait','preview-stars'} else '96k' if name.startswith('star-') else '64k' if ac==2 else '48k'
    if ac==1:y=np.repeat(y.mean(axis=1,keepdims=True),2,axis=1)
    paths=[OUT/(name+'.mp3')]+([OUT/(name+'.ogg')] if name in SOUND3_LOOPS else [])
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/'master.wav';wav24(wav,y)
        for path in paths:
            codec=['-c:a','libmp3lame','-b:a',br] if path.suffix=='.mp3' else ['-c:a','libvorbis','-q:a','2']
            run(['-i',wav,'-ac',ac,'-ar',44100,*codec,path])
        highest=max(peak(decode(p)) for p in paths)
        if highest>-1:
            wav24(wav,y*10**((-1.2-highest)/20))
            for path in paths:
                codec=['-c:a','libmp3lame','-b:a',br] if path.suffix=='.mp3' else ['-c:a','libvorbis','-q:a','2']
                run(['-i',wav,'-ac',ac,'-ar',44100,*codec,path])
    return paths


def sound3_render(stage):
    tag=f'sound3-pass{stage}';rows=[];panels=[];seams={}
    def check(name,paths):
        for path in paths:rows.append(metrics(path));print(rows[-1],flush=True)
        x=decode(paths[-1]);panel=plot(x,44100);png(QC/f'{tag}-{name}.png',panel);panels.append(panel)
        if name in SOUND3_LOOPS:
            seams[name]=loop_seam(x,44100);n=round(.15*44100);png(QC/f'{tag}-{name}-join.png',plot(np.concatenate([x[-n:],x[:n]]),44100,720,220))
    for name in SOUND3:
        y=bait_tune(stage) if name=='bait-loop' else star_cue(name,stage) if name.startswith('star-') else desk_cue(name,stage)
        target=-30 if name=='bait-loop' else -19 if name.startswith('star-') else -31 if name=='pencil' else -29 if name=='pencil-dot' else -25 if name=='bait-burst' else -23
        y=plain_master(y,target)
        check(name,write_sound3(name,y))
    if stage>=2:
        def src(n):return sound_array(OUT/(n+('.ogg' if n in SOUND3_LOOPS else '.mp3')))
        dur=6.25;base=2.71;scale=1.15/1.3;plunge=base+1.83
        t=time(dur);mix=np.zeros((len(t),2));sea=sound_array(OUT/'sea.ogg')[:len(mix)]
        duck=np.where(t<base,1,.42+.58*np.exp(-np.maximum(t-base,0)/.08));mix+=sea*duck[:,None]
        for n,at,g in [('paper-in',0,.75),('pencil-dot',.55,.70),('pencil-dot',1.48,.70),('wipe-paper',1.80,.65),('scribble',2.25,.70)]:add(mix,src(n),at,g)
        add(mix,fade(src('pencil')[:round(.8*FS)],.035,.06),.58,.55)
        for n,u,g in [('peel',.10,.72),('bend',.28,.68),('squash',.68,.76),('paint',.74,.65),('round',.96,.75)]:
            x=src(n)
            if n=='squash':
                add(mix,fade(signal.resample_poly(x[:round(.22*FS)],115,130,axis=0),.002,.008),base+u*scale,g)
                add(mix,fade(signal.resample_poly(x[round(.22*FS):],115,130,axis=0),.003,.012),base+.9*scale,g)
            else:add(mix,signal.resample_poly(x,115,130,axis=0),base+u*scale,g)
        for n,h,g in [('hook-in',0,.65),('hook-catch',.30,.73),('cast',.58,.85)]:add(mix,src(n) if n!='cast' else sound_array(OUT/'cast.mp3'),base+1.15+.68*h,g)
        add(mix,sound_array(OUT/'dive.mp3'),plunge,.8)
        # The final plunge uses the game's camera-driven underwater filter and the music bypasses it.
        k=np.clip((t-plunge-.23)/1.3,0,1);cam=np.where(k<.5,4*k**3,1-(-2*k+2)**3/2)*1.05-.05
        cutoff=20000*(700/20000)**np.clip(cam*1.5,0,1);z=np.zeros_like(mix);state=np.zeros((1,2,2))
        for i in range(0,len(mix),round(.015*FS)):
            j=min(len(mix),i+round(.015*FS));sos=signal.butter(2,float(cutoff[(i+j-1)//2]),fs=FS,output='sos');z[i:j],state=signal.sosfilt(sos,mix[i:j],axis=0,zi=state)
        home=sound_array(OUT/'theme.ogg')[6*FS:round(6.6*FS)];add(z,fade(home,.001,.6),0,.48)
        tune=src('bait-loop')[:round((base+.12)*FS)];add(z,fade(tune,.6,.12),0,.40)
        check('preview-bait',write_sound3('preview-bait',plain_master(fade(z*.88,.01,.14),-21)))
        parts=[];ur=sound_array(OUT/'reveal-ur.mp3')*.90
        for name in SOUND3:
            if name.startswith('star-'):parts.extend([src(name),ur,np.zeros((round(.36*FS),2))])
        check('preview-stars',write_sound3('preview-stars',plain_master(np.concatenate(parts[:-1]),-16)))
    out=np.full((math.ceil(len(panels)/4)*184,4*366,3),[23,33,48],np.uint8)
    for i,a in enumerate(panels):r,c=divmod(i,4);out[r*184:r*184+178,c*366:c*366+360]=a
    png(QC/f'{tag}-atlas.png',out);(QC/f'{tag}-metrics.json').write_text(json.dumps(rows,indent=2));(QC/f'{tag}-seams.json').write_text(json.dumps(seams,indent=2))



# Sound four is an original non-musical harbour soundscape and a beat-synced film.
SOUND4 = {"market-bed":32, "mk-open":.9, "mk-close":.5, "mk-flap":.7,
          "mk-pack":.3, "mk-pack-2":.3, "mk-pack-3":.3,
          "mk-buyer":.6, "mk-buyer-2":.6, "mk-buyer-3":.6, "mk-buyer-4":.6,
          "mk-offer":.35, "mk-walk":.45, "mk-insult":.6, "mk-hammer":.8,
          "mk-pay":.9, "mk-pay-small":.42, "mk-pay-medium":.65,
          "mk-regret":1.1, "mk-best":1.3, "pos-exchange":.9, "pos-pay":.8,
          "pos-clear":2.2, "opening":13.75, "opening-cast":.9}
FILM4 = [("drop",.150),("ripple",.9375),("bite",2.34375),("dive",2.53125),
         ("cut-1",3.28125),("cut-2",4.21875),("cut-3",5.15625),("cut-4",6.09375),
         ("cut-5",6.796875),("cut-6",7.5),("pause",8.0859375),("breach",8.90625),("title",9.84375)]


def throat(d,rng,f0=150, vowel=None, rise=0, airy=.15):
    # Aperiodic glottal excitation with moving formants, individual syllable contours and no words.
    t=time(d); q=t/d
    if vowel is None:vowel=rng.uniform(0,1)
    a=rng.uniform(.7,1.3); f=f0*(1+.13*np.sin(2*np.pi*(.6+q)*q+rng.uniform(-2,2))+rise*q+.022*np.sin(2*np.pi*7*t))
    p=phase(f,t); f1=(370+350*vowel)*(1+.13*np.sin(q*np.pi))*a
    f2=(1020+700*(1-vowel))*(1-.17*q)*a
    z=np.zeros(len(t))
    for h in range(1,min(26,int(5000/f0))):
        hf=h*f; form=.09+1.2*np.exp(-.5*((hf-f1)/130)**2)+.65*np.exp(-.5*((hf-f2)/240)**2)+.12*np.exp(-.5*((hf-2650)/350)**2)
        z+=form*np.sin(h*p+.16*np.sin(2*np.pi*(2+h*.07)*t))/(h**.58)
    en=env_curve(t,min(.045,d*.24),min(.09,d*.30))*(.8+.2*np.sin(np.pi*q))
    z=unit(z)*en+airy*noise(d,rng,350,3700)*en
    return z


def chatter(d,rng,f0, syllables=4):
    t=time(d); y=np.zeros(len(t))
    lengths=rng.uniform(.65,1.35,syllables); lengths*=d/lengths.sum()
    at=0
    for k,l in enumerate(lengths):
        x=throat(l*.87,rng,f0*rng.uniform(.87,1.13),rise=rng.uniform(-.21,.15))
        i=round(at*FS); n=min(len(x),len(t)-i);y[i:i+n]+=x[:n]*rng.uniform(.65,1.0)
        at+=l
    return y


def bird(d,rng,hen=False):
    t=time(d);y=np.zeros(len(t)); n=3 if hen else 2
    for j in range(n):
        a=j*d/n; b=min(d-a,d/n*rng.uniform(.63,.93)); tt=time(b)
        f=(550 if hen else 750)*(1+.65*np.sin(np.pi*tt/b)**1.5)*(1+.12*j)
        p=phase(f,tt); v=(np.sin(p)+.34*np.sin(2*p)+.19*np.sin(3*p)+.22*noise(b,rng,950,3900))*env_curve(tt,.008,.035)
        i=round(a*FS);y[i:i+len(v)]+=v
    return y


def wetstep(d,rng,heavy=1):
    return .60*wood(d,rng,125*heavy)+.22*splash(d,rng,.65)+.17*grain(d,rng,450,2200,.055)


def ice(d,rng,count=16):
    y=np.zeros((len(time(d)),2))
    for j in range(count):
        at=rng.uniform(0,d*.76); length=min(.065,d-at); t=time(length)
        x=grain(length,rng,1800,9400,.014)+.36*np.sin(phase(rng.uniform(1750,4800),t))*shape(t,.0006,.014)
        add(y,x,at,rng.uniform(.14,.37),rng.uniform(-.85,.85))
    return y


def metal(d,rng,note=62,glass=False):
    t=time(d); f=freq(note); p=phase(f,t)
    return (np.sin(p)*.64+.24*np.sin(2.01*p)*np.exp(-t/.11)+.23*np.sin((3.94 if glass else 2.76)*p)*np.exp(-t/.055)+.17*grain(d,rng,1500,6800,.017))*shape(t,.001,.10 if not glass else .18)


def sea_coins(d,rng,n):
    y=np.zeros((len(time(d)),2))
    for j in range(n):
        at=.012+(d-.18)*(j/max(1,n-1))**.8+rng.uniform(0,.012)
        dur=min(.22,d-at)
        add(y,metal(dur,rng,[50,57,62,64,67,69,71][j%7]),at,.50*rng.uniform(.6,1),rng.uniform(-.6,.6))
        add(y,splash(min(.13,d-at),rng,.42),at,.10,rng.uniform(-.5,.5))
    return y


def market_bed(stage):
    d=32; t=time(d); rng=np.random.default_rng(40810); crowd=np.zeros((len(t),2)); mid=crowd.copy(); near=crowd.copy()
    # Forty-two distinct throats occupy fixed positions; their short indistinct turns overlap.
    for i in range(42):
        f0=rng.uniform(96,265); pan=rng.uniform(-.85,.85); distant=rng.uniform(.52,1)
        for j in range(rng.integers(7,11)):
            at=rng.uniform(0,d); dur=rng.uniform(.48,1.45)
            v=chatter(dur,rng,f0,int(rng.integers(3,7)))
            cutoff=1250+(1-distant)*1500
            v=signal.sosfilt(signal.butter(2,cutoff,fs=FS,output="sos"),v)
            add(crowd,fade(v,.009,.028),at,rng.uniform(.009,.021)*(1.32 if stage>=2 else 1)/distant,pan,True)
    # The harbour air is independent of the crowd and keeps its periodic continuity.
    for c in range(2):
        crowd[:,c]+=.015*noise(d,rng,75,540,True)*(.82+.18*np.sin(2*np.pi*t/8+c))+.006*noise(d,rng,800,2200,True)
    for at,pan in [(1.1,-.8),(12.8,.72),(26.0,-.42)]:
        add(crowd,bird(.76,rng),at,.024,pan,True)
    for at in [6.2,6.59,7.06,19.3,19.72]:
        add(crowd,metal(.28,rng,50),at,.025,-.65,True)
    add(crowd,bell(50,2.3,1.0,.15),17.8,.045,.51,True)
    # Wheels, cobbles and harness move across the square.
    for begin,direction in [(2.6,1),(21.2,-1)]:
        for j in range(12):
            a=begin+j*.26+rng.uniform(-.04,.04); pan=direction*(-.80+1.6*j/11)
            add(mid,wetstep(.20,rng,.75),a,.038,pan,True)
            if j%2==0:add(mid,metal(.22,rng,[62,69,64][j%3]),a+.07,.023,pan,True)
        add(mid,creak(1.3,rng,90,240),begin+.5,.037,direction*.36,True)
    for at,pan in [(5.5,.42),(14.6,-.51),(29.7,.62)]:
        add(mid,wood(.34,rng,105),at,.095,pan,True)
        add(mid,ice(.57,rng,25),at+.44,.032,pan,True)
    for at,pan in [(8.3,-.56),(25.3,.3)]:
        add(mid,breath(1.25,rng),at,.021,pan,True)
        add(mid,creak(.62,rng,130,350),at+.23,.035,pan,True)
    add(mid,bird(.66,rng,True),10.8,.043,.66,True)
    add(mid,bird(.68,rng,True),11.61,.036,.47,True)
    add(mid,creak(.8,rng,260,410),18.8,.033,-.37,True)
    for a,p in [(0.21,.2),(7.5,-.4),(15.7,.6),(27.5,-.15)]:
        add(near,bubble(.18,rng),a,.039,p,True)
    for a in [3.85,4.13]:
        add(near,wetstep(.23,rng,1.4),a,.082,.36,True)
        add(near,ice(.17,rng,8),a+.04,.04,.36,True)
    for a in [9.1,9.43,9.86,16.2,16.48]:
        add(near,fade(graphite(.23,rng),.015,.04),a,.026,-.32,True)
    for a in [13.5,23.4]:
        add(near,metal(.35,rng,57,True),a,.047,.40,True)
    add(near,bell(69,.7,.20,.25),30.4,.046,-.16,True)
    # The outer square is diffuse; near activity stays local and tactile.
    y=cinema_space(crowd,.01,.06,.14,True)+cinema_space(mid,.06,.10,.04,True)+cinema_space(near,.035,.025,0,True)
    if stage>=2:
        # Reduce voice-band masking without removing the narrow formants that identify the crowd.
        band=signal.sosfilt(signal.butter(2,[1000,3000],"bandpass",fs=FS,output="sos"),np.tile(y,(2,1)),axis=0)[len(y):]
        y-=.37*band
        rms=np.sqrt(np.mean(y*y)); y=2.15*rms*np.tanh(y/(2.15*rms))
    y=trim_seam(y)
    if stage>=2:y=fade(y,.009,.009)
    return y


def crowd_react(d,rng,cheer=False):
    y=np.zeros((len(time(d)),2))
    for j in range(24):
        at=rng.uniform(0,.18); dur=min(d-at,rng.uniform(.23,.65 if cheer else .48))
        v=throat(dur,rng,rng.uniform(100,260),.13 if not cheer else rng.uniform(.42,.88),rise=rng.uniform(.05,.35) if cheer else -.22)
        add(y,v,at,.05,rng.uniform(-.88,.88))
    return y


def market_cue(name,stage):
    d=SOUND4[name]; rng=np.random.default_rng(41000+list(SOUND4).index(name)); y=np.zeros((len(time(d)),2))
    def put(x,at=0,g=1,p=0):add(y,x,at,g,p)
    if name=="mk-open":
        for a,p,n in [(0,-.25,69),(.20,.22,76)]:put(bell(n,.65,.18,.54),a,.54,p)
        put(creak(.57,rng,105,480),.28,.45,-.40);put(wood(.25,rng,139),.63,.37)
        put(crowd_react(.38,rng,True),.49,.11)
    elif name=="mk-close":
        put(creak(.25,rng,410,96),0,.24,-.22);put(wood(.30,rng,103),.14,.9);put(metal(.18,rng,62),.30,.30,.27)
    elif name=="mk-flap":
        for j,a in enumerate([0,.022,.039,.065,.086,.123,.15,.18,.205,.26,.37,.49]):
            put(wood(.12,rng,180+j*8),a,.39 if j<9 else .62,rng.uniform(-.7,.7));put(grain(.07,rng,950,3800,.016),a,.13)
    elif name.startswith("mk-pack"):
        put(grain(.18,rng,800,3100,.07),0,.21);put(ice(.24,rng,19),.012,.74);put(wood(.13,rng,210),.09,.35)
    elif name.startswith("mk-buyer"):
        put(wetstep(.23,rng),0,.54,-.23);put(wetstep(.2,rng,1.13),.17,.42,.16)
        put(throat(.25,rng,rng.uniform(83,190),rng.uniform(.1,.8),-.34,.52),.32,.32);put(bubble(.19,rng),.37,.16)
    elif name=="mk-offer":
        put(fade(graphite(.23,rng),.003,.03),0,.24);put(wood(.19,rng,193),.15,.67);put(metal(.15,rng,62),.17,.16)
    elif name=="mk-walk":
        put(wetstep(.19,rng),0,.46,.22);put(wetstep(.17,rng),.19,.25,.63);put(breath(.4,rng),0,.14,.55)
    elif name=="mk-insult":
        put(throat(.32,rng,96,.4,-.43,.8),0,.48);put(grain(.30,rng,250,2300,.12),.095,.18);put(wood(.22,rng,145),.32,.65)
    elif name=="mk-hammer":
        put(wood(.48,rng,92),0,1);put(impact_body(.32,rng,1.2),0,.65);put(wood(.22,rng,115),.085,.14,-.7);put(wood(.25,rng,104),.143,.09,.72)
    elif name.startswith("mk-pay"):
        n=4 if name.endswith("small") else 9 if name.endswith("medium") else 16
        put(sea_coins(d,rng,n));put(wood(.22,rng,142),0,.26)
    elif name=="mk-regret":
        put(crowd_react(.55,rng),0,.54);put(bird(.60,rng),.49,.42,.63)
        if stage>=2:put(throat(.45,rng,144,.12,-.21),0,.12,-.24)
    elif name=="mk-best":
        put(crowd_react(1.1,rng,True),0,.62);put(ice(.64,rng,28),.22,.31)
        for j,a in enumerate([0,.17,.34,.54,.73]):put(bell([69,76,74,69,76][j],.55,.17,.35),a,.33,(-1)**j*.31)
    elif name.startswith("pos-"):
        if name=="pos-exchange":
            put(sea_coins(.5,rng,8),0,.52);put(creak(.38,rng,130,240),.10,.15)
            if stage>=2:put(metal(.14,rng,62),0,.19)
            for j,n in enumerate([62,69,64]):put(metal(.40,rng,n,True),.35+j*.105,.55,[-.28,0,.28][j])
        elif name=="pos-pay":
            put(sea_coins(.45,rng,7),0,.55);put(wood(.28,rng,115),.38,.79)
            if stage>=2:put(metal(.14,rng,50),0,.22)
            put(creak(.25,rng,215,94),.53,.24)
            for j,n in enumerate([50,57,52]):put(metal(.20,rng,n),.02+j*.10,.37)
        else:
            put(wood(.38,rng,89),0,1.02);put(impact_body(.38,rng,1.4),0,.70)
            for j,n in enumerate([50,57,52]):put(metal(.22,rng,n),.025+j*.075,.25)
            for j in range(31):
                a=(.94 if j==0 else 1.15+rng.uniform(0,.83))
                put(grain(.13,rng,430,4200,.028)+.22*wood(.13,rng,250),a,rng.uniform(.17,.31),rng.uniform(-.89,.89))
    elif name=="opening-cast":
        put(creak(.20,rng,200,500),0,.4);put(sweep(.24,rng,True),0,.26)
        put(splash(.66,rng,1.15),.205,.7);put(bubble(.30,rng),.41,.29)
    wet=.08 if name not in {"mk-hammer","mk-best","mk-regret","pos-clear"} else .16
    z=cinema_space(y,wet,.055 if name.startswith("mk") else .025,.03)
    if name=="pos-clear":
        # The first applause breaks a near-silent interval after the stamp.
        z[int(.42*FS):int(.93*FS)]*=.045
    return fade(z,.0006,.055)


def opening4(stage):
    d=13.75;rng=np.random.default_rng(41528); y=np.zeros((len(time(d)),2))
    def put(x,a,g=1,p=0):add(y,x,a,g,p)
    def shot(a,d,fn):
        z=np.zeros((len(time(d)),2))
        fn(lambda x,t=0,g=1,p=0:add(z,x,t,g,p))
        put(fade(cinema_space(z,.07,.11,.15),.0007,.035),a)
    shot(.15,.72,lambda p:(p(bubble(.60,rng),0,.47),p(metal(.51,rng,74,True),0,.17)))
    shot(.9375,1.35,lambda p:(p(falling_sub(1.33,83,31,True),0,.66),p(splash(1.3,rng,.42),0,.17)))
    shot(2.34375,.1875,lambda p:(p(wood(.18,rng,91),0,1.0),p(grain(.18,rng,700,8500,.038),0,.7)))
    shot(2.53125,.75,lambda p:(p(splash(.74,rng,.75),0,.65),p(falling_sub(.74,140,29),0,.9),p(breath(.66,rng,False),0,.31)))
    shot(3.28125,.938,lambda p:(p(metal(.32,rng,50),0,.42),p(wood(.19,rng,240),0,.65),p(throat(.65,rng,73,.2,-.12,.6),.15,.38)))
    shot(4.21875,.9375,lambda p:(p(splash(.91,rng,1.2),0,.68),p(impact_body(.42,rng,1.15),0,.65),p(breath(.42,rng),.18,.28,-.65),p(breath(.42,rng),.35,.25,.65)))
    def dice(p):
        for j,a in enumerate([0,.106,.23,.405,.52,.61]):p(metal(.23,rng,[62,69,64,74,69,67][j],True)+.24*wood(.23,rng,290),a,.61/(1+.1*j),(-1)**j*.64)
    shot(5.15625,.9375,dice)
    shot(6.09375,.703125,lambda p:(p(wood(.29,rng,145),0,.72),p(breath(.66,rng),0,.36,-.78),p(breath(.61,rng),.025,.35,.78),p(creak(.42,rng,330,780),.10,.39),p(metal(.34,rng,76,True),.25,.36)))
    shot(6.796875,.703125,lambda p:(p(falling_sub(.70,89,32),0,.64),p(throat(.68,rng,83,.18,-.42,.19),0,.51),p(bell(69,.5,.31,.3),0,.38),p(bell(62,.43,.2,.3),.17,.27)))
    shot(7.5,.5859375,lambda p:(p(impact_body(.54,rng,1.7),0,1.0),p(living([38,45,50],.58,rng,"brass",.008,.09),0,.43),p(breath(.52,rng),0,.45),p(grain(.5,rng,800,6000,.1),.035,.28)))
    # The original rhythmic pulse moves from quarter notes to eighths to sixteenths.
    for a in np.arange(3.28125,8.085,.46875):
        for j in range(1 if a<5.15 else 2 if a<6.79 else 4):
            at=a+j*.46875/(1 if a<5.15 else 2 if a<6.79 else 4)
            if at<8.04:put(falling_sub(min(.13,8.086-at),91,43),at,.25+.25*(at-3.28)/4.8)
    # Silence is a hard change at the pause, not a global fade; only the heartbeat survives.
    pause=8.0859375; y[round(pause*FS):]=0
    for a,g in [(pause,.44),(pause+.15,.25)]:put(falling_sub(.19,77,42),a,g)
    breach=8.90625
    put(cinema_space(stereo(splash(1.75,rng,1.3)),.10,.14,.09),breach,.83)
    put(cinema_space(living([38,45,50,57,62],2.0,rng,"brass",.012,.48),.10,.13,.19),breach,.83)
    put(cinema_space(living([50,57,62,69,74],2.3,rng,"choir",.055,.70),.07,.11,.19),breach,.45)
    put(impact_body(.9,rng,1.5),breach,1.05)
    title=9.84375
    put(impact_body(.48,rng,1.15),title,.8)
    for j,n in enumerate([74,78,81]):put(metal(.48,rng,n,True),title+j*.055,.43,[-.42,0,.42][j])
    put(creak(.66,rng,180,570),title+.09,.31)
    put(cinema_space(living([38,50,57,62,66,69,74],3.9,rng,"brass",.03,1.6),.055,.10,.17),title,.62)
    put(cinema_space(living([50,57,62,66,69,74],3.9,rng,"choir",.06,1.8),.06,.10,.19),title,.53)
    if stage>=2:
        # Make the six cut signatures intelligible on phone speakers, then lift the final D-major opening.
        y[:round(breach*FS)]*=.84
        y[round(breach*FS):]*=1.10
    return fade(y,0,.38)


def write_sound4(name,y):
    if name in PROTECTED_SONGS:
        raise ValueError("Delivered songs cannot be overwritten")
    paths=[OUT/(name+".mp3")]+([OUT/(name+".ogg")] if name=="market-bed" else [])
    br="112k" if name=="opening" else "64k" if name=="preview-opening" else "48k" if name=="preview-market" else "64k"
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/"master.wav";wav24(wav,y)
        for p in paths:
            opts=["-c:a","libmp3lame","-b:a",br] if p.suffix==".mp3" else ["-c:a","libvorbis","-q:a","1"]
            run(["-i",wav,"-ac",2,"-ar",44100,*opts,p])
        high=max(peak(decode(p)) for p in paths)
        if high>-1.15:
            wav24(wav,y*10**((-1.3-high)/20))
            for p in paths:
                opts=["-c:a","libmp3lame","-b:a",br] if p.suffix==".mp3" else ["-c:a","libvorbis","-q:a","1"]
                run(["-i",wav,"-ac",2,"-ar",44100,*opts,p])
    return paths


def sound4_previews(check):
    def src(n):return sound_array(OUT/(n+(".ogg" if n=="market-bed" else ".mp3")))
    # A visitor lets the film finish, then casts after its tail, and hears the home theme.
    y=np.zeros((len(time(17.5)),2));add(y,src("opening"),0,.88);add(y,src("opening-cast"),13.75,.88)
    add(y,fade(sound_array(OUT/"theme.ogg")[:len(time(2.85))],1.5,.08),14.65,.48*.88)
    check("preview-opening",plain_master(y,-19,cap=-2))
    y=np.zeros((len(time(90)),2));bed=np.tile(src("market-bed"),(3,1))[:len(y)];tt=time(90)
    level=np.interp(tt,[0,.4,17,17.4,48,48.035,48.5,48.9,57,57.4,88,88.4,90],
                    [0,.56,.56,.43,.43,.052,.052,.43,.43,.18,.18,0,0])
    # Model the auction and canvas tent with the same room transitions as the player.
    auction=np.clip((tt-17)/.4,0,1); tent=np.clip((tt-57)/.4,0,1)
    a=signal.sosfilt(signal.butter(2,4800,fs=FS,output="sos"),bed,axis=0)
    b=signal.sosfilt(signal.butter(2,1100,fs=FS,output="sos"),bed,axis=0)
    blend=bed*(1-auction[:,None])+a*auction[:,None]
    y+=(blend*(1-tent[:,None])+b*tent[:,None])*level[:,None]*.75
    # The delivered tune is only read and mixed as it plays at the actual market.
    music_path=OUT/"market-loop.ogg"
    if music_path.exists():
        tune=sound_array(music_path)
        available=np.tile(tune,(math.ceil(len(y)/len(tune)),1))[:len(y)]
        gain=np.interp(tt,[0,.30,.80,88,88.30,90],[0,0,.48*10**(-4/20),.48*10**(-4/20),0,0])
        y+=available*gain[:,None]
    else:
        y+=(blend*(1-tent[:,None])+b*tent[:,None])*level[:,None]*.25
    for n,a in [("mk-open",0),("mk-flap",.55),("mk-pack",6),("mk-pack-2",8),("mk-pack-3",10),
                ("mk-buyer",18),("mk-offer",18.55),("mk-walk",24),("mk-buyer-2",24.36),("mk-offer",24.92),
                ("mk-insult",31),("mk-buyer-3",31.65),("mk-offer",32.22),("mk-walk",40),("mk-buyer-4",40.35),("mk-offer",40.9),
                ("mk-hammer",48),("mk-pay",48.25),("mk-best",48.70),("pos-exchange",58),("pos-pay",65),("pos-pay",73),("pos-clear",82),("mk-close",88)]:
        add(y,src(n),a,.80)
    check("preview-market",plain_master(y,-26,cap=-2))


def sound4_render(stage):
    tag=f"sound4-pass{stage}";rows=[];panels=[];seams={}
    def check(name,y):
        paths=write_sound4(name,y)
        for p in paths:
            r=metrics(p);rows.append(r);print(r,flush=True)
            if name=="market-bed":seams[p.name]=loop_seam(decode(p),44100)
        x=decode(paths[-1]);a=plot(x,44100,720 if name in {"opening","market-bed","preview-market"} else 360,178)
        png(QC/f"{tag}-{name}.png",a);panels.append(plot(x,44100))
        if name=="market-bed":
            n=6615;png(QC/f"{tag}-market-join.png",plot(np.concatenate([x[-n:],x[:n]]),44100,720,220))
            windows=x[:len(x)//4410*4410].reshape(-1,4410,2);r=np.sqrt(np.mean(windows**2,axis=(1,2)))
            seams["event_rms_above_global_db"]=float(20*np.log10(r.max()/np.sqrt(np.mean(x*x))))
    for n in SOUND4:
        y=market_bed(stage) if n=="market-bed" else opening4(stage) if n=="opening" else market_cue(n,stage)
        target=-29 if n=="market-bed" else -17 if n=="opening" else -21 if n in {"mk-hammer","mk-best","pos-clear"} else -25
        check(n,plain_master(y,target,cap=-2.0))
    if stage>=2: sound4_previews(check)
    out=np.full((math.ceil(len(panels)/4)*184,4*366,3),[23,33,48],np.uint8)
    for i,a in enumerate(panels):r,c=divmod(i,4);out[r*184:r*184+178,c*366:c*366+360]=a
    png(QC/f"{tag}-atlas.png",out);(QC/f"{tag}-metrics.json").write_text(json.dumps(rows,indent=2));(QC/f"{tag}-seams.json").write_text(json.dumps(seams,indent=2))


def new_main():
    p=argparse.ArgumentParser()
    p.add_argument("--phase",choices=["baseline","cinema","theme","ui","preview","sound3","sound4","sound4-previews","all"],default="all")
    p.add_argument("--pass",dest="stage",type=int,choices=[1,2,3],default=3)
    p.add_argument("--new",action="store_true")
    args=p.parse_args(); QC.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
    def check(name,paths,rows,panels,tag):
        for path in paths:
            m=metrics(path); rows.append(m); print(m,flush=True)
        if paths:
            y=decode(paths[0]); panel=plot(y,44100)
            png(QC/f"{tag}-{name}.png",panel); panels.append(panel)
    def atlas(panels,tag,rows):
        cols=4; out=np.full((math.ceil(len(panels)/cols)*184,cols*366,3),[23,33,48],np.uint8)
        for i,a in enumerate(panels):
            r,c=divmod(i,cols); out[r*184:r*184+178,c*366:c*366+360]=a
        png(QC/f"{tag}-atlas.png",out)
        (QC/f"{tag}-metrics.json").write_text(json.dumps(rows,indent=2),encoding="utf8")
    if args.phase=="sound4-previews":
        rows=[]
        def preview_check(name,y):
            for path in write_sound4(name,y):
                rows.append(metrics(path))
                png(QC/f"sound4-final-{name}.png",plot(decode(path),44100,720,178))
        sound4_previews(preview_check)
        (QC/"sound4-final-preview-metrics.json").write_text(json.dumps(rows,indent=2))
        return
    if args.phase=="sound4":
        sound4_render(args.stage)
        return
    if args.phase=="sound3":
        sound3_render(args.stage)
        return
    if args.phase=="baseline":
        rows=[]; panels=[]
        sounds={name:sound_array(OUT/(name+".mp3")) for name in CINEMA}
        mix=cinematic_mix(sounds,0)
        png(QC/"cinema-before.png",plot(mix,width=1100,height=250))
        data=arc_stats(mix,timeline())
        for name in CINEMA:
            v=sounds[name]; a=np.max(np.abs(v),axis=1)
            nz=np.flatnonzero(a>a.max()*.01)
            data.setdefault("tail_end_db40_s",{})[name]=float(nz[-1]/FS) if len(nz) else 0
        (QC/"cinema-before.json").write_text(json.dumps(data,indent=2),encoding="utf8")
        for name in NEW_NAMES:
            paths=[OUT/(name+".mp3")]
            if name=="theme":paths.append(OUT/"theme.ogg")
            check(name,paths,rows,panels,"sound2-draft")
        atlas(panels,"sound2-draft",rows)
        return
    if args.phase in ("cinema","all") and not args.new:
        tag=f"cinema-pass{args.stage}"; rows=[]; panels=[]
        for name in CINEMA:
            y=cinematic(name,args.stage)
            if name in LOOPS:y=trim_seam(y)
            y=plain_master(y,CINEMA_LUFS[name])
            check(name,write_audio(name,y),rows,panels,tag)
        sounds={name:sound_array(OUT/(name+".ogg" if name in LOOPS else name+".mp3")) for name in CINEMA}
        mix=cinematic_mix(sounds,args.stage)
        path=write_audio("preview-cinema",mix)
        check("preview-cinema",path,rows,panels,tag)
        png(QC/f"{tag}-arc.png",plot(mix,width=1100,height=280))
        hp=signal.sosfilt(signal.butter(4,200,"highpass",fs=FS,output="sos"),mix,axis=0)
        png(QC/f"{tag}-phone.png",plot(hp,width=1100,height=280))
        data=arc_stats(mix,timeline())
        for name,y in sounds.items():
            a=np.max(np.abs(y),axis=1); nz=np.flatnonzero(a>a.max()*.01)
            data.setdefault("tail_end_db40_s",{})[name]=float(nz[-1]/FS) if len(nz) else 0
        data["events"]=timeline()
        (QC/f"{tag}-arc.json").write_text(json.dumps(data,indent=2),encoding="utf8")
        atlas(panels,tag,rows)
    if args.phase in ("theme","all") or args.new:
        # The old theme phase now measures the delivered songs without generating audio.
        rows=[]; panels=[]; tag="sound4-delivered-songs"
        for name in sorted(PROTECTED_SONGS):
            paths=[p for p in (OUT/(name+".ogg"),OUT/(name+".mp3")) if p.exists()]
            if not paths:continue
            check(name,paths,rows,panels,tag)
            for path in paths:
                x=decode(path); n=round(.15*44100)
                (QC/f"{tag}-{path.name}-seam.json").write_text(json.dumps(loop_seam(x,44100),indent=2))
                png(QC/f"{tag}-{path.name}-join.png",plot(np.concatenate([x[-n:],x[:n]]),44100,720,220))
        if panels:atlas(panels,tag,rows)
    if args.phase in ("ui","all") or args.new:
        rows=[]; panels=[]; seq=[]
        for name in NEW_NAMES:
            if name=="theme":continue
            if name in UI_REDO or not (OUT/(name+".mp3")).exists():
                y=legacy_make(name,True)
                targets={"hover":-30,"count":-29,"filter":-24,"land":-21,"milestone":-26,"bankrupt":-20,"press":-22,"skip":-19}
                if name=="milestone":y*=.88
                # Decode mono as dual mono for the stereo preview, but normalize before encoding.
                if name not in STEREO_NEW:
                    y=np.repeat(y.mean(axis=1,keepdims=True),2,axis=1)
                    target=targets.get(name,TARGETS.get(name,-20))-0.5
                else:target=targets.get(name,TARGETS.get(name,-20))
                paths=write_audio(name,plain_master(y,target))
            else:paths=[OUT/(name+".mp3")]
            check(name,paths,rows,panels,"sound2-ui")
            seq.append(sound_array(paths[0]))
        gap=np.zeros((round(.5*FS),2))
        y=np.concatenate([v for i,x in enumerate(seq) for v in ([x,gap] if i<len(seq)-1 else [x])])
        check("preview-ui",write_audio("preview-ui",y),rows,panels,"sound2-ui")
        atlas(panels,"sound2-ui",rows)
    if args.phase in ("preview","all") and not args.new:
        sounds={name:sound_array(OUT/(name+".ogg" if name in LOOPS else name+".mp3")) for name in CINEMA+["cast","new","land","theme"]}
        mix=cinematic_mix(sounds,3,True)
        rows=[]; panels=[]
        check("preview-cinema",write_audio("preview-cinema",mix),rows,panels,"sound2-final")
        png(QC/"sound2-final-arc.png",plot(mix,width=1100,height=280))
        hp=signal.sosfilt(signal.butter(4,200,"highpass",fs=FS,output="sos"),mix,axis=0)
        png(QC/"sound2-final-phone.png",plot(hp,width=1100,height=280))
        data=arc_stats(mix,timeline(True)); data["events"]=timeline(True)
        (QC/"sound2-final-arc.json").write_text(json.dumps(data,indent=2),encoding="utf8")
        atlas(panels,"sound2-final",rows)


# These two original miniature scenes share the same room as the other entrances.
SOUND5_TICKS = [.140,.295,.467,.657,.865,1.091,1.336,1.601,1.887,2.195,2.525]
SOUND5_NAMES = {"star-hallucination":3.1,"star-early-stopping":3.0}

def sound5_scene(name,stage):
    d=SOUND5_NAMES[name];t=time(d);rng=np.random.default_rng(52015+(name=="star-early-stopping"))
    room=np.zeros((len(t),2));dry=np.zeros_like(room);tick_refs=[]
    if name=="star-hallucination":
        for pan in [-.85,.85]:
            a=noise(d,rng,150,1700)*(.07+.05*np.sin(np.pi*t/d))*env_curve(t,.003,.12)
            add(room,a,0,1,pan)
        for i,note in enumerate([50,57,62,66,69]):
            tt=time(2.46);bend=np.clip((tt+.24-2.10)/.60,0,1)
            f=freq(note)*2**(-.5*bend/12)
            for j in range(3):
                p=phase(f*(1+[-.002,0,.002][j]),tt)
                a=(np.sin(p)+.21*np.sin(2*p)+.07*np.sin(3*p))*env_curve(tt,.29,.59)
                add(room,a,.24,.060 if i<2 else .078,(j-1)*.72)
        for i,(at,note) in enumerate(zip([.36,.61,.86],[50,57,54])):
            tt=time(.42);f=freq(note)*(1+.012*np.sin(2*np.pi*3.2*tt))
            p=phase(f,tt)
            whale=(np.sin(p)+.42*np.sin(2*p)+.16*np.sin(3*p))*env_curve(tt,.04,.17)
            add(room,whale,at,.29,(-1)**i*.43)
            echo=whale[:round(.13*FS)][::-1]*env_curve(time(.13),.065,.014)
            add(room,echo,at-.13,.16,-.59)
        y=cinema_space(room,.10,.16,.22)
        # A mirage loses both its pitch and space as the real sound comes forward.
        y*=np.interp(t,[0,2.10,2.70,d],[1,1,0,0])[:,None]
        for i,at in enumerate([1.35,1.66,1.97]):
            add(dry,splash(.19,rng,.65),at,.35 if stage==1 else .44,(i-1)*.18)
            add(dry,wood(.11,rng,170+i*8),at,.12,0)
        for i,at in enumerate([2.08,2.23,2.38]):
            tt=time(.18);p=phase((540-i*115)*np.exp(-tt/.12)+125,tt)
            add(dry,(np.sin(p)+.29*np.sin(2*p))*shape(tt,.002,.05),at,.29,(-1)**i*.22)
        add(dry,breath(.27,rng,True),2.75,.048 if stage==1 else .035,.06)
        y+=dry
    else:
        # A distant original waltz follows the increasing distance between pendulum turns.
        add(room,noise(2.65,rng,170,900)*env_curve(time(2.65),.005,.04),0,.037,-.48)
        chords=[[50,57,62,66],[45,57,61,64],[47,54,59,62],[50,57,62,66]]
        for i,at in enumerate(SOUND5_TICKS):
            dur=(SOUND5_TICKS[i+1]-at+.10) if i<10 else .125
            chord=chords[min(i//3,3)]
            notes=chord[:2] if i%3==0 else chord[2:]
            add(room,living(notes,dur,rng,"strings",.035,.06),at,.15 if i%3==0 else .105,0)
            if i in [1,4,7]:add(room,grain(.10,rng,470,1500,.03),at+.04,.035,-.55)
        add(room,living([38,50,57],1.31,rng,"strings",.49,.10),1.336,.22)
        far=cinema_space(room,.02,.16,.24)
        far=signal.sosfilt(signal.butter(2,1150,"lowpass",fs=FS,output="sos"),far,axis=0)
        for i,at in enumerate(SOUND5_TICKS):
            tt=time(.12)
            tick=(.62*wood(.12,rng,152+i*3)+.31*bell(81-i*.35,.12,.026,.38))
            tick+=.48*noise(.12,rng,1800,5200)*shape(tt,.0009,.0045)
            tick=fade(tick,.0004,.016)
            gain=.27+i*.025
            add(dry,tick,at,gain,(-1)**i*.19*(1-i/14))
            tick_refs.append(tick)
        y=far+dry
        # At the halt there is no room tail. Fade before the cut, not after it.
        end=round(2.65*FS);y[:end]=fade(y[:end],.001,.006 if stage==1 else .010);y[end:]=0
        dress=grain(.13,rng,400,3400,.045)
        add(y,dress,2.685,.12 if stage==1 else .09,-.22)
        shoe=wood(.12,rng,310)+.45*bell(79,.12,.035,.50)
        add(y,shoe,2.825,.19 if stage==1 else .15,.17)
    return fade(y,.001,.080),tick_refs

def sound5_render(stage):
    import hashlib
    blocked=set(SOUND5_NAMES)|{"preview-stars-2"}
    def inventory():
        return {p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.iterdir()) if p.is_file() and p.stem not in blocked}
    before=inventory()
    QC.mkdir(exist_ok=True)
    rows=[]
    for name in SOUND5_NAMES:
        y,ticks=sound5_scene(name,stage)
        path=OUT/(name+".mp3")
        with tempfile.TemporaryDirectory() as tmp:
            wav=Path(tmp)/"master.wav"
            wav24(wav,plain_master(y,-19.0))
            run(["-i",wav,"-ac",2,"-ar",44100,"-c:a","libmp3lame","-b:a","96k",path])
        row=metrics(path);rows.append(row);print(row,flush=True)
        decoded=decode(path)
        png(QC/f"sound5-pass{stage}-{name}.png",plot(decoded,44100,900,220))
        if ticks:
            # Correlate the isolated transient with the decoded waveform in a local window.
            high=signal.sosfilt(signal.butter(3,1700,"highpass",fs=44100,output="sos"),decoded.mean(axis=1))
            measured=[]
            for at,tick in zip(SOUND5_TICKS,ticks):
                ref=signal.resample_poly(tick,147,160)[:round(.018*44100)]
                ref=signal.sosfilt(signal.butter(3,1700,"highpass",fs=44100,output="sos"),ref)
                lo=round((at-.020)*44100);hi=round((at+.020)*44100)+len(ref)
                corr=signal.correlate(high[lo:hi],ref,mode="valid")
                measured.append({"expected":at,"measured":round((lo+int(np.argmax(corr)))/44100,5),"error_ms":round(((lo+int(np.argmax(corr)))/44100-at)*1000,3)})
            (QC/f"sound5-pass{stage}-ticks.json").write_text(json.dumps(measured,indent=2))
    if stage==2:
        y=np.concatenate([sound_array(OUT/"star-hallucination.mp3"),sound_array(OUT/"reveal-ur.mp3"),sound_array(OUT/"star-early-stopping.mp3"),sound_array(OUT/"reveal-ur.mp3")])
        with tempfile.TemporaryDirectory() as tmp:
            wav=Path(tmp)/"preview.wav";wav24(wav,y)
            run(["-i",wav,"-ac",2,"-ar",44100,"-c:a","libmp3lame","-b:a","96k",OUT/"preview-stars-2.mp3"])
    after=inventory()
    assert before==after, "Existing audio changed"
    (QC/f"sound5-pass{stage}-metrics.json").write_text(json.dumps({"cues":rows,"existing_hashes_unchanged":before==after,"existing_files":len(before),"sha256":before},indent=2))


if __name__=="__main__":
    import sys
    if len(sys.argv)==3 and sys.argv[1]=="--sound5":sound5_render(int(sys.argv[2]))
    else:new_main()
