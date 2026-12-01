from PIL import Image, ImageDraw, ImageFont
import json,os
import pathlib; R=str(pathlib.Path(__file__).resolve().parent.parent); F=R+'/node_modules/@expo-google-fonts/geist/'
semi=F+'600SemiBold/Geist_600SemiBold.ttf'; reg=F+'400Regular/Geist_400Regular.ttf'
BG='#f8f8f7'; INK='#1b1b19'
os.makedirs(R+'/public/og',exist_ok=True)
def mark(d,x,y,size,cols):
    w=size/3.6;g=w*0.3
    for i,c in enumerate(cols):
        h=size*(0.42+i*0.29);x0=x+i*(w+g);d.rounded_rectangle([x0,y+size-h,x0+w,y+size],radius=w*0.3,fill=c)
def wrap(d,text,font,maxw):
    lines=['']
    for w in text.split():
        t=(lines[-1]+' '+w).strip()
        if d.textlength(t,font=font)>maxw and lines[-1]: lines.append(w)
        else: lines[-1]=t
    return lines
def card(path,title,sub,accent,cols):
    S=2;W,H=1200*S,630*S
    im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
    for x in range(0,W,30*S):
        for y in range(0,H,30*S): d.ellipse([x-1.5*S,y-1.5*S,x+1.5*S,y+1.5*S],fill='#e4e3df')
    d.rectangle([0,0,W,14*S],fill=accent)
    mark(d,80*S,80*S,64*S,cols)
    d.text((170*S,92*S),'Stepwise Lab',font=ImageFont.truetype(semi,36*S),fill=INK)
    f=ImageFont.truetype(semi,84*S); y=230*S
    for l in wrap(d,title,f,1040*S)[:2]: d.text((80*S,y),l,font=f,fill=INK); y+=100*S
    fs=ImageFont.truetype(reg,34*S); y+=20*S
    for l in wrap(d,sub,fs,1040*S)[:3]: d.text((82*S,y),l,font=fs,fill='#5b5a55'); y+=46*S
    im.resize((1200,630),Image.LANCZOS).save(path,optimize=True)
COLS=['#2f5bd0','#b45309','#0369a1']
card(R+'/public/og/default.png','Learn how things work, one step at a time','Free visual lessons in electronics, Arduino and Raspberry Pi, robotics, algorithms, networking and system design.','#2f5bd0',COLS)
idx=json.load(open(R+'/content/index.json'))
for ref in idx['modules']:
    m=json.load(open(R+'/content/'+ref['file']))
    n=sum(len(c['lessons']) for c in m['chapters'])
    card(R+f"/public/og/{m['id']}.png",m['title'],f"{m['tagline']}. {n} short lessons you step through, free.",m['theme']['accent'],[m['theme']['accent']]*3)
im=Image.new('RGB',(512,512),BG);d=ImageDraw.Draw(im);mark(d,128,128,256,COLS);im.save(R+'/public/og/logo.png')
print(os.listdir(R+'/public/og'))
