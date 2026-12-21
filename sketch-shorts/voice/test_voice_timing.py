import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_timing import tail_kind, split_clauses, build, to_srt, SR
import numpy as np

def test_tail_by_punctuation():
    assert tail_kind('Check three fees before you sign.') == 'stop'
    assert tail_kind('Ask before you sign? [question]') == 'stop'
    assert tail_kind('At $75 a month,') == 'soft'
    assert tail_kind('*$2,661* a month') == 'none'

def test_split_prefers_sentence_end():
    t = 'Some buildings split utility bills by formula and add a service fee. $10 a month is $120 a year.'
    assert split_clauses(t, 2) == ['Some buildings split utility bills by formula and add a service fee.', '$10 a month is $120 a year.']

def test_number_and_unit_stay_together():
    assert split_clauses('Rates went up by twenty, percent over the last few years and nobody told the tenants about it', 2)[0].endswith('years')
    assert split_clauses('You will pay seven hundred and fifty dollars a month and then another fee on top of that', 2)[0] == 'You will pay seven hundred and fifty dollars a month'

def test_timeline_and_srt_share_samples():
    lines = [dict(screen='a', say='One two three.', audio=np.ones(SR, np.float32), speed=1, src=1),
             dict(screen='b', say='Four, five', audio=np.ones(SR // 2, np.float32), speed=1, src=2)]
    audio, tm = build(lines)
    s1, s2 = tm['segs']
    assert s1['t0'] == 0 and abs(s1['speech_start'] - 0.15) < 1e-9
    assert abs(s2['t0'] - (s1['speech_end'] + 0.40)) < 1e-9          # full-stop pause inside scene 1
    assert abs(len(audio) / SR - tm['total']) < 1e-9
    assert '00:00:00,150 --> 00:00:01,150' in to_srt(tm)

if __name__ == '__main__':
    for k, f in list(globals().items()):
        if k.startswith('test_'): f(); print('ok', k)
