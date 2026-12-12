"""Offline, score-constrained measurements from the licensed stereo excerpt."""
import base64
import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import ndimage, signal


def track(audio, times, midi):
    # At 12 kHz a 48 ms window resolves several partials even on the D string.
    grid = np.arange(-62, 63)
    f0 = 440 * 2 ** ((midi - 69 + grid / 100) / 12)
    h = np.arange(1, min(16, int(5400 / f0[-1])) + 1)
    bins = np.rint(h[:, None] * f0 * 8192 / 12000).astype(int)
    frames = audio[times[:, None] * 12 + np.arange(-288, 288)]
    magnitude = abs(np.fft.rfft(frames * np.hanning(576), 8192))
    log = np.log(magnitude + .004 * magnitude.max(axis=1, keepdims=True))
    white = log - ndimage.uniform_filter1d(log, 127, axis=1)
    votes = np.maximum(white[:, bins], 0) * h[None, :, None] ** -.25
    odd, even = votes[:, ::2].sum(axis=1), votes[:, 1::2].sum(axis=1)
    cents = grid[(odd + even).argmax(axis=1)].astype(float)
    # Orchestral unisons can fool a single pitch estimate. Downweight frames
    # where the two harmonic families disagree or the peak hits the search edge.
    disagreement = grid[odd.argmax(axis=1)] - grid[even.argmax(axis=1)]
    weight = np.exp(-.5 * (disagreement / 15) ** 2) * (abs(cents) < 61)
    weight *= np.minimum(1, (odd + even).max(axis=1) / 6)
    smooth = ndimage.gaussian_filter1d
    confidence = smooth(weight, 1.15)
    contour = smooth(weight * cents, 1.15) / np.maximum(confidence, .22)
    center = smooth(contour, 11)
    # Keep changes of width, rate and intonation, but not isolated octave
    # confusions, orchestral beats or an abrupt jump at a weak attack.
    trusted = np.clip((smooth(weight, 6) - .14) / .48, 0, 1)
    result = (np.clip(center, -24, 24) + np.clip(contour - center, -44, 44)) * trusted
    return np.rint(result).astype(int).tolist()


def envelope(audio, times, midi, pitch, partials):
    # Measure just a narrow band around each harmonic. A local background
    # estimate reduces orchestral leakage; no waveform or phase is retained.
    frame = np.rint(times * 22.05).astype(int)
    window = np.hanning(1324)
    spectrum = abs(np.fft.rfft(audio[frame[:, None] + np.arange(-662, 662)] * window, 4096))
    spectrum *= 4 / len(window)
    h = np.arange(1, partials + 1)
    hz = 440 * 2 ** ((midi - 69 + pitch[:, None] / 100) / 12) * h
    bins = np.rint(hz * 4096 / 22050).astype(int)
    width = np.minimum(15, np.rint(3 + bins * .014)).astype(int)
    offsets = np.arange(-15, 16)
    region = spectrum[np.arange(len(times))[:, None, None],
                      np.minimum(2048, bins[:, :, None] + offsets)]
    peak = np.max(region * (abs(offsets) <= width[:, :, None]), axis=2)
    floor = np.median(region, axis=2)
    tone = np.maximum(peak - .7 * floor, .18 * peak) * (hz < 9400)
    tone = ndimage.gaussian_filter1d(tone, 1.1, axis=0)
    # Preserve the solo's dynamics with modest compression; limit dominance
    # by a single shared harmonic (especially in the unison octave passage).
    level = np.maximum(.0001, np.linalg.norm(tone, axis=1, keepdims=True))
    bank = (1 / h ** .88) * np.exp(-hz / 6500)
    bank /= np.linalg.norm(bank, axis=1, keepdims=True)
    blend = .76 if len(times) > 12 else .58
    tone = blend * tone / level + (1 - blend) * bank
    tone /= np.linalg.norm(tone, axis=1, keepdims=True)
    tone *= np.clip((level / .06) ** .43, .22, 1)
    packed = np.rint(np.sqrt(tone) * 255).astype(np.uint8)
    return base64.b64encode(packed.tobytes()).decode('ascii')


def analyse():
    timing = json.loads(Path('recording/onsets.json').read_text())
    events = json.loads(re.search(r'const events=(.+);', Path('prototype.html').read_text())[1])
    onsets = sum(timing['bars'].values(), [])
    releases = {end: start for start, end in timing['rests']}
    samples, rate = sf.read('recording/michel.flac')
    assert rate == 44100 and len(samples) == timing['durationMs'] * rate // 1000
    mono = samples.mean(axis=1)
    low = signal.resample_poly(mono, 40, 147)
    full = signal.resample_poly(mono, 1, 2)
    step, tone_step, partials = 10, 25, 20
    curves, tones = {}, []
    for i, (event, start, end) in enumerate(zip(events, onsets, onsets[1:] + [timing['durationMs']], strict=True)):
        end = releases.get(end, end)
        notes = event['notes']
        times = np.arange(start, end, step)
        if len(notes) == 1 and end - start >= 450 and not event['rapid'] and notes[0]['f'] != '0':
            curves[i] = track(low, times, notes[0]['p'])
        centers = np.clip(np.arange(start, end, tone_step), start + 27, end - 27)
        pitch = np.interp(centers, times, curves[i]) if i in curves else np.zeros(len(centers))
        tones.append([envelope(full, centers, n['p'], pitch, partials) for n in notes])
    power = np.mean(samples.reshape(-1, rate // 10, 2) ** 2, axis=(1, 2))
    rms = np.rint(32768 * np.sqrt(ndimage.uniform_filter1d(power, 5))).astype(int)
    output = dict(step=step, cents=curves, toneStep=tone_step, partials=partials,
                  tones=tones, rms=rms.tolist())
    Path('recording/expression.json').write_text(json.dumps(output, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    analyse()
