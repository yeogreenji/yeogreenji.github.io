#!/usr/bin/env python3
"""Voice-timed Sketch Shorts: Kokoro TTS -> voice.wav + timing.json + captions.srt.

    python voice_timing.py spec.json out_dir [--model kokoro.onnx --voices voices.bin]

spec.json: {"voice": "af_heart", "speed": 1.05,
            "scenes": [{"scene": "screen line", "say": "what the voice reads"}, ...]}

What the timing does
1. Lead silence: Kokoro puts a short silence in front of every clip, and how long it is
   depends on the voice. It is measured once per voice/speed (cached in lead_cache.json)
   and cut from every clip, so the timeline and the caption start land on the first word.
2. Pause by punctuation: the gap after a line depends on how the line ends (full stop longer
   than comma). The gap is part of the scene length from the start: the scene window and the
   audio are built from the same sample counts, so picture, voice and captions cannot drift.
3. Long lines: a line that comes back longer than MAX_LINE is split at clause boundaries into
   extra scenes, never between a number and its unit. A clause that is still too long may be
   sped up by at most MAX_SPEEDUP (1.1x); past that the script has to be cut, and the report
   says which line and roughly how many words.
"""
import argparse, itertools, json, math, os, re, sys
import numpy as np
import soundfile as sf

SR = 24000
TAIL = {'stop': 0.40, 'soft': 0.18, 'none': 0.28}   # pause after a line, by last punctuation
LEAD_IN = 0.15            # breath before the very first word
OUTRO = 0.35              # extra hold after the last line
MAX_LINE = 6.5            # seconds of speech one screen may carry
MAX_SPEEDUP = 1.10        # never push the voice faster than this to make a line fit
KEEP_RELEASE = 0.04       # trailing silence kept after the last sound of a clip
GUARD = 0.012             # never cut closer than this to the earliest measured onset
PROBES = ["Your payment is about two thousand dollars a month.",
          "So check three fees before you sign.",
          "Eighty eight percent of the first payment is interest.",
          "Here is the part most people miss."]

