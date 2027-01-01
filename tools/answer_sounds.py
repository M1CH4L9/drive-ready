"""Render the short offline practice cues. Run with Python 3 from any directory."""
from math import exp, pi, sin
from pathlib import Path
import struct
import wave

RAW = Path(__file__).resolve().parents[1] / "modules/drive-packs/android/src/main/res/raw"
RATE = 24000


def render(name, notes, length, decay, harmonic, glide=0):
    def sample(t, freq):
        if not 0 < t < length:
            return 0
        env = min(1, t / .006, (length - t) / .025) * exp(-decay * t)
        phase = 2 * pi * freq * (t + glide * .025 * (1 - exp(-t / .025)))
        return env * (sin(phase) + harmonic * sin(phase * 2.01))

    frames = []
    for i in range(round((notes[-1][0] + length) * RATE)):
        value = sum(sample(i / RATE - start, f) for start, f in notes)
        frames.append(round(8400 * value))
    assert max(map(abs, frames)) < 32768
    with wave.open(str(RAW / (name + ".wav")), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", ""))
        out.writeframes(struct.pack(f"<{len(frames)}h", *frames))


if __name__ == "__main__":
    RAW.mkdir(exist_ok=True, parents=True)
    render("soft_yes", [(0, 523), (.075, 784)], .19, 16, .08)
    render("soft_no", [(0, 392), (.085, 294)], .18, 15, .08)
    render("bell_yes", [(0, 659), (.09, 988)], .31, 12, .29)
    render("bell_no", [(0, 494), (.09, 370)], .29, 13, .22)
    render("pop_yes", [(0, 740)], .115, 24, .12, -.48)
    render("pop_no", [(0, 290)], .145, 18, .18, .65)
