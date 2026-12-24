# Labelled sheet of the pictures of tools/town_pictures.py: python3 tools/town_sheet.py SHEET.jpg 1 24 DIR
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
o,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); d=sys.argv[4]
F=[f for f in sorted(glob.glob(f'{d}/*.jpg')) if a<=int(os.path.basename(f).split('_')[0])<=b]
W,H=450,262; C=4; R=(len(F)+C-1)//C; im=Image.new('RGB',(W*C,H*R),'#000'); dr=ImageDraw.Draw(im)
try: ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
except Exception: ft=ImageFont.load_default()
for i,f in enumerate(F):
    t=Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS); x,y=(i%C)*W,(i//C)*H; im.paste(t,(x,y)); s=os.path.basename(f)[:-4].replace('_',' '); dr.rectangle((x,y,x+9*len(s)+8,y+19),fill='#000'); dr.text((x+4,y+1),s,fill='#fff',font=ft)
im.save(o,quality=86); print(len(F))
