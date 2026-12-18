from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
A=Path(__file__).parent/'assets'
A.mkdir(exist_ok=True)
def draw_owl(glass=False):
    im=Image.new('RGBA',(512,512));d=ImageDraw.Draw(im)
    purple=glass
    # Shadow, body and feathered silhouette.
    d.ellipse((112,448,400,490),fill=(50,30,58,50))
    outer='#74458f' if purple else '#755548'
    body='#a16fc5' if purple else '#b88960'
    wing='#653982' if purple else '#90634d'
    face='#dfbeec' if purple else '#f5e2c7'
    highlight='#bb92e0' if purple else '#d5ac81'
    d.ellipse((132,177,380,451),fill=outer)
    d.ellipse((143,180,369,441),fill=body)
    d.ellipse((183,245,329,425),fill=highlight)
    for i in range(5):
        for j in range(4):
            x=198+j*27+(i%2)*8;y=278+i*26
            d.arc((x,y,x+23,y+22),0,180,fill='#8855a6' if purple else '#96654a',width=3)
    d.ellipse((119,207,202,395),fill=wing);d.ellipse((310,207,393,395),fill=wing)
    for x in [170,344]:
        for y in [266,307,346]:
            d.arc((x-20,y-12,x+20,y+14),20,155,fill=highlight,width=3)
    d.ellipse((103,66,409,285),fill=outer)
    d.polygon([(114,139),(113,70),(184,113)],fill=outer);d.polygon([(398,139),(399,70),(328,113)],fill=outer)
    d.ellipse((123,78,389,275),fill=body)
    d.polygon([(256,250),(150,195),(153,125),(208,109),(256,145),(304,109),(359,125),(362,195)],fill=face)
    d.ellipse((143,118,256,228),fill=face);d.ellipse((256,118,369,228),fill=face)
    for cx in (205,307):
        d.ellipse((cx-44,138,cx+44,226),fill='#5c3d65' if purple else '#b27a4d')
        d.ellipse((cx-37,143,cx+37,217),fill='#f6dd9f' if purple else '#df9a49')
        d.ellipse((cx-23,154,cx+23,206),fill='#292236')
        d.ellipse((cx-14,157,cx-1,170),fill='#ffffff')
    d.polygon([(245,210),(267,210),(256,236)],fill='#b7863e')
    for x in (212,300):
        d.rounded_rectangle((x-32,424,x+30,460),radius=13,fill='#ae875b')
        for off in [-16,0,16]:d.line((x+off,439,x+off,453),fill='#7b5442',width=3)
    if purple:
        # Bright facets give a miniature glass-figurine read.
        d.polygon([(137,142),(154,104),(183,97),(145,154)],fill='#f0d4ff')
        d.line((350,256,366,300,350,351),fill='#e5c6fc',width=7)
        d.ellipse((143,291,159,328),fill='#d7aceb')
        d.rounded_rectangle((151,455,361,481),radius=9,fill='#59346e')
    else:
        d.rounded_rectangle((170,235,341,258),radius=10,fill='#6e4e84')
        d.polygon([(277,252),(319,255),(330,322),(302,310)],fill='#8e6ba7')
        d.ellipse((270,236,292,256),fill='#d9b66b')
    return im
owl=draw_owl();owl.save(A/'bramble.png')
glass=draw_owl(True);glass.save(A/'owl-figurine.png')
# Icon uses original owl artwork on a rich plum gradient, with an ivory border.
icon=Image.new('RGB',(512,512));pix=icon.load()
for y in range(512):
    for x in range(512):
        f=max(0,1-((x-250)**2+(y-220)**2)**.5/440)
        pix[x,y]=(int(58+43*f),int(38+25*f),int(72+43*f))
d=ImageDraw.Draw(icon);d.rounded_rectangle((20,20,492,492),radius=100,outline='#d6b87d',width=7)
scaled=owl.resize((430,430),Image.Resampling.LANCZOS)
icon.paste(scaled,(41,31),scaled)
icon.save(A/'icon-512.png');icon.resize((192,192),Image.Resampling.LANCZOS).save(A/'icon-192.png')
