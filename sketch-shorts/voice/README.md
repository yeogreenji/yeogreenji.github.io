# Voice-timed Sketch Shorts

Pipeline for voiced Shorts: Kokoro TTS decides how long each scene lasts, the Sketch Shorts page draws the frames, ffmpeg joins them.

```bash
pip install kokoro-onnx soundfile numpy
python voice_timing.py spec.json out --model kokoro-v1.0.int8.onnx --voices voices-v1.0.bin
node render.js out            # frames from the live page; pass a local URL to test changes
ffmpeg -framerate 30 -i out/frames/%05d.jpg -i out/voice.wav -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -shortest out/short.mp4
```

Outputs in `out/`: `voice.wav`, `timing.json`, `screen.json`, `captions.srt`, `report.txt`
(and `captions.page.srt` from render.js, which should be identical to `captions.srt`).

Timing rules
- **Lead silence**: measured once per voice and speed on four probe sentences (cached in `lead_cache.json`),
  cut from every clip, so the timeline and each caption start on the first word.
- **Pause by punctuation**: 0.40 s after `. ! ? …`, 0.18 s after `, ; : –`, 0.28 s with no mark.
  The pause is inside the scene window from the start; audio and scenes come from the same sample counts.
- **Captions** run from speech start to speech end of each line (the pause is not captioned).
- **Long lines** (over 6.5 s of speech) are split at sentence or clause breaks into extra scenes, never between
  a number and its unit. A piece that still runs long may be sped up by at most 1.1x; beyond that the report
  says to trim the script and by roughly how many words, and the script exits with code 2.

`test_voice_timing.py` checks the text rules without loading the model.
