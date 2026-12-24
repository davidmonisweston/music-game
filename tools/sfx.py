# Renders the game's sound effects from the free GeneralUser GS instruments:
#   python tools/sfx.py public/sfx path/to/GeneralUser-GS.sf2
import tinysoundfont, numpy as np, subprocess, sys, os
SR=44100; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(4)
def render(events, secs, progs, wet=.22, name='', bends=()):
    s=tinysoundfont.Synth(samplerate=SR); f=s.sfload(sys.argv[2])
    for ch,(bank,p) in progs.items(): s.program_select(ch,f,bank,p,bank==128)
    q=[]
    for t,ch,k,v,d in events: q+= [(t,1,ch,k,v),(t+d,0,ch,k,0)]
    for t,ch,val in bends: q.append((t,2,ch,val,0))
    q.sort(key=lambda e:(e[0],e[1])); out=[]; pos=0
    def upto(t):
        nonlocal pos
        n=int(t*SR)-pos
        if n>0: out.append(np.frombuffer(s.generate(n),dtype=np.float32).copy()); pos+=n
    for t,on,ch,k,v in q:
        upto(t)
        if on==1: s.noteon(ch,k,v)
        elif on==0: s.noteoff(ch,k)
        else: s.pitchbend(ch,k)
    upto(secs); x=np.concatenate(out).reshape(-1,2)
    n=int(1.5*SR); ir=rng.normal(size=(n,2))*np.exp(-np.arange(n)/SR*4.2)[:,None]
    ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
    L=len(x)+n; w=np.fft.irfft(np.fft.rfft(x,L,axis=0)*np.fft.rfft(ir,L,axis=0),L,axis=0)[:len(x)]
    y=x+wet*w; y/=np.abs(y).max()/.89; fo=int(.25*SR); y[-fo:]*=np.linspace(1,0,fo)[:,None]
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','160k',f'{OUT}/{name}.mp3'],input=y.astype(np.float32).tobytes(),check=True)
    print(name,round(len(y)/SR,1))
D=(128,0); chord=lambda t,ch,ks,v,d:[(t,ch,k,v,d) for k in ks]
# right: a bright band "ta-da" with glockenspiel on top
render(chord(0,0,[60,64,67],88,.13)+chord(.17,0,[60,65,69,72],100,.13)+chord(.34,0,[64,67,72,76],114,.95)
  +chord(.34,1,[48,55,60],96,.95)+[(i*.055,2,k,86,.6) for i,k in enumerate([72,76,79,84,88,91,96])]+chord(.34,4,[60,67,72,76],80,1.1)
  +[(0,9,36,90,.1),(.17,9,38,90,.1),(.34,9,49,92,1.4),(.34,9,36,110,.2)],2.4,{0:(0,56),1:(0,57),2:(0,9),4:(0,48),9:D},name='right')
# wrong: muted trumpet and tuba, sagging at the end
ev=[(0,0,65,96,.3),(.36,0,64,96,.3),(.72,0,63,96,.3),(1.08,0,62,104,1.25)]+[(0,1,41,88,.28),(.36,1,40,88,.28),(.72,1,39,88,.28),(1.08,1,38,96,1.2)]+[(1.08,9,49,34,.8)]
b=[(1.08+i*.03,0,int(8192+900*np.sin(i*.95)-max(0,i-14)*190)) for i in range(38)]
render(ev,2.9,{0:(0,59),1:(0,58),9:D},name='wrong',bends=b)
# locked in: a single vibraphone chime
render([(0,0,79,84,.5),(.09,0,86,92,1.1),(.09,1,74,50,1)],1.5,{0:(0,11),1:(0,8)},wet=.3,name='lock')
render([(0,9,76,100,.1)],.4,{9:D},wet=.12,name='tick')
# new round: swung big-band sting
s=.2
ev=chord(0,0,[62,65,69,72],104,.12)+chord(3*s,0,[62,65,69,72],100,.12)+chord(5*s,0,[64,67,71,74],108,.12)+chord(8*s,0,[60,64,67,69,74],118,1.3)
ev+=chord(0,1,[50,57,60],96,.12)+chord(3*s,1,[50,57,60],96,.12)+chord(5*s,1,[43,53,59],100,.12)+chord(8*s,1,[48,55,64],112,1.3)
ev+=[(i*s*1.5,3,k,100,.26) for i,k in enumerate([38,41,45,43,47])]+[(8*s,3,36,110,1.2)]
ev+=[(t*s,9,51,78,.2) for t in [0,1.5,2.5,3,4.5,5.5,6]]+[(6.5*s,9,38,92,.1),(7*s,9,38,104,.1),(7.5*s,9,45,108,.1),(8*s,9,49,112,1.8),(8*s,9,36,116,.2),(0,9,36,90,.1),(3*s,9,36,90,.1)]
ev+=[(8*s+.06*i,2,k,74,.8) for i,k in enumerate([76,79,81,86,88])]
render(ev,3.9,{0:(0,56),1:(0,57),2:(0,11),3:(0,32),9:D},name='round')
# drum roll into a crash
n=78; ev=[(i*.045,9,38,int(24+82*(i/n)**1.6)+(i%2)*6,.04) for i in range(n)]+[(i*.06,5,43,int(30+70*(i/58)**1.8),.06) for i in range(58)]
e=n*.045; ev+=[(e,9,49,122,2),(e,9,57,110,2),(e,9,36,124,.3),(e,5,36,122,1.4)]+chord(e,0,[60,64,67,72,76],122,1.5)+chord(e,1,[48,55,60],116,1.5)+chord(e,4,[48,60,67,72,76,84],100,1.7)
render(ev,e+2.4,{0:(0,56),1:(0,57),4:(0,48),5:(0,47),9:D},name='drumroll')
# each award: harp glissando to a bell
render([(i*.035,0,k,60+i*2,.8) for i,k in enumerate([60,62,64,67,69,72,74,76,79,81,84,86,88])]+[(.46,1,91,86,1.3),(.46,1,84,70,1.3)],2.2,{0:(0,46),1:(0,9)},wet=.32,name='award')
