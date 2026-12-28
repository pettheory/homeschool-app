"""hear.py - the letter reader: says which letter a short clip of sound is.

Word Lab's server (server/hear.js) sends it one clip per spoken letter. It runs on this computer
only, keeps no sound and writes none down. See docs/specs/home-ears.md.

    python3 hearing/hear.py [port]        needs faster-whisper with its "small" model already here
"""
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reader import LETTERS, RATE, Sounds, trim  # noqa: E402

LONG, MAYBE = 1.05, 0.7  # seconds. Longer than LONG is several letters run together, and Whisper's own hearing is
# good at those. Between the two it could be either: one letter if the letter reader is this sure of it
PLAIN = 0.5
SURE = 0.08  # how far ahead the best letter has to be of the next. Otherwise it says it couldn't tell

sounds = Sounds(device=os.environ.get('HEAR_DEVICE', 'cuda'))
fit = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'letters.npz'))
W, B, MID, SPREAD = (fit[k].astype(np.float32) for k in ('W', 'B', 'mid', 'spread'))
one = threading.Lock()


def several(sound):
    got, _ = sounds.whisper.transcribe(sound, language='en', beam_size=2, without_timestamps=True, condition_on_previous_text=False, initial_prompt='Spelling out loud: B, R, I, D, G, E. T, H, U, M, B.')
    return {'heard': ' '.join(s.text.strip() for s in got), 'sure': 0.5}


def hear(sound):
    long = len(trim(sound)) / RATE
    if long > LONG:
        return several(sound)
    score = ((sounds.look([sound])[0] - MID) / SPREAD) @ W + B
    best, next_ = np.argsort(-score)[:2]
    ahead = float(score[best] - score[next_])
    if long > MAYBE and (ahead < PLAIN or best == 26):
        more = several(sound)
        if more['heard']:
            return more
    return {'heard': LETTERS[best] if best < 26 and ahead > SURE else '', 'sure': round(max(0.0, min(1.0, ahead)), 2), 'near': [LETTERS[i] if i < 26 else '' for i in (best, next_)]}


class Door(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.reply(200 if self.path == '/health' else 404, {'ok': self.path == '/health'})

    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        if not 320 <= n <= RATE * 2 * 5 or n % 2:
            self.close_connection = True
            return self.reply(400, {'error': 'not a clip'})
        sound = np.frombuffer(self.rfile.read(n), '<i2').astype(np.float32) / 32768
        try:
            with one:
                t = time.perf_counter()
                out = hear(sound)
                out['ms'] = round((time.perf_counter() - t) * 1000)
            self.reply(200, out)
        except Exception as e:  # noqa: BLE001
            print('could not read a clip:', type(e).__name__, e, flush=True)
            self.reply(500, {'error': 'could not read that clip'})

    def log_message(self, *_):  # nothing about what was said
        pass


if __name__ == '__main__':
    hear(np.zeros(RATE // 2, np.float32) + 1e-4)  # the first one is slow
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8130
    print(f'listening on 127.0.0.1:{port}', flush=True)
    ThreadingHTTPServer(('127.0.0.1', port), Door).serve_forever()
