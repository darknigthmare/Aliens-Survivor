"""Render the original hive / freight lift sound bank as mono 24 kHz PCM."""
import json
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 24000
TAU = 2 * np.pi
rng = np.random.default_rng(117426)
slices = {}
parts = []
cursor = 0


def clock(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def noise(t, low, high):
    filters = butter(2, [low, high], btype="bandpass", fs=RATE, output="sos")
    return sosfilt(filters, rng.standard_normal(len(t)))


def envelope(t, start, attack, decay):
    age = np.maximum(t - start, 0)
    return -np.expm1(-age / attack) * np.exp(-age / decay)


def partial(t, start, high, low, glide, decay, attack=.003):
    age = np.maximum(t - start, 0)
    phase = low * age + (high - low) * glide * -np.expm1(-age / glide)
    return np.sin(TAU * phase) * envelope(t, start, attack, decay)


def carapace(t, start, power):
    # Hollow chitinous knock, with a brighter double contact at the end of each step.
    knock = partial(t, start, 157, 48, .026, .116)
    knock += .39 * partial(t, start + .016, 392, 186, .018, .045)
    knock += 1.5 * noise(t, 99, 620) * envelope(t, start, .003, .069)
    knock += .68 * noise(t, 1300, 3900) * envelope(t, start + .024, .002, .022)
    return power * knock


def throat(t, pitch, breath, roughness):
    # Two vibrating membranes interrupt a resonant air column. Parallel bands give
    # the rasp a chest, a nasal ring and an open-mouth edge at different pitches.
    phase = TAU * np.cumsum(pitch) / RATE
    reed = np.tanh(3.4 * np.sin(phase) + 1.2 * np.sin(phase * .51 + .8))
    reed *= 1 + roughness * np.sin(phase * .43)
    turbulent = reed + breath * noise(t, 180, 4700)
    result = .53 * reed
    for low, high, gain in [(420, 830, 1.4), (1320, 1940, 1.05), (2450, 3460, .64)]:
        band = butter(2, [low, high], btype="bandpass", fs=RATE, output="sos")
        result += gain * sosfilt(band, turbulent)
    return result


def bake(name, signal, level, loop=False):
    global cursor
    signal = signal - np.mean(signal)
    signal = np.tanh(signal * 1.15)
    if not loop:
        fade = round(.006 * RATE)
        ramp = np.linspace(0, 1, fade)
        signal[:fade] *= ramp
        signal[-fade:] *= ramp[::-1]
    signal *= level / max(abs(signal))
    slices[name] = [cursor, len(signal)]
    gap = round(.018 * RATE)
    parts.extend([signal, np.zeros(gap)])
    cursor += len(signal) + gap


t = clock(1.16)
pitch = 94 + 126 * np.exp(-((t - .28) / .19) ** 2) + 12 * np.sin(TAU * 29 * t)
cry = throat(t, pitch, .85, .45) * envelope(t, .11, .06, .29)
cry += noise(t, 880, 3800) * envelope(t, .59, .026, .16)
bake("queenAwaken", .56 * carapace(t, .015, 1) + cry, .77)

t = clock(.65)
# A close, dry intake gains a throat rattle. No bass impact until the actual charge.
suck = noise(t, 1200, 6000) * (.60 + .33 * np.sin(TAU * (12 * t + 13 * t * t)))
suck *= np.sin(np.pi * np.minimum(t / .54, 1)) ** 1.3
suck += .32 * throat(t, 103 + 170 * t, .28, .61) * envelope(t, .22, .046, .13)
bake("queenWindup", suck, .63)

t = clock(.60)
rush = carapace(t, .012, 1) + carapace(t, .165, .7) + carapace(t, .268, .46)
rush += .42 * throat(t, 139 - 55 * t, .19, .71) * envelope(t, .015, .029, .21)
bake("queenCharge", rush, .82)

t = clock(.44)
swish = .8 * noise(t, 800, 2700) * np.exp(-((t - .12) / .068) ** 2)
swish += noise(t, 2700, 7100) * np.exp(-((t - .17) / .028) ** 2)
swish += partial(t, .162, 520, 133, .019, .062)
swish += .4 * noise(t, 300, 1380) * envelope(t, .171, .001, .083)
bake("queenTail", swish, .74)

t = clock(.83)
collision = carapace(t, .008, 1.2) + carapace(t, .073, .6)
collision += .54 * throat(t, 152 + 169 * np.exp(-((t - .23) / .085) ** 2),
                           .71, .57) * envelope(t, .10, .018, .18)
bake("queenStagger", collision, .80)

t = clock(1.48)
body = .71 * throat(t, 55 + 184 * np.exp(-t / .24), .44, .80) * envelope(t, .007, .051, .28)
for start, weight in [(.29, 1.15), (.42, .58), (.69, .39), (.83, .22)]:
    body += carapace(t, start, weight)
body += noise(t, 180, 1500) * envelope(t, .40, .08, .26)
bake("queenFall", body, .82)

t = clock(1.02)
tearing = np.zeros(len(t))
for start, freq, level in [(.02, 680, .5), (.12, 990, .48), (.22, 580, .62)]:
    tearing += level * partial(t, start, freq, freq * .62, .065, .12, .022)
    tearing += noise(t, 410, 4200) * envelope(t, start, .013, .10)
for start, freq in [(.322, 1560), (.389, 960), (.51, 1930), (.62, 1460)]:
    tearing += .46 * partial(t, start, freq, freq * .84, .037, .055)
tearing += carapace(t, .353, .86)
bake("queenBreach", tearing, .77)

t = clock(.75)
latch = noise(t, 1200, 5200) * envelope(t, .005, .013, .11)
for start, frequency, level in [(.16, 240, .75), (.22, 510, .39), (.35, 152, 1)]:
    latch += level * partial(t, start, frequency, frequency * .41, .025, .074)
    latch += level * noise(t, 160, 2300) * envelope(t, start, .002, .040)
bake("airlockLock", latch, .65)

t = clock(.64)
link = .7 * noise(t, 720, 2900) * envelope(t, 0, .005, .034)
for start, frequency in [(.064, 1390), (.119, 930), (.24, 1555)]:
    link += .54 * partial(t, start, frequency + 19, frequency, .021, .039, .006)
link += noise(t, 840, 2500) * envelope(t, .34, .013, .06)
bake("carrierLink", link, .52)

t = clock(5)
# Integer cycles and frequency-domain shaping keep the room tone continuous when
# the loop wraps. The heartbeat of the lift motor remains audible on a phone.
freqs = np.fft.rfftfreq(len(t), 1 / RATE)
spectrum = np.fft.rfft(rng.standard_normal(len(t)))
air = np.fft.irfft(spectrum * (freqs / (freqs + 160)) ** 2 / (1 + (freqs / 850) ** 3), len(t))
motor = .18 * np.sin(TAU * 47 * t) + .12 * np.sin(TAU * 94 * t + .3)
breath = .11 * np.sin(TAU * 142 * t + .8 * np.sin(TAU * t / 5))
room = motor + breath + air * (.83 + .20 * np.sin(TAU * t / 5))
for start, frequency in [(.37, 1250), (1.68, 960), (3.53, 1380)]:
    room += .18 * partial(t, start, frequency, frequency * .72, .026, .075)
bake("hive", room, .39, loop=True)

# The tail draws back against the deck with an uneven three-part scrape.
# Its dry, bright warning contrasts with the close inhalation before a charge.
t = clock(.62)
drawback = np.zeros(len(t))
for start, freq, level in [(.009, 650, .48), (.135, 880, .68), (.295, 1110, .85)]:
    drawback += level * partial(t, start, freq, freq * 1.23, .078, .074, .012)
    drawback += level * noise(t, 1700, 5400) * envelope(t, start, .009, .056)
bake("queenTailWindup", drawback, .65)

destination = Path(__file__).resolve().parents[2] / "assets/audio/hive-control.wav"
with wave.open(str(destination), "wb") as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(RATE)
    wav.writeframes((np.concatenate(parts) * 32767).round().astype("<i2").tobytes())
print(json.dumps(slices, indent=2))
