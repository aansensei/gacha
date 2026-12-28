"""Render the ten original UR themes and their matching eyes motifs.

Usage: python tools/make_ur_themes.py [card-id ...]
Only writes audio/star-<id>.mp3 and audio/eyes-<id>.mp3.
No samples, downloads, or borrowed compositions. All pitches are MIDI notes.
"""
from pathlib import Path
import argparse
import json
import tempfile

import numpy as np
from scipy import signal
import make_sounds as M

FS = M.FS
# (time, MIDI pitch, held seconds, velocity). Strong beats follow the camera.
# The opening phrase of each score is also the score for its eyes cue.
SCORES = {
    "fish-ascended": dict(length=4.4, key="D major", bpm="114 (2 beats per shot)", lead="horn", motif=[(0,62,.24,.73),(.26,66,.24,.85),(.52,69,.43,.91),(1.05,71,.48,.85),(1.57,74,.43,.95),(2.10,76,.24,.87),(2.36,78,.25,.94),(2.62,81,.49,1),(3.19,81,.24,.88),(3.49,86,.58,1)],
        chords=[(0,[38,50,57,66],1.05),(1.05,[43,55,62,71],1.05),(2.10,[45,57,64,73],1.05),(3.15,[45,57,64,73],.34),(3.49,[38,50,57,66,74],.61)], harmony="D - G - A - D; rising fanfare, low strings and timpani"),
    "ground-truth": dict(length=4.4,key="E Phrygian",bpm="57 (one beat per shot)",lead="organ",motif=[(0,64,.78,.83),(1.05,65,.44,.7),(1.57,60,.43,.79),(2.10,67,.67,.9),(2.84,62,.27,.67),(3.19,71,.27,.76),(3.49,76,.59,1)],
        chords=[(0,[40,47,52,55],1.05),(1.05,[41,48,53,57],1.05),(2.10,[36,48,55,59],1.05),(3.15,[47,54,59],.34),(3.49,[40,47,52,55,64],.61)], harmony="Em - F - Cmaj7 - Bm - Em; pipe organ and distant choral stone hall"),
    "cold-start": dict(length=4.4,key="F# minor to A major",bpm="86 (elastic 3/8 feel)",lead="felt-piano",motif=[(.06,78,.38,.63),(.72,73,.24,.49),(1.05,76,.40,.62),(1.57,69,.38,.75),(2.10,71,.40,.78),(2.62,73,.24,.80),(2.88,76,.24,.83),(3.19,76,.25,.78),(3.49,81,.57,1)],
        chords=[(0,[42,54,61],1.05),(1.05,[50,57,66],1.05),(2.10,[47,54,62,69],1.05),(3.15,[52,59,64,68],.34),(3.49,[45,52,61,69],.61)], harmony="F#m(open fifth) - D - Bm7 - E - A; felt piano gains warm strings"),
    "gradient-descent": dict(length=4.4,key="G minor",bpm="76 (dotted-quarter pulse, triplet steps)",lead="cello",motif=[(0,67,.48,.84),(.525,65,.48,.76),(1.05,63,.48,.80),(1.575,62,.48,.76),(2.10,60,.48,.75),(2.625,58,.48,.72),(3.19,57,.26,.78),(3.49,55,.60,1)],
        chords=[(0,[43,50,58],1.05),(1.05,[39,46,55],1.05),(2.10,[36,43,51],1.05),(3.15,[38,50,54,57],.34),(3.49,[31,43,50,58],.61)], harmony="Gm - Eb - Cm - D - Gm; bowed cello descends with submerged harp"),
    "hallucination": dict(length=3.1,key="Ab major with an alien D natural",bpm="145 (rubato 3/8)",lead="vibraphone",motif=[(.02,72,.21,.84),(.24,75,.21,.76),(.46,74,.26,.80),(.78,68,.35,.71),(1.20,72,.15,.75),(1.35,75,.22,.91),(1.66,74,.22,.82),(1.97,68,.11,.78),(2.08,73,.15,.88),(2.23,75,.13,.81),(2.38,80,.39,.91)],
        chords=[(0,[44,56,60,67],1.2),(1.20,[46,58,62,65],.88),(2.08,[49,56,65,68],.30),(2.38,[44,56,60,68],.42)], harmony="Abmaj7 - Bb/D - Db - Ab; wrong D becomes Db at truth rings"),
    "early-stopping": dict(length=3.0,key="B minor",bpm="429 to 183 tick BPM; waltz pulse slows",lead="harpsichord",motif=[(.00,71,.12,.86),(.14,74,.14,.79),(.30,78,.15,.85),(.47,76,.17,.73),(.66,73,.19,.78),(.87,69,.21,.75),(1.09,71,.23,.86),(1.34,74,.24,.74),(1.60,78,.27,.88),(1.89,77,.28,.74),(2.20,73,.29,.79),(2.53,70,.10,.69)],
        chords=[(0,[47,54,59,62],.47),(.47,[45,52,57,61],.62),(1.09,[47,54,59,62],.80),(1.89,[42,54,58,61,64],.76)], harmony="Bm - A - Bm - F#7; unresolved dominant stopped at 2.65"),
    "job-application": dict(length=6.0,key="C major",bpm="171 (three swing beats per shot)",lead="clarinet",motif=[(0,67,.18,.84),(.24,64,.15,.68),(.35,69,.32,.87),(.70,72,.27,.92),(1.05,71,.19,.80),(1.29,67,.16,.72),(1.40,65,.30,.79),(1.75,64,.27,.76),(2.10,67,.18,.85),(2.34,64,.15,.72),(2.45,69,.32,.87),(2.80,74,.30,.93),(3.21,76,.19,.80),(3.45,79,.20,.88),(3.68,81,.20,.91),(3.91,84,.70,.93),(5.21,67,.20,.48),(5.47,63,.20,.40)],
        chords=[(0,[48,55,60,64],1.05),(1.05,[53,57,60,64],1.05),(2.10,[50,57,60,65],1.05),(3.15,[55,59,62,65],1.56),(4.71,[42,48,51,57],.25),(5.21,[48,55,60,63],.48)], harmony="C - Fmaj7 - Dm7 - G7 - F#dim stamp - Cm; office swing collapses"),
    "sea-monster": dict(length=6.1,key="C# minor",bpm="228 (double-time heartbeat, accelerating)",lead="electric-bass",motif=[(0,49,.17,.91),(.25,49,.14,.68),(.53,56,.40,.94),(1.05,52,.18,.85),(1.31,49,.14,.79),(1.57,47,.38,.88),(2.10,49,.15,.96),(2.36,49,.12,.83),(2.52,56,.19,.91),(2.75,59,.28,.98),(3.37,61,.22,.85),(3.69,59,.16,.91),(3.91,56,.12,.74),(4.15,55,.25,.95),(4.57,37,.35,1),(4.96,49,.13,.90),(5.12,47,.13,.87),(5.29,49,.48,.95)],
        chords=[(0,[37,49,56],1.05),(1.05,[40,52,59],1.05),(2.10,[35,47,54],1.05),(3.15,[44,56,59,63],1.42),(4.57,[37,49,56,64],1.11)], harmony="C#m - E - B - G#m7 - C#m; distorted bass, racing heartbeat and half-time drop"),
    "synthetic-data": dict(length=5.9,key="Bb major",bpm="143 (toy march with elastic shot accents)",lead="toy-xylophone",motif=[(0,70,.29,.88),(.42,77,.12,.70),(.63,74,.16,.85),(.84,72,.15,.76),(1.05,75,.28,.83),(1.47,67,.16,.78),(1.68,72,.32,.79),(2.10,70,.29,.87),(2.52,77,.12,.70),(2.73,74,.16,.90),(2.94,79,.19,.85),(3.27,65,.25,.75),(3.61,69,.25,.82),(3.97,72,.26,.90),(4.41,82,.20,.94),(4.64,77,.17,.84),(5.03,74,.15,.70),(5.22,77,.16,.77),(5.42,82,.17,.85)],
        chords=[(0,[46,53,58,62],1.05),(1.05,[43,50,55,58],1.05),(2.10,[51,58,62,67],1.05),(3.15,[41,53,57,60],1.26),(4.41,[46,53,58,62],.61),(5.03,[46,58,62,65],.62)], harmony="Bb - Gm - Ebmaj7 - F - Bb; toy march, three pulls, real-fish leap and scanner arpeggio"),
    "dummy-variable": dict(length=6.1,key="Eb major",bpm="111 (door pulse .54 s)",lead="music-box",motif=[(0,75,.24,.83),(.27,82,.24,.70),(.54,75,.38,.79),(1.05,82,.22,.87),(1.32,75,.21,.75),(1.59,82,.40,.82),(2.10,75,.25,.83),(2.37,82,.25,.91),(2.64,75,.41,.78),(3.15,82,.46,.76),(3.71,75,.46,.91),(4.25,82,.46,.95),(4.79,75,.44,.95),(5.33,82,.41,.77)],
        chords=[(0,[39,51,55,58],1.05),(1.05,[48,55,60,63],1.05),(2.10,[44,51,55,60],1.05),(3.15,[41,53,56,60],.56),(3.71,[46,53,57,62],.54),(4.25,[43,55,58,62],.54),(4.79,[39,51,55,58],.90)], harmony="Eb - Cm - Abmaj7 - Fm - Bbmaj7 - Gm - Eb; only Eb5 and Bb5 in the melody"),
}

