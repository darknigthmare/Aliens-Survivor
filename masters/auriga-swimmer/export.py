"""Register three new poses on the jaw pivot and build the original underwater cues."""
from pathlib import Path
import array
import hashlib
import json
import math
import random
import wave
from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
MASTER = SOURCE / "pursuit.webp"
FIELD = ROOT / "assets/worlds/auriga"
REGISTER = ROOT / "data/auriga-swimmer.v119.json"
poses = [
    ("coil", 0, 343, 1216, 122, .48),
    ("rush", 343, 628, 1297, 479, .46),
    ("turn", 628, 1024, 1281, 776, .44),
]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


sprites = []
sheet = Image.open(MASTER).convert("RGBA")
for phase, top, bottom, jaw_x, jaw_y, scale in poses:
    part = sheet.crop((0, top, sheet.width, bottom))
    frame = Image.new("RGBA", (768, 384))
    resized = part.resize((round(part.width*scale), round(part.height*scale)), Image.Resampling.LANCZOS)
    frame.alpha_composite(resized, (591-round(jaw_x*scale), 180-round((jaw_y-top)*scale)))
    target = FIELD / f"xeno_swim_{phase}.png"
    frame.save(target, optimize=True)
    sprites.append({"id":target.stem, "pose":phase, "facing":"east", "sizePx":list(frame.size),
                    "pivotXY":[591/768,180/384], "path":target.relative_to(ROOT).as_posix(),
                    "master":MASTER.relative_to(ROOT).as_posix(), "masterSha256":digest(MASTER),
                    "sha256":digest(target)})

rate = 24000
rng = random.Random(4297)
bank = array.array("h")
cues = {}
for cue, seconds in [("swimmerCoil", .69), ("swimmerRush", .44)]:
    start = len(bank)
    filtered = 0
    count = round(rate*seconds)
    for i in range(count):
        t, u = i/rate, i/count
        filtered += .06*(rng.uniform(-1,1)-filtered)
        if cue == "swimmerCoil":
            sweep = math.sin(2*math.pi*(77*t+37*t*t))*.17
            bubbles = (1+math.sin(2*math.pi*(9*t+18*t*t)))**2*.22
            gain = math.sin(math.pi*u)**1.2
            sample = gain*(sweep + bubbles*filtered)
        else:
            swell = math.exp(-5.4*u)*min(1,t/.035)
            sample = swell*(.24*math.sin(2*math.pi*(154*t-74*t*t)) + 1.7*filtered)
        bank.append(round(26000*sample))
    cues[cue] = [start, count]
    bank.extend([0]*432)

sound = ROOT / "assets/audio/auriga-pursuit.wav"
with wave.open(str(sound), "wb") as out:
    out.setparams((1,2,rate,0,"NONE","not compressed"))
    # RIFF PCM samples are little endian regardless of host.
    import sys
    if sys.byteorder != "little":
        bank.byteswap()
    out.writeframes(bank.tobytes())

registry = {"batch":"auriga-swimmer-pursuit", "status":"integrated_reconstruction",
            "reference":"docs/art/AURIGA_SWIMMER_V119.md", "generator":"masters/auriga-swimmer/export.py",
            "generatorSha256":digest(Path(__file__)), "sprites":sprites,
            "files":["docs/art/AURIGA_SWIMMER_V119.md","docs/art/AURIGA_SWIMMER_V119.webp", "prototype/world-swimmer.mjs",
                     "prototype/world-swimmer.test.mjs", sound.relative_to(ROOT).as_posix()],
            "audio":{"path":sound.relative_to(ROOT).as_posix(), "sha256":digest(sound),
                     "format":"PCM mono s16le, 24000 Hz", "cues":cues}}
REGISTER.write_text(json.dumps(registry, ensure_ascii=False, indent=2)+"\n")
