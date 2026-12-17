# Contact sheet of stills. usage: python3 sheet.py "<glob of pngs>" <out.jpg> [columns]
import sys,glob
from PIL import Image, ImageDraw
files=sorted(glob.glob(sys.argv[1])); out=sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 3
ims=[Image.open(f).convert('RGB') for f in files]; w,h=ims[0].size; sc=640/w
ims=[i.resize((640,int(h*sc))) for i in ims]; h=ims[0].size[1]
rows=(len(ims)+cols-1)//cols; S=Image.new('RGB',(cols*640,rows*h),'white')
for k,(f,i) in enumerate(zip(files,ims)):
    S.paste(i,((k%cols)*640,(k//cols)*h)); d=ImageDraw.Draw(S); d.text(((k%cols)*640+6,(k//cols)*h+4),f.split('_')[-1][:-4],fill=(255,0,0))
S.save(out,quality=85)
