from PIL import Image, ImageDraw, ImageFont
import os
import pathlib; R=str(pathlib.Path(__file__).resolve().parent.parent)
F=R+'/node_modules/@expo-google-fonts/geist/'
med=F+'500Medium/Geist_500Medium.ttf'; reg=F+'400Regular/Geist_400Regular.ttf'; semi=F+'600SemiBold/Geist_600SemiBold.ttf'
COLS=['#2f5bd0','#b45309','#0369a1']
BG='#f8f8f7'; INK='#1b1b19'
def mark(d, x, y, size, cols=COLS):
    w=size/3.6; gap=w*0.3
    for i,c in enumerate(cols):
        h=size*(0.42+i*0.29)
        x0=x+i*(w+gap); d.rounded_rectangle([x0,y+size-h,x0+w,y+size],radius=w*0.3,fill=c)
    return 3*w+2*gap
def sq(size, bg, scale, cols=COLS, path=None):
    S=size*4
    im=Image.new('RGBA',(S,S),bg); d=ImageDraw.Draw(im)
    m=S*scale; wid=m/3.6*3+m/3.6*0.3*2
    mark(d,(S-wid)/2,(S-m)/2+S*0.01,m,cols)
    im=im.resize((size,size),Image.LANCZOS); im.save(path); return im
sq(1024,BG,0.56,path=R+'/assets/icon.png')
sq(1024,(0,0,0,0),0.40,path=R+'/assets/android-icon-foreground.png')
Image.new('RGBA',(1024,1024),BG).save(R+'/assets/android-icon-background.png')
sq(1024,(0,0,0,0),0.40,cols=['#000000']*3,path=R+'/assets/android-icon-monochrome.png')
sq(1024,(0,0,0,0),0.5,path=R+'/assets/splash-icon.png')
sq(196,BG,0.62,path=R+'/assets/favicon.png')
# feature graphic 1024x500
S=2; W,H=1024*S,500*S
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
# faint step grid, like the lesson paper
for x in range(0,W,28*S):
    for y in range(0,H,28*S): d.ellipse([x-1.5*S,y-1.5*S,x+1.5*S,y+1.5*S],fill='#e4e3df')
mw=mark(d,80*S,150*S,120*S)
d.text((80*S,300*S),'Stepwise Lab',font=ImageFont.truetype(semi,76*S),fill=INK)
d.text((82*S,395*S),'See how things work, one step at a time.',font=ImageFont.truetype(reg,30*S),fill='#5b5a55')
# right: a mini step-through of a circuit made of rising bars like a bar chart of steps
tags=['Circuits','Arduino & Pi','Algorithms','Networks','System design']
cols=['#b45309','#be123c','#2f5bd0','#0369a1','#0f766e']
fnt=ImageFont.truetype(med,22*S)
y=96*S
for t,c in zip(tags,cols):
    tw=d.textlength(t,font=fnt)
    x1=W-80*S; x0=x1-tw-44*S
    d.rounded_rectangle([x0,y,x1,y+50*S],radius=25*S,fill='#ffffff',outline='#e2e1dc',width=2*S)
    d.ellipse([x0+16*S,y+20*S,x0+26*S,y+30*S],fill=c)
    d.text((x0+34*S,y+11*S),t,font=fnt,fill=INK)
    y+=64*S
im.resize((1024,500),Image.LANCZOS).save(R+'/store/feature-graphic.png') if os.path.isdir(R+'/store') else None
