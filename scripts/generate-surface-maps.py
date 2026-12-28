"""Generate original seamless WebP surface maps. Requires NumPy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image

SIZE = 128
ROOT = Path(__file__).resolve().parents[1] / "src/assets/surfaces"
ROOT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(422)
y, x = np.indices((SIZE, SIZE)) / SIZE

def save(name, values, lossless=False):
    pixels = np.rint(np.clip(values, 0, 1) * 255).astype("uint8")
    Image.fromarray(pixels).convert("RGB").save(
        ROOT / (name + ".webp"), lossless=lossless, quality=88, method=6
    )

for name in ("deck", "facade", "ground"):
    fine = rng.random((SIZE, SIZE)) - .5
    band = np.sin(2*np.pi*(x*6 + y*4)) * np.cos(2*np.pi*(y*5-x*4))
    if name == "deck":
        seams = np.exp(-((np.sin(np.pi*2*y)/.13)**2))
        height = .32 - .16*seams + .025*fine + .016*band
        gray = .87 - .15*seams + .04*fine + .025*band
        rough = .7 - .12*seams + .065*fine
        metal = .63 + .26*seams
        occlusion = .98 - .28*seams
    elif name == "facade":
        grid = np.maximum(np.exp(-((np.sin(np.pi*4*x)/.12)**2)),
                          np.exp(-((np.sin(np.pi*4*y)/.16)**2)))
        height = .4 - .16*grid + .018*fine
        gray = .96 - .19*grid + .04*band
        rough = .66 + .27*grid + .02*band
        metal = .9 - .55*grid
        occlusion = .99 - .28*grid
    else:
        height = .46 + .08*band + .043*fine
        gray = .84 + .105*band + .09*fine
        rough = .9 + .06*band
        metal = np.full_like(x,.04)
        occlusion = .92 + .075*band
    dx = (np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*2.3
    dy = (np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*2.3
    normal = np.stack((-dx,dy,np.ones_like(x)),axis=-1)
    normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
    save(name+'-albedo',np.stack((gray*1.02,gray,gray*.98),axis=-1))
    save(name+'-normal',normal*.5+.5,True)
    save(name+'-orm',np.stack((occlusion,rough,metal),axis=-1),True)
