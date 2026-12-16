import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent
record_path = root / 'run-h7-20261215.json'
record = json.loads(record_path.read_text())
assert record['status'] == 'complete'
output = Image.open(record['savedPath'])
assert output.size == (768, 768), 'Wrong dimensions: stop before quality judgement'
graph = json.loads((root / 'graph-runH7.json').read_text())
history = json.loads((root / 'run-h7-20261215-history.json').read_text())[record['promptId']]
assert graph == history['prompt'][2] == json.loads(output.info['prompt'])
previous = json.loads((root / 'run-h6-20261215.json').read_text())
h6 = Image.open(previous['savedPath']).convert('RGB')
h7 = output.convert('RGB')

def comparison(name, box, size):
    width, height = size
    canvas = Image.new('RGB', (width * 2 + 45, height + 60), '#222222')
    draw = ImageDraw.Draw(canvas)
    draw.text((15, 12), 'H6: whole-image passes only', fill='white')
    draw.text((width + 30, 12), 'H7: crop refine 0.45; feather 16px', fill='white')
    for source, x in [(h6, 15), (h7, width + 30)]:
        canvas.paste(source.crop(box).resize(size, Image.Resampling.NEAREST), (x, 45))
    canvas.save(root / name)

comparison('run-h7-vs-h6-full-frames.png', (0,0,768,768), (768,768))
comparison('run-h7-vs-h6-face-crops.png', (252,342,320,414), (300,320))
comparison('run-h7-vs-h6-seam-region.png', (144,232,432,520), (576,576))
comparison('run-h7-vs-h6-crop-region.png', (160,248,416,504), (512,512))
a = np.asarray(h6).astype(np.int16)
b = np.asarray(h7).astype(np.int16)
outside = np.ones((768,768), dtype=bool)
outside[248:504,160:416] = False
diff = np.abs(a-b)
record['differenceVsPreservedH6'] = {
    'outsideCropChangedPixels': int(np.count_nonzero(np.any(diff != 0, axis=2) & outside)),
    'outsideCropTotalPixels': int(outside.sum()),
    'outsideCropMeanAbsoluteChannelDifference': float(diff[outside].mean()),
    'cropMeanAbsoluteChannelDifference': float(diff[248:504,160:416].mean()),
    'note': 'Comparison to saved H6; if node 8 reran, differences outside the crop can come from rerendering and are not proof of compositing spill.'}
record['executedGraphMatchesSavedAndPng'] = True
record['cropSamplerCached'] = '17' in record['cachedNodes']
record['wholeImageRefineCached'] = '11' in record['cachedNodes']
record['finalBaseDecodeCached'] = '8' in record['cachedNodes']
record['comparisonPaths'] = [str(path) for path in root.glob('run-h7-vs-h6-*.png')]
record_path.write_text(json.dumps(record, indent=2))
keys = ['promptId','status','elapsed','idleVramMiB','peakVramMiB','idleToPeakDeltaMiB','samplingProgressLines','cachedNodes','basePassCached','wholeImageRefineCached','finalBaseDecodeCached','outputDimensions','pixelStatistics','savedFilename','abortSignals','castWarningPresent','differenceVsPreservedH6']
print(json.dumps({key:record.get(key) for key in keys}, indent=2))
