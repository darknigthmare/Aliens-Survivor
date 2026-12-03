"""Register the two Archives Drone poses to the standing figure's ground pivot."""
from pathlib import Path
from PIL import Image

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
master=Image.open(HERE/'fall.webp').convert('RGBA')
for pose,top,bottom,anchor,scale in [
    ('collapse',0,700,(592,601),.46),
    ('grounded',700,1320,(610,1162),.48)
]:
    part=master.crop((0,top,master.width,bottom))
    part=part.resize((round(part.width*scale),round(part.height*scale)),Image.Resampling.LANCZOS)
    frame=Image.new('RGBA',(640,512))
    frame.alpha_composite(part,(round(320-anchor[0]*scale),round(398-(anchor[1]-top)*scale)))
    frame.save(ROOT/'assets/enemies/xeno_drone_generic/archives'/(pose+'.png'),optimize=True)
