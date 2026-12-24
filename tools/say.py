"""Records the readings for every 'speak' question into media/say-<song>.mp3.
   pip install piper-tts   and download the en_GB-alan-medium voice (.onnx and .onnx.json), then:
   python tools/say.py path/to/en_GB-alan-medium.onnx [--force]"""
import json, os, re, subprocess, sys
import numpy as np
from piper import PiperVoice, SynthesisConfig

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = "const o={};for(const f of ['./rounds','./rounds-trial','./rounds-trial2'])for(const r of require(f).rounds)for(const q of r.questions)if(q.say)o[q.song]=q.say;console.log(JSON.stringify(o))"
lines = json.loads(subprocess.run(['node', '-e', js], cwd=root, capture_output=True, check=True, text=True).stdout)
voice = PiperVoice.load(sys.argv[1])
flat = SynthesisConfig(length_scale=1.12, noise_scale=.35, noise_w_scale=.35)  # slow and level
rate = voice.config.sample_rate

def read(sentence):
    a = np.concatenate([c.audio_float_array for c in voice.synthesize(sentence, syn_config=flat)])
    loud = np.where(np.abs(a) > .012)[0]
    return a[max(0, loud[0] - 400):loud[-1] + 1500]

for song, text in lines.items():
    out = f'{root}/media/say-{song}.mp3'
    if os.path.exists(out) and '--force' not in sys.argv: continue
    gap, parts = np.zeros(int(.45 * rate), np.float32), []
    for s in re.findall(r'[^.?!]+[.?!]*', text):
        if s.strip(): parts += [read(s.strip()), gap]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', 'highpass=f=70,loudnorm=I=-15:TP=-1.5', '-ar', '44100', '-b:a', '128k', out],
                   input=np.concatenate(parts[:-1]).astype(np.float32).tobytes(), check=True)
print(f'{len(lines)} readings ready')
