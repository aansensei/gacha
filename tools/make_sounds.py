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
NAMES = {
    "sea": 24, "tap": .09, "dive": 1.5, "approach": 1.9, "bite": .45,
    "reel": 2, "upgrade": .9, "snap": 1, "awake": 1.6, "breach": .9,
    "cutin": 1.2, "flip": 1.1, "stamp": .35, "reveal-low": .5,
    "reveal-sr": 1.2, "reveal-ssr": 2.6, "reveal-ur": 6, "coins": .8,
}
LOOPS = {"sea", "reel"}
IMPACTS = {"tap", "bite", "snap", "stamp", "flip", "reveal-ssr", "reveal-ur"}
TARGETS = {"sea": -30, "reveal-ssr": -14, "reveal-ur": -14}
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


def make(name, second=False):
    d=NAMES[name]; t=time(d); y=np.zeros((len(t),2))
    rng=np.random.default_rng(6500+list(NAMES).index(name))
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
        y=fade(y,.0005 if name in IMPACTS else .002,.002)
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
    OUT.mkdir(exist_ok=True)
    if not FF:
        path=OUT/(name+".wav"); wav24(path,y); return [path]
    targets=[OUT/(name+".mp3")]
    if name in LOOPS: targets.append(OUT/(name+".ogg"))
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/"master.wav"
        for attempt in range(3):
            wav24(p,y)
            for path in targets:
                codec=["-c:a","libmp3lame","-b:a","160k"] if path.suffix==".mp3" else ["-c:a","libvorbis","-q:a","5"]
                run(["-i",p,"-ar","44100","-ac","2",*codec,path])
            highest=max(peak(decode(path)) for path in targets)
            if highest<=-1: break
            y*=10**((-1.25-highest)/20)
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
    return {"file":path.name,"seconds":round(len(x)/fs,4),"peak_dbtp":round(peak(x),2),"lufs":round(lufs(x,fs),2),"bytes":path.stat().st_size,
            "dc":round(float(np.max(np.abs(x.mean(axis=0)))),7),
            "above_180_db":round(10*np.log10(max(np.mean(hp**2)/max(np.mean(x*x),1e-20),1e-20)),2),
            "seam_jump":round(float(np.max(np.abs(x[0]-x[-1]))),6),
            "seam_rms_delta_db":round(float(10*np.log10(max(np.mean(x[:n]**2),1e-20)/max(np.mean(x[-n:]**2),1e-20))),2)}


def preview(sounds):
    y=np.zeros((18*FS,2))
    events=[("dive",0,.8),("approach",1.35,.63),("bite",3.25,1),("reel",3.7,.46),
            ("upgrade",4.9,.8),("upgrade",5.9,.94),("snap",6.6,1),("awake",7.5,.92),
            ("breach",9.1,1),("cutin",10,1),("stamp",11.2,.9),("stamp",11.55,.9),("reveal-ur",12,1)]
    for name,at,gain in events:
        x=sounds[name]
        if name=="reel": x=fade(np.tile(x,(2,1))[:round(2.9*FS)],.002,.04)
        if name=="upgrade" and at==5.9: x=signal.resample_poly(x,400,449,axis=0)
        add(y,x,at,gain)
    return master(y,-14,cap=-2)


def main():
    p=argparse.ArgumentParser(); p.add_argument("--pass",dest="stage",type=int,choices=[1,2],default=2); args=p.parse_args()
    QC.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
    rows=[]; sounds={}; panels=[]
    for name in NAMES:
        y=master(make(name,args.stage==2),TARGETS.get(name,-16),name in LOOPS)
        sounds[name]=y
        for path in write_audio(name,y):
            m=metrics(path); rows.append(m); print(m,flush=True)
        panel=plot(y); png(QC/f"pass{args.stage}-{name}.png",panel); panels.append(panel)
    y=preview(sounds)
    for path in write_audio("preview-ur",y):
        m=metrics(path); rows.append(m); print(m,flush=True)
    panel=plot(y); png(QC/f"pass{args.stage}-preview-ur.png",panel); panels.append(panel)
    atlas=np.full((5*184,4*366,3),[23,33,48],np.uint8)
    for i,panel in enumerate(panels):
        r,c=divmod(i,4); atlas[r*184:r*184+178,c*366:c*366+360]=panel
    png(QC/f"pass{args.stage}-atlas.png",atlas)
    (QC/f"pass{args.stage}-metrics.json").write_text(json.dumps(rows,indent=2),encoding="utf-8")


if __name__=="__main__":
    main()
