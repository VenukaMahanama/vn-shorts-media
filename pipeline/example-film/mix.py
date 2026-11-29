# Voice only (user brief: no action sounds, no music). Gentle compression, padded to the picture's length.
import numpy as np, soundfile as sf, soxr, os
HERE = os.path.dirname(os.path.abspath(__file__)); DUR = 52.0; SR = 48000
v, sr = sf.read(os.path.join(HERE, 'audio/vo.wav'), dtype='float32')
if v.ndim > 1: v = v.mean(1)
v = soxr.resample(v, sr, SR)
# soft knee compressor (RMS envelope), ratio 3:1 above -20 dBFS
env = np.sqrt(np.convolve(v ** 2, np.ones(480) / 480, 'same') + 1e-9)
db = 20 * np.log10(env); over = np.maximum(0, db + 20)
gain = 10 ** (-(over - over / 3) / 20)
v = v * gain
out = np.zeros(int(DUR * SR), np.float32); out[:len(v)] = v[:len(out)]
st = np.stack([out, out], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/mix.wav'), st, SR, subtype='PCM_24')
print('mix.wav', len(out) / SR, 's')