# Modal models for struck instruments. Ratios, relative strength and ring time
# are independent for each resonance, with a shorter, brighter hard strike.
MODES = {
    "felt-piano": [(1,1,.74),(2.001,.44,.46),(3.009,.22,.28),(4.023,.13,.19),(5.04,.065,.13),(7.09,.03,.07)],
    "vibraphone": [(1,1,.78),(4,.25,.19),(9.02,.045,.08),(13.4,.018,.05)],
    "harpsichord": [(1,1,.36),(2,.55,.16),(3,.42,.15),(4,.24,.11),(5,.17,.08),(6,.10,.055),(8,.07,.035)],
    "toy-xylophone": [(1,1,.19),(3.97,.28,.060),(9.1,.12,.026),(14.2,.04,.016)],
    "music-box": [(1,1,.85),(2.006,.12,.29),(3.01,.33,.25),(5.41,.15,.12),(8.17,.07,.07)],
    "harp": [(1,1,.54),(2,.40,.28),(3,.26,.19),(4,.12,.12),(5,.08,.07)],
    "pizz": [(1,1,.22),(2,.48,.11),(3,.31,.09),(4,.20,.06),(5,.14,.04)],
}


def instrument(kind, pitch, hold, velocity, rng):
    """Velocity-sensitive resonances, moving formants and breath/bow noise."""
    f=M.freq(pitch)
    if kind in MODES:
        tail = .30 if kind in ("felt-piano","music-box","vibraphone","harp") else .12
        t=M.time(hold+tail); y=np.zeros_like(t)
        for ratio, amp, decay in MODES[kind]:
            if f*ratio>18500: continue
            p=2*np.pi*f*ratio*t+rng.uniform(-.10,.10)
            e=np.exp(-t/(decay*(.78+.35*velocity)))*np.exp(-np.maximum(t-hold,0)/(tail*.48))
            y+=amp*velocity**(1+.20*ratio)*np.sin(p)*e
            if kind=="felt-piano":
                y+=.24*amp*np.sin(p+2*np.pi*f*ratio*.0017*t+.17)*e*velocity
        if kind=="vibraphone": y*=.89+.11*np.cos(2*np.pi*4.3*t)
        y+=M.noise(len(t)/FS,rng,650,5200)*.018*velocity*M.shape(t,.0015,.018)
        return M.fade(y,.003,.033)
    attack,release={"horn":(.028,.095),"organ":(.045,.17),"cello":(.052,.13),"clarinet":(.019,.072),"electric-bass":(.005,.10)}[kind]
    t=M.time(hold+release); phase0=rng.uniform(0,6.28)
    drift=.0012*np.sin(2*np.pi*.8*t+phase0)
    vib=(1-np.exp(-np.maximum(t-.10,0)/.22))*np.sin(2*np.pi*5.2*t+phase0)
    depth={"horn":.0021,"organ":.0004,"cello":.0045,"clarinet":.0016,"electric-bass":.002}[kind]
    p=M.phase(f*(1+drift+depth*vib),t)
    swell=.75+.25*np.sin(np.pi*np.clip(t/(hold+.001),0,1))
    y=np.zeros_like(t)
    for h in range(1,min(24,int(16000/f))+1):
        hz=h*f
        if kind=="horn": a=(.65+1.35*np.exp(-.5*((hz-850)/450)**2))/h**(1.1-.38*velocity)
        elif kind=="organ": a=({1:1,2:.58,3:.33,4:.19,5:.11,6:.10,8:.065}).get(h,0)
        elif kind=="cello": a=(.54+1.15*np.exp(-.5*((hz-550)/300)**2)+.46*np.exp(-.5*((hz-1450)/580)**2))/h**1.15
        elif kind=="clarinet": a=(1 if h%2 else .11+.14*velocity)*(.50+.95*np.exp(-.5*((hz-1050)/650)**2))/h**.76
        else: a=(1 if h%2 else .61)/h**.85*np.exp(-hz/7000)
        y+=a*np.sin(h*p+(.09*h if kind=="electric-bass" else rng.uniform(-.23,.23)))
    if kind=="electric-bass": y=np.tanh(1.5*y)*(.67+.33*np.exp(-t/.13))
    else: y*=swell
    air=M.noise(len(t)/FS,rng,350 if kind=="cello" else 900,4800)
    y+=air*(.028 if kind=="cello" else .014)*(1+.8*np.exp(-t/.04))
    e=M.env_curve(t,attack,release)
    return M.fade(y*e*velocity,.004,.018)


