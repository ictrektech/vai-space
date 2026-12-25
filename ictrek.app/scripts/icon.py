"""Render the folded V mark at package resolution."""
from PIL import Image, ImageDraw
from pathlib import Path
im=Image.new('RGBA',(1024,1024))
draw=ImageDraw.Draw(im)
for y in range(1024):
    draw.line((0,y,1024,y),fill=(48+y//27,104-y//28,236,255))
mask=Image.new('L',im.size)
ImageDraw.Draw(mask).rounded_rectangle((0,0,1023,1023),radius=263,fill=255)
im.putalpha(mask)
draw.polygon([(139,263),(360,263),(625,779),(406,779)],fill='#89e4ff')
draw.polygon([(406,779),(640,263),(870,263),(625,779)],fill='white')
draw.polygon([(434,254),(512,170),(590,254),(512,338)],fill='white')
im.resize((256,256),Image.Resampling.LANCZOS).save(Path(__file__).resolve().parents[1]/'src/icon.png')