# ---------- text ----------
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def words_for(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else '-' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + words_for(n % 100))
    if n < 1_000_000: return words_for(n // 1000) + ' thousand' + ('' if n % 1000 == 0 else ' ' + words_for(n % 1000))
    return words_for(n // 1_000_000) + ' million' + ('' if n % 1_000_000 == 0 else ' ' + words_for(n % 1_000_000))
def _money(m):
    d = int(m.group(1).replace(',', '')); c = m.group(2)
    s = words_for(d) + (' dollar' if d == 1 else ' dollars')
    if c: s += ' and ' + words_for(int(c[1:])) + ' cents'
    return s
def speakable(t):
    """Digits for the screen and captions, words for the voice (Kokoro reads '$900' badly)."""
    t = re.sub(r'\$([\d,]+)(\.\d\d)?', _money, t)
    t = re.sub(r'(\d+(?:\.\d+)?)%', lambda m: m.group(1) + ' percent', t)
    return t

def tail_kind(text):
    end = re.sub(r'[\s*"\'\u201d\u2019)\]]+$', '', re.sub(r'\[[a-z]+\]', '', text, flags=re.I))
    if re.search(r'[.!?\u2026]$', end): return 'stop'
    if re.search(r'[,;:\u2013\u2014-]$', end): return 'soft'
    return 'none'

UNIT = re.compile(r"^(?:%|percent|dollars?|cents?|a (?:month|year|week|day)|per\b|an? hour|years?|months?|weeks?|days?|hours?|minutes?|k\b|apr\b|apy\b)", re.I)
NUMBER_END = re.compile(r"(?:\d[\d,.]*%?|\b(?:" + '|'.join(ONES[1:] + TENS[2:] + ['hundred', 'thousand', 'million', 'billion']) + r"))$", re.I)
NUM_AND = re.compile(r"and\s+(?:\d|" + '|'.join(ONES[1:] + TENS[2:]) + r")\b", re.I)
CONJ = re.compile(r"\s+(?=(?:and|but|so|because|which|then|while|or)\s)", re.I)

def boundaries(text):
    """Character offsets where a clause may end: after , ; : dashes, or before a conjunction.
    A boundary that would leave a number on one side and its unit on the other is dropped."""
    out = set()
    for m in re.finditer(r'(?<=[.!?,;:\u2013\u2014])\s+', text): out.add(m.end())
    for m in CONJ.finditer(text): out.add(m.end())
    keep = []
    for b in sorted(out):
        left, right = text[:b].rstrip(' ,;:\u2013\u2014'), text[b:].lstrip()
        if NUMBER_END.search(left) and (UNIT.match(right) or NUM_AND.match(right)): continue   # "$40 | a month", "seven hundred | and fifty"
        if len(left.split()) < 3 or len(right.split()) < 3: continue   # no one- or two-word scraps
        keep.append(b)
    return keep

def split_clauses(text, parts_needed):
    """Split into up to `parts_needed` pieces at clause boundaries, keeping the longest piece as
    short as possible; a sentence end beats a comma, a comma beats a bare conjunction."""
    bs = boundaries(text)
    if not bs or parts_needed < 2: return [text]
    k = min(parts_needed - 1, len(bs))
    def pieces(cut):
        out, prev = [], 0
        for b in list(cut) + [len(text)]:
            out.append(text[prev:b].strip()); prev = b
        return out
    def cost(cut):
        bonus = sum(3 if re.search(r'[.!?]\s*$', text[:b]) else 1 if re.search(r'[,;:\u2013\u2014]\s*$', text[:b]) else 0 for b in cut)
        return max(len(p.split()) for p in pieces(cut)) - bonus * 0.5
    best = min(itertools.combinations(bs, k), key=cost)
    return [p for p in pieces(best) if p]

# ---------- audio ----------
def envelope(a, sr=SR, win=0.01):
    n = max(1, int(sr * win)); return np.sqrt(np.convolve(a.astype(np.float64) ** 2, np.ones(n) / n, 'same'))
def onset(a, sr=SR, db=-30):
    e = envelope(a, sr); thr = e.max() * 10 ** (db / 20); return int(np.argmax(e > thr))
def offset(a, sr=SR, db=-30):
    e = envelope(a, sr); thr = e.max() * 10 ** (db / 20); return len(a) - int(np.argmax(e[::-1] > thr))

class Voice:
    def __init__(self, model, voices, voice, speed, lang, cache_path):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(model, voices); self.voice, self.speed, self.lang = voice, speed, lang
        self.lead = self.measure_lead(cache_path)
    def raw(self, text, speed):
        a, sr = self.k.create(speakable(text), voice=self.voice, speed=speed, lang=self.lang)
        assert sr == SR, sr
        return a.astype(np.float32)
    def measure_lead(self, cache_path):
        key = f'{self.voice}@{self.speed:.2f}'
        cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
        if key not in cache:
            ons = [onset(self.raw(p, self.speed)) / SR for p in PROBES]
            cache[key] = {'onsets_ms': [round(x * 1000) for x in ons], 'cut_ms': round(max(0.0, min(ons) - GUARD) * 1000)}
            json.dump(cache, open(cache_path, 'w'), indent=1)
        return cache[key]['cut_ms'] / 1000
    def clip(self, text, speed=None):
        """Clip with the voice's measured lead silence removed and the release trimmed."""
        a = self.raw(text, speed or self.speed)
        a = a[int(round(self.lead * SR)):]
        end = min(len(a), offset(a) + int(KEEP_RELEASE * SR))
        return a[:end]

# ---------- timeline ----------
def plan(spec, V, log):
    """Returns a list of lines: {screen, say, audio, speed, note}. Long lines are split/sped/flagged."""
    lines = []
    for n, sc in enumerate(spec['scenes'], 1):
        screen, say = sc['scene'], sc['say']
        a = V.clip(say); L = len(a) / SR
        if L <= MAX_LINE:
            lines.append(dict(screen=screen, say=say, audio=a, speed=V.speed, src=n)); continue
        pieces = split_clauses(say, math.ceil(L / MAX_LINE))
        if len(pieces) > 1:
            log.append(f'line {n}: {L:.1f}s of speech, split into {len(pieces)} scenes at clause breaks: ' + ' | '.join(pieces))
        for j, p in enumerate(pieces):
            a = V.clip(p) if len(pieces) > 1 else a; L = len(a) / SR
            sp, note = V.speed, ''
            if L > MAX_LINE:
                need = L / MAX_LINE
                if need <= MAX_SPEEDUP:
                    sp = V.speed * need; a = V.clip(p, sp); note = f'sped up x{need:.2f}'
                    log.append(f'line {n}: "{p}" {L:.1f}s, sped up x{need:.2f} to fit {MAX_LINE}s')
                else:
                    sp = V.speed * MAX_SPEEDUP; a = V.clip(p, sp); L2 = len(a) / SR
                    w = len(p.split()); cut = math.ceil(w * (1 - MAX_LINE / L2))
                    note = f'TOO LONG: {L2:.1f}s at x{MAX_SPEEDUP}, cut about {cut} of {w} words'
                    log.append(f'line {n}: TRIM THE SCRIPT. "{p}" is still {L2:.1f}s at the x{MAX_SPEEDUP} limit. '
                               f'Cut about {cut} of its {w} words, or move a fact to its own line. (Not sped up further.)')
            lines.append(dict(screen=screen if j == 0 else p, say=p, audio=a, speed=sp, src=n, note=note))
    return lines

def build(lines):
    """One timeline for picture, audio and captions, in integer samples."""
    pcm, segs = [np.zeros(int(LEAD_IN * SR), np.float32)], []
    pos = len(pcm[0])
    for i, ln in enumerate(lines):
        last = i == len(lines) - 1
        kind = tail_kind(ln['say'])
        tail = int(round((TAIL[kind] + (OUTRO if last else 0)) * SR))
        s0 = 0 if i == 0 else pos                  # scene 1 also holds the lead-in breath
        sp_start = pos; sp_end = pos + len(ln['audio'])
        pcm += [ln['audio'], np.zeros(tail, np.float32)]
        pos = sp_end + tail
        segs.append({'t0': s0 / SR, 'dur': (pos - s0) / SR, 'speech_start': sp_start / SR, 'speech_end': sp_end / SR,
                     'tail': kind, 'caption': ln['say'], 'screen': ln['screen'], 'from_line': ln['src'],
                     'speed': round(ln['speed'], 3), **({'note': ln['note']} if ln.get('note') else {})})
    audio = np.concatenate(pcm)
    assert len(audio) == pos
    return audio, {'segs': segs, 'total': pos / SR, 'sr': SR}

def srt_time(t):
    ms = max(0, round(t * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
def to_srt(tm):
    return ''.join(f"{i}\n{srt_time(s['speech_start'])} --> {srt_time(s['speech_end'])}\n{s['caption']}\n\n" for i, s in enumerate(tm['segs'], 1))

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(); ap.add_argument('spec'); ap.add_argument('out')
    ap.add_argument('--model', default=os.environ.get('KOKORO_MODEL', 'kokoro-v1.0.onnx'))
    ap.add_argument('--voices', default=os.environ.get('KOKORO_VOICES', 'voices-v1.0.bin'))
    ap.add_argument('--lang', default='en-us'); ap.add_argument('--cache', default=os.path.join(here, 'lead_cache.json'))
    a = ap.parse_args()
    spec = json.load(open(a.spec)); os.makedirs(a.out, exist_ok=True)
    V = Voice(a.model, a.voices, spec.get('voice', 'af_heart'), float(spec.get('speed', 1.0)), a.lang, a.cache)
    log = [f'voice {V.voice} @ {V.speed}: lead silence cut {V.lead * 1000:.0f} ms (measured once, {a.cache})']
    lines = plan(spec, V, log)
    audio, tm = build(lines)
    sf.write(os.path.join(a.out, 'voice.wav'), audio, SR)
    json.dump(tm, open(os.path.join(a.out, 'timing.json'), 'w'), indent=1)
    json.dump([s['screen'] for s in tm['segs']], open(os.path.join(a.out, 'screen.json'), 'w'), indent=1)
    open(os.path.join(a.out, 'captions.srt'), 'w').write(to_srt(tm))
    open(os.path.join(a.out, 'report.txt'), 'w').write('\n'.join(log) + '\n')
    print('\n'.join(log)); print(f"{len(tm['segs'])} scenes, {tm['total']:.2f}s -> {a.out}")
    sys.exit(2 if any('TRIM THE SCRIPT' in x for x in log) else 0)

if __name__ == '__main__':
    main()