def scene(card, eyes=False):
    s=SCORES[card]; d=1.75 if eyes else s["length"]; t=M.time(d)
    rng=np.random.default_rng(62200+list(SCORES).index(card)); melody=np.zeros((len(t),2)); backing=np.zeros_like(melody); dry=np.zeros_like(melody)
    def put(layer,kind,n,at,hold,v,pan=0,gain=1):
        if at>=d-.05: return
        x=instrument(kind,n,min(hold,d-at-.035),v,rng)
        M.add(layer,x,at,gain,pan)
    for i,(at,n,h,v) in enumerate(s["motif"]):
        # Articulate a distinct phrase; use identical starts for the eyes version.
        put(melody,s["lead"],n,at,h,v,(-.07,.06,0)[i%3],.80)
    # The chord beds and rhythmic figures are separate from the lead.
    for i,(at,notes,dur) in enumerate(s["chords"]):
        if at>=d-.11: break
        dur=min(dur,d-at-.07)
        if card=="fish-ascended":
            M.add(backing,M.living(notes,dur+.12,rng,"strings",.09,.20),at,.24+.055*i)
            put(backing,"horn",notes[0]+12,at,dur*.77,.75,-.35,.23)
            if i>0: M.add(dry,M.drum(.34,rng),at,.11+.035*i)
        elif card=="ground-truth":
            M.add(backing,M.living(notes,dur+.12,rng,"choir",.18,.25),at,.28+.03*i)
            put(backing,"organ",notes[0],at,dur*.76,.61,-.14,.22)
        elif card=="cold-start":
            if i>0: M.add(backing,M.living(notes,dur+.17,rng,"strings",.25,.30),at,.10+.075*i)
            for j,n in enumerate(notes): put(backing,"felt-piano",n,at+j*.10,.34,.48+.06*i,-.38+j*.15,.24)
        elif card=="gradient-descent":
            M.add(backing,M.living(notes,dur+.14,rng,"choir",.17,.25),at,.19+.035*i)
            for j,n in enumerate(notes): put(backing,"harp",n+12,at+j*.13,.48,.54,-.45+j*.35,.22)
        elif card=="hallucination":
            for j,n in enumerate(notes): put(backing,"pizz",n,at+j*.045,min(.34,dur),.63,-.30+j*.15,.21)
            M.add(backing,M.living(notes,dur+.10,rng,"strings",.07,.14),at,.14+.035*i)
        elif card=="early-stopping":
            for n in notes: put(backing,"harpsichord",n,at,min(.16,dur),.68,-.27,.20)
        elif card=="job-application":
            for j in range(3):
                a=at+j*.35
                if a<at+dur-.10:
                    put(backing,"pizz",notes[0] if j==0 else notes[1],a,.16,.75,-.27,.43)
                    for n in notes[1:]: put(backing,"felt-piano",n,a+.11,.15,.53,.42,.17)
            if i==4: M.add(dry,M.wood(.21,rng,125)+M.impact_body(.21,rng,.8),4.71,.53)
        elif card=="sea-monster":
            M.add(backing,M.living(notes,dur+.10,rng,"brass",.05,.15),at,.13+.04*i)
            put(backing,"electric-bass",notes[0],at,dur*.86,.72,-.22,.34)
        elif card=="synthetic-data":
            for j in range(3):
                a=at+j*.42
                if a<at+dur-.06:
                    put(backing,"toy-xylophone",notes[j%len(notes)],a,.14,.62,-.45,.20)
                    put(backing,"pizz",notes[-1],a+.10,.14,.47,.38,.20)
        elif card=="dummy-variable":
            M.add(backing,M.living(notes,dur+.15,rng,"strings",.15,.24),at,.13+.034*i)
            for j,n in enumerate(notes[:3]): put(backing,"harp",n+12,at+j*.09,.30,.49,-.42+j*.34,.17)
    if card=="hallucination":
        for at in (1.35,1.66,1.97): M.add(dry,M.wood(.10,rng,195),at,.10)
    if card=="early-stopping":
        ticks=[.14,.30,.47,.66,.87,1.09,1.34,1.60,1.89,2.20,2.53]
        for i,at in enumerate(ticks):
            M.add(dry,M.wood(.09,rng,205),at,.12,(-1)**i*.21)
            if i%3!=2:
                notes=s["chords"][min(i//3,3)][1][1:]
                for n in notes: put(backing,"pizz",n,at,.12,.54,.2,.13)
    if card=="sea-monster":
        for i,at in enumerate([0,.23,1.05,1.29,2.10,2.34,2.86,3.37,3.61,3.91,4.15,4.39,4.57,5.29]):
            if at<d: M.add(dry,M.drum(.30,rng,1.05),at,(.16+.009*i)* (2.0 if at==4.57 else 1))
        if not eyes: M.add(dry,M.impact_body(.65,rng,1.2),4.57,.44)
    # An original short room: near instruments stay distinct, far harmony blooms.
    rooms = {"fish-ascended":(.11,.12,.05),"ground-truth":(.06,.16,.23),
             "cold-start":(.16,.08,.05),"gradient-descent":(.05,.13,.20),
             "hallucination":(.15,.09,.05),"early-stopping":(.15,.04,.02),
             "job-application":(.12,.03,0),"sea-monster":(.07,.05,.03),
             "synthetic-data":(.12,.035,0),"dummy-variable":(.09,.17,.12)}
    near,mid,far=rooms[card]
    y=M.cinema_space(melody,near,mid,far)+M.cinema_space(backing,.06,.21,.08)+dry
    if not eyes and card in ("fish-ascended","ground-truth","cold-start","gradient-descent"):
        # The empty-place tour now gathers light at 3.19; she enters at 3.49.
        # Gradient Descent peaks in force and harmonic fullness, never by rising.
        start=.55 if card=="cold-start" else .74
        y*=np.interp(t,[0,1.05,2.10,3.15,3.19,3.49,4.05,d],
                     [start,.84,.94,.90,1.05,1.30,1.12,1])[:,None]
    if not eyes and card=="job-application":
        # The stamp interrupts even the room tail before the small minor-key coda.
        gate=np.interp(t,[0,4.68,4.71,5.10,5.20,d],[1,1,.04,.04,1,1]); y=(y-dry)*gate[:,None]+dry
    if not eyes and card=="early-stopping":
        y*=np.interp(t,[0,2.61,2.65,d],[1,1,0,0])[:,None]
    # The reveal cue has its own entrance: leave the final 300 ms very quiet.
    y*=np.interp(t,[0,d-.48,d-.30,d],[1,1,.12,0])[:,None]
    y=M.fade(y,.004,.025)
    y=signal.sosfilt(signal.butter(2,28,"highpass",fs=FS,output="sos"),y,axis=0)
    return M.fade(y,.004,.025)


def render(card, eyes):
    name=("eyes-" if eyes else "star-")+card
    path=M.OUT/(name+".mp3")
    y=M.master(scene(card,eyes),-19,cap=-2.4)
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/"master.wav"; M.wav24(wav,y)
        M.run(["-i",wav,"-ac",2,"-ar",44100,"-c:a","libmp3lame","-b:a","128k",path])
    x=M.decode(path); tail=x[-13230:]
    row=dict(name=name,seconds=round(len(x)/44100,4),bytes=path.stat().st_size,
             lufs=round(M.lufs(x,44100),2),true_peak=round(M.peak(x),2),
             tail_rms=round(20*np.log10(max(1e-10,np.sqrt(np.mean(tail**2)))),2))
    print(json.dumps(row),flush=True)
    assert abs(row["seconds"]-(1.75 if eyes else SCORES[card]["length"]))<.002, row
    assert row["bytes"]<150000 and row["true_peak"]<-1.5 and abs(row["lufs"]+19)<1, row
    return row


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cards",nargs="*",choices=None)
    args=parser.parse_args()
    for card in args.cards or SCORES:
        if card not in SCORES: parser.error("Unknown card: "+card)
        for eyes in (False,True): render(card,eyes)
