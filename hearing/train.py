"""train.py - makes letters.npz, which the letter reader (hear.py) needs.

    python3 hearing/train.py <folder of letters> <folder of other speech>

Letters are sound files named <voice>_<LETTER>.wav, from made-up voices (Kokoro's). Each is also made to
sound like a child, and like it was said across a room, with noise. Other speech teaches it what isn't a
letter. Tested on voices it didn't learn from, a quarter of them at a time, then made again from all.
Nobody's recordings are needed, and none should go in this repo.
"""
import glob
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from reader import LETTERS, RATE, Sounds  # noqa: E402

rng = np.random.default_rng(1)
KINDS = [('grown-up', False, False), ('grown-up, far', True, False), ('child', False, False), ('child, far', True, False), ('anyone, far, noisy', True, True)]
KEEP = 0.1  # how strongly the fit is held back from learning the practice voices by heart


def loudest(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def higher(x, by):  # a smaller person: higher and a little quicker
    return np.interp(np.arange(0, len(x) - 1, by), np.arange(len(x)), x).astype(np.float32)


def noise(n):
    size = 1 << int(np.ceil(np.log2(n)))
    s = np.fft.rfft(rng.standard_normal(size))
    return loudest(np.fft.irfft(s / np.arange(1, len(s) + 1) ** rng.uniform(0.2, 0.9), size)[:n])


def far(x):  # across a room: echo, and fewer high sounds
    n = int(rng.uniform(0.15, 0.55) * RATE)
    echo = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    echo *= rng.uniform(0.3, 1.1) / np.sqrt((echo ** 2).sum())
    echo[0] = 1
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    s = np.fft.rfft(x, size) * np.fft.rfft(echo, size) / np.sqrt(1 + (np.fft.rfftfreq(size, 1 / RATE) / rng.uniform(2500, 7500)) ** 2)
    return loudest(np.fft.irfft(s, size)[:len(x) + n])


def room(x, db):
    quiet = [np.zeros(rng.integers(1600, 4000), np.float32) for _ in range(2)]
    x = np.concatenate([quiet[0], x, quiet[1]])
    z = noise(len(x))
    return (x + z * np.sqrt((x ** 2).mean() / (z ** 2).mean()) * 10 ** (-db / 20)).astype(np.float32)


def practice(letters, others):
    from faster_whisper.audio import decode_audio

    def read(f):
        try:
            return loudest(decode_audio(f, RATE))
        except Exception:  # noqa: BLE001 - not a sound file
            return np.zeros(0, np.float32)
    name = lambda f: os.path.basename(f)[:-6]  # noqa: E731
    files = sorted(glob.glob(os.path.join(letters, '*_[A-Z].wav')))
    whole = {v for v in map(name, files) if sum(name(f) == v for f in files) == 26}
    files = [f for f in files if name(f) in whole]
    more = sorted(f for f in glob.glob(os.path.join(others, '*')) if not f.endswith('.json'))
    rng.shuffle(more)
    with ThreadPoolExecutor(4) as pool:
        sounds, speech = list(pool.map(read, files)), list(pool.map(read, more[:150]))
    out = []
    for f, x in zip(files, sounds):
        for kind, away, loud in KINDS:
            z = higher(x, rng.uniform(*{'g': (0.94, 1.08), 'c': (1.15, 1.4), 'a': (0.95, 1.4)}[kind[0]]))
            out.append((room(far(z) if away else z, rng.uniform(9, 18) if loud else rng.uniform(15, 30)), LETTERS.index(f[-5]), name(f), kind))
    for i, x in enumerate(speech):
        for long in rng.uniform(0.3, 1.2, 3):
            n = int(long * RATE)
            if len(x) <= n:
                continue
            at = int(rng.integers(0, len(x) - n))
            if np.abs(x[at:at + n]).max() > 0.2:
                z = higher(x[at:at + n], rng.uniform(0.95, 1.35))
                out.append((room(far(z) if i % 2 else z, rng.uniform(8, 30)), 26, f'other {i % 12}', 'not a letter'))
    for i in range(100):
        n = int(rng.integers(3000, 16000))
        out.append((noise(n) * np.exp(-np.arange(n) / rng.uniform(800, 16000)).astype(np.float32) + 0.01 * noise(n), 26, f'other {i % 12}', 'not a letter'))
    return out


def fit(X, y):
    mid, spread = X.mean(0), X.std(0) + 1e-3
    A, Y = (X - mid) / spread, np.eye(27, dtype=np.float32)[y]
    base = Y.mean(0)
    K = A @ A.T / A.shape[1]
    W = A.T @ np.linalg.solve(K + KEEP * np.eye(len(K), dtype=np.float32), Y - base) / A.shape[1]
    return W, base, mid, spread


if __name__ == '__main__':
    began = time.time()
    clips = practice(*sys.argv[1:3])
    y, voice, kind = (np.array([c[i] for c in clips]) for i in (1, 2, 3))
    print(f'{len(clips)} clips, {len(set(voice[y < 26]))} voices, {time.time() - began:.0f}s', flush=True)
    sounds = Sounds(device=os.environ.get('HEAR_DEVICE', 'cuda'))
    X = np.concatenate([sounds.look([c[0] for c in clips[i:i + 16]]) for i in range(0, len(clips), 16)]).astype(np.float32)
    print(f'heard them all, {time.time() - began:.0f}s', flush=True)
    if len(sys.argv) > 3:
        np.savez(sys.argv[3], X=X.astype(np.float16), y=y, voice=voice, kind=kind)  # to try other ways of fitting
    score, names = np.zeros((len(X), 27), np.float32), sorted(set(voice))
    for i in range(4):
        test = np.isin(voice, names[i::4])
        W, base, mid, spread = fit(X[~test], y[~test])
        score[test] = ((X[test] - mid) / spread) @ W + base
    right, top = score.argmax(1) == y, np.sort(score, 1)
    for k in [*(k[0] for k in KINDS), 'not a letter']:
        print(f'{k:20} {100 * right[kind == k].mean():.0f}% right')
    for least in (0, 0.05, 0.08, 0.12, 0.2):
        said = (top[:, -1] - top[:, -2] > least) & (score.argmax(1) < 26)
        print(f'sure by {least}: says {100 * said[y < 26].mean():.0f}% of letters, {100 * right[said & (y < 26)].mean():.1f}% of them right; takes {100 * said[y == 26].mean():.0f}% of other sounds for a letter')
    W, base, mid, spread = fit(X, y)
    np.savez_compressed(os.path.join(HERE, 'letters.npz'), W=W.astype(np.float16), B=base.astype(np.float16), mid=mid.astype(np.float32), spread=spread.astype(np.float32))
    print(f'made letters.npz, {time.time() - began:.0f}s')
