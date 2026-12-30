"""reader.py - turns a short clip of one spoken letter into numbers a small letter reader can use.

The sound part of Whisper (the small English-and-more model, run by faster-whisper) does the hard
work. Its own idea of what was said is not used for single letters: it was made for sentences, and
gets about half of them wrong. Training and listening share this file, so both see the same thing.
"""
import os
import numpy as np

RATE, FRAMES, LEAD = 16000, 3000, 800  # Whisper's own 30 seconds, starting with 50 ms of silence. Less is quicker, and worse
LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'


def trim(sound):
    """The part where somebody talks, and 40 ms on both sides."""
    if len(sound) < 800:
        return sound
    e = np.sqrt(np.convolve(sound ** 2, np.ones(320, np.float32) / 320, 'same'))
    on = np.where(e > max(0.1 * e.max(), 3 * np.percentile(e, 5), 1e-4))[0]
    if not len(on):
        on = np.where(e > 0.1 * e.max())[0]
    return sound[max(0, on[0] - 640):on[-1] + 640] if len(on) else sound


class Sounds:
    def __init__(self, model='small', device='cuda'):
        os.environ.setdefault('HF_HUB_OFFLINE', '1')  # never fetches anything by itself
        import ctranslate2
        from faster_whisper import WhisperModel
        self.ct, self.whisper = ctranslate2, WhisperModel(model, device=device, compute_type='int8_float16' if device == 'cuda' else 'int8', cpu_threads=4, local_files_only=True)

    def look(self, clips):
        """One row per clip: how it sounds in 8 equal parts, and closer up at the start."""
        mels, lengths = [], []
        for c in clips:
            c = trim(np.asarray(c, np.float32))[:RATE * 3]
            a = np.zeros(FRAMES * 160, np.float32); a[LEAD:LEAD + len(c)] = c
            mels.append(self.whisper.feature_extractor(a, padding=0)[:, :FRAMES]); lengths.append(len(c))
        z = self.whisper.model.encode(self.ct.StorageView.from_array(np.ascontiguousarray(np.stack(mels)).astype(np.float32)), to_cpu=True)
        rows = []
        for e, n in zip(np.array(z.to(self.ct.DataType.float32)), lengths):
            a, b = LEAD / 320, (LEAD + n) / 320  # 20 ms each
            at = np.linspace(a, b, 9)
            parts = [e[int(q):max(int(q) + 1, int(round(r)))].mean(0) for q, r in zip(at[:-1], at[1:])]
            first = int(a)
            rows.append(np.concatenate(parts + [e[first + i:first + i + 2].mean(0) for i in (1, 3, 5, 7)]))
        return np.stack(rows)
