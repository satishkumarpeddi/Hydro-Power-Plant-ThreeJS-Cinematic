#!/usr/bin/env python3
"""Silence-gap + dynamic-programming alignment of voice file to script sentences.
usage: python3 scripts/align_voice.py assets/audio/hydroaudio.wav voiceover_script_te.txt assets/audio/voice_alignment.json"""
import sys,wave,json,math,re
import numpy as np
wav,script,out=sys.argv[1:4]
w=wave.open(wav);sr=w.getframerate();ch=w.getnchannels()
x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float64)
if ch>1:x=x.reshape(-1,ch).mean(1)
L=len(x)/sr
fr=int(sr*0.01);n=len(x)//fr
rms=np.sqrt((x[:n*fr].reshape(n,fr)**2).mean(1))
thr=max(0.02*rms.max(),50);sil=rms<thr
runs=[];i=0
while i<n:
    if sil[i]:
        j=i
        while j<n and sil[j]:j+=1
        runs.append((i*.01,j*.01));i=j
    else:i+=1
pauses=[[round(a,2),round(b,2)] for a,b in runs if b-a>=0.2]
sp0=runs[0][1] if runs and runs[0][0]==0 else 0.0
sp1=runs[-1][0] if runs and runs[-1][1]>=L-0.02 else L
# sentences
txt=[l.strip() for l in open(script,encoding='utf8') if l.strip()]
sents=[]
for l in txt:
    for p in re.split(r'(?<=[!?.])\s+(?=[^\s.])',l):
        p=p.strip()
        if p:sents.append(p)
# merge pieces that are only ellipsis-split (sentences = lines split at ! ? . followed by space)
N=len(sents)
def wt(s):return sum(3 if c.isdigit() else 1 for c in s if c.isalnum() or '\u0c00'<=c<='\u0c7f')
W=[wt(s) for s in sents]
cand=[(a,b) for a,b in runs if b-a>=0.25 and a>sp0+0.3 and b<sp1-0.3]
M=len(cand)
sps=(sp1-sp0-0.3*N)/sum(W)  # seconds per weight, refined below
INF=1e18
def cost(k,i,j):  # sentences i..j-1 between break k-1 (end) and break (start) ; computed outside
    pass
# DP over breaks: dp[s][m]= best cost with sentence s ending at candidate m (break m between s and s+1)
tw=np.cumsum([0]+W)
def seg(t0,t1,i,j):
    pred=(tw[j]-tw[i])*sps
    act=max(t1-t0,0.05)
    return (math.log(act/max(pred,0.05)))**2
dp=[[INF]*M for _ in range(N)];bk=[[-1]*M for _ in range(N)]
for m,(a,b) in enumerate(cand):
    dp[0][m]=seg(sp0,a,0,1)-0.3*min(b-a,1.5)
for s in range(1,N-1):
    for m,(a,b) in enumerate(cand):
        best=INF;bi=-1
        for p in range(m):
            if dp[s-1][p]>=INF:continue
            c=dp[s-1][p]+seg(cand[p][1],a,s,s+1)-0.3*min(b-a,1.5)
            if c<best:best=c;bi=p
        dp[s][m]=best;bk[s][m]=bi
best=INF;bm=-1
for m,(a,b) in enumerate(cand):
    if dp[N-2][m]>=INF:continue
    c=dp[N-2][m]+seg(b,sp1,N-1,N)
    if c<best:best=c;bm=m
chosen=[bm]
for s in range(N-2,0,-1):
    chosen.append(bk[s][chosen[-1]])
chosen=chosen[::-1]
ts=[];t=sp0
for s in range(N):
    if s<N-1:e=cand[chosen[s]][0];nxt=cand[chosen[s]][1]
    else:e=sp1;nxt=sp1
    ts.append({"i":s,"t0":round(t,2),"t1":round(e,2),"text":sents[s]});t=nxt
for d in ts:
    pred=W[d['i']]*sps;r=(d['t1']-d['t0'])/max(pred,.05)
    print(d['i']+1,d['t0'],d['t1'],round(d['t1']-d['t0'],2),'ratio',round(r,2),sents[d['i']][:28])
json.dump({"length":round(L,2),"speech_start":round(sp0,2),"speech_end":round(sp1,2),"sentences":ts,"pauses":pauses},open(out,'w'),ensure_ascii=False,indent=1)
print('N',N,'cands',M,'L',L)
