"""Render the original two-pitch, warbling Sevastopol distraction cue."""
from pathlib import Path
import wave
import numpy as np

rate = 24000
t = np.arange(12000) / rate
frequency = 530 + 110 * np.sin(2 * np.pi * 11 * t) + 170 * (t > .23)
phase = 2 * np.pi * np.cumsum(frequency) / rate
signal = .72 * np.sin(phase) + .19 * np.sin(3 * phase) + .09 * np.sin(5 * phase)
envelope = np.minimum(t / .018, 1) * np.minimum((.5 - t) / .046, 1)
envelope *= .35 + .65 * np.sin(2 * np.pi * 4.3 * t) ** 2
root = Path(__file__).resolve().parents[2]
with wave.open(str(root / "assets/audio/noisemaker.wav"), "wb") as output:
    output.setparams((1, 2, rate, 0, "NONE", ""))
    output.writeframes(np.asarray(signal * envelope * 14800, dtype="<i2").tobytes())
