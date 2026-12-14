"""Mesures des trois WAV réellement exportés, sans écoute ni bande-son importée."""
from pathlib import Path
import json
import wave
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

root = Path(__file__).resolve().parents[1]
report = json.loads((root / "docs/art/v156/vehicle-audio-review.json").read_text())
plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
fig, axes = plt.subplots(3, 2, figsize=(13, 9.5), constrained_layout=True)
names = {"apcDrive": "APC · roulement continu", "jetLift": "Cheyenne · décollage", "jetSettle": "Cheyenne · pose"}
for row, track in enumerate(report["tracks"]):
    with wave.open(str(root / track["path"]), "rb") as wav:
        rate = wav.getframerate()
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2").astype(float) / 32768
    timeline = np.arange(len(samples)) / rate
    ax = axes[row, 0]
    ax.plot(timeline[::8], samples[::8], color="#207c94", linewidth=.45)
    ax.set(xlim=(0, track["seconds"]), ylim=(-.62, .62), xlabel="Temps (s)", ylabel="Amplitude PCM",
           title=f'{names[track["id"]]} · {track["seconds"]:g} s')
    ax.axhline(0, color="#7b858b", linewidth=.5)
    ax.text(.98, .94, f'Pic {track["peak"]:.3f} · RMS {track["rms"]:.3f}', transform=ax.transAxes,
            ha="right", va="top", fontsize=9, bbox={"facecolor": "white", "edgecolor": "none", "alpha": .85})
    axes[row, 1].specgram(samples, NFFT=512, Fs=rate, noverlap=384, cmap="magma", vmin=-80, vmax=-20)
    axes[row, 1].set(xlim=(0, track["seconds"]), ylim=(0, 1800), xlabel="Temps (s)", ylabel="Fréquence (Hz)",
                     title=f'Spectrogramme · SHA-256 {track["sha256"][:12]}…')
fig.suptitle("V156 · Trois sons originaux : contrôle des fichiers intégrés\nPCM16 mono, 24 kHz · mesures numériques, pas une validation par écoute", fontsize=16)
fig.savefig(root / "docs/art/v156/vehicle-audio-signals.png", dpi=140)
print("PASS: docs/art/v156/vehicle-audio-signals.png")
