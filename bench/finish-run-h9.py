import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root=Path(__file__).resolve().parent
p=root/'run-h9-20261216.json'
r=json.loads(p.read_text())
assert r['status']=='complete'
out=Image.open(r['savedPath'])
assert out.size==(768,768)
g=json.loads((root/'graph-runH9.json').read_text())
h=json.loads((root/'run-h9-20261216-history.json').read_text())[r['promptId']]
assert g==h['prompt'][2]==json.loads(out.info['prompt'])
images=[]
for name in ['h6','h8']:
    old=json.loads((root/f'run-{name}-20261215.json').read_text())
    images.append(Image.open(old['savedPath']).convert('RGB'))
images.append(out.convert('RGB'))
labels=['H6: unrefined face','H8: crop256, denoise0.38','H9: crop320, denoise0.38']
def comparison(name,box,size):
    w,h=size
    canvas=Image.new('RGB',(w*3+60,h+60),'#222222')
    draw=ImageDraw.Draw(canvas)
    for i,(im,label) in enumerate(zip(images,labels)):
        x=15+i*(w+15)
        draw.text((x,12),label,fill='white')
        canvas.paste(im.crop(box).resize(size,Image.Resampling.NEAREST),(x,45))
    canvas.save(root/name)
comparison('run-h9-vs-h8-h6-face-crops.png',(252,342,320,414),(300,320))
comparison('run-h9-vs-h8-h6-full-frames.png',(0,0,768,768),(768,768))
comparison('run-h9-vs-h8-h6-seam-region.png',(112,200,464,552),(704,704))
a=np.asarray(images[0]).astype(np.int16); b=np.asarray(images[2]).astype(np.int16)
outside=np.ones((768,768),dtype=bool); outside[216:536,128:448]=False
r['outsideCropChangedPixelsVsH6']=int(np.count_nonzero(np.any(a!=b,axis=2)&outside))
r['executedGraphMatchesSavedAndPng']=True
r['comparisonPaths']=[str(q) for q in root.glob('run-h9-vs-h8-h6-*.png')]
r['faceComparisonPendingVisualCrop']=False
p.write_text(json.dumps(r,indent=2))
print(json.dumps({k:r.get(k) for k in ['status','elapsed','promptId','savedFilename','outputDimensions','idleVramMiB','peakVramMiB','idleToPeakDeltaMiB','samplingProgressLines','cachedNodes','castWarningPresent','abortSignals','outsideCropChangedPixelsVsH6']},indent=2))
