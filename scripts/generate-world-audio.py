"""Render seamless mono ambience and interface cues for the offline audio sprite."""

import wave
from pathlib import Path

import numpy as np

RATE = 22050
SECONDS = 6
N = RATE * SECONDS
rng = np.random.default_rng(1283)
time = np.arange(N) / RATE
freq = np.fft.rfftfreq(N, 1 / RATE)


def noise(low, high):
    spectrum = np.fft.rfft(rng.normal(size=N))
    response = (1 - np.exp(-(freq / low) ** 4)) * np.exp(-(freq / high) ** 2)
    signal = np.fft.irfft(spectrum * response, N)
    return signal / np.std(signal)


def pulse(center, width):
    offset = (time - center + SECONDS / 2) % SECONDS - SECONDS / 2
    return np.exp(-(offset / width) ** 2)


def chirp(center, hz, sweep):
    offset = time - center
    return np.sin(2 * np.pi * (hz * offset + sweep * offset**2)) * pulse(center, 0.085)


worlds = [
    # Cloud Kingdom: slow wind and distant turbine passes.
    0.035 * noise(65, 420) * (0.75 + 0.25 * np.sin(2 * np.pi * time / 3))
    + 0.044 * chirp(4.3, 132, -110),
    # Neon City: enclosed transformer hum and alternating motor traffic.
    0.027 * noise(170, 800) + 0.052 * np.sin(2 * np.pi * 120 * time)
    + 0.047 * chirp(1.7, 190, -140) + 0.031 * chirp(4.9, 266, -155),
    # River Valley: broad water rush and slowly changing turbulence.
    0.045 * noise(160, 1700) + 0.034 * noise(470, 2400) * pulse(3.2, 1.4),
    # Snow Mountains: gusts over a quiet, high-frequency snow veil.
    0.051 * noise(55, 420) * (0.2 + pulse(1.1, 0.9) + pulse(4.5, 0.6))
    + 0.020 * noise(2200, 5200),
    # Sky Forest: a still canopy with short bird calls.
    0.022 * noise(390, 1400) + 0.087 * chirp(1.12, 1650, 1680)
    + 0.069 * chirp(1.39, 1880, -1950) + 0.052 * chirp(4.5, 1420, 950),
    # Modern City: distant expressway and passing wheel noise.
    0.041 * noise(70, 910) * (0.65 + pulse(3.9, 0.86))
    + 0.021 * noise(670, 1800) * pulse(3.65, 1.12),
    # Desert Safari: dry sand gusts around the mesas.
    0.044 * noise(110, 570) * (0.2 + pulse(2.8, 1.15))
    + 0.026 * noise(1700, 3600) * (pulse(1.4, 0.32) + pulse(4.7, 0.48)),
    # Jungle Adventure: rain on leaves and short insect calls.
    0.034 * noise(400, 4500) + 0.030 * noise(150, 650)
    + 0.049 * chirp(2.3, 1100, -1350) + 0.044 * chirp(2.6, 1240, -1500),
]

cue_time = np.arange(RATE // 2) / RATE
attack = np.minimum(1, cue_time * 380)
menu = 0.22 * attack * np.exp(-37 * cue_time) * (
    np.sin(2 * np.pi * 480 * cue_time) + 0.39 * np.sin(2 * np.pi * 925 * cue_time)
)
reward = 0.24 * attack * np.exp(-9 * cue_time) * (
    np.sin(2 * np.pi * 690 * cue_time) + 0.45 * np.sin(2 * np.pi * 1050 * cue_time)
)
reward *= np.minimum(1, (0.5 - cue_time) * 25)
samples = np.concatenate([*worlds, menu, reward])
destination = Path(__file__).resolve().parents[1] / 'src/assets/sky-ride-worlds.wav'
with wave.open(str(destination), 'wb') as audio:
    audio.setnchannels(1)
    audio.setsampwidth(2)
    audio.setframerate(RATE)
    audio.writeframes(np.rint(samples.clip(-1, 1) * 32767).astype('<i2').tobytes())
