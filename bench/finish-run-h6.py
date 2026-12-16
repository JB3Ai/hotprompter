import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument('--face-box', nargs=4, type=int)
parser.add_argument('--leg-box', nargs=4, type=int)
args = parser.parse_args()
root = Path(__file__).resolve().parent
record_path = root / 'run-h6-20261215.json'
record = json.loads(record_path.read_text())
assert record['status'] == 'complete'
output = Image.open(record['savedPath'])
assert output.size == (768, 768), 'Wrong dimensions: stop before quality judgement'
graph = json.loads((root / 'graph-runH6.json').read_text())
history = json.loads((root / 'run-h6-20261215-history.json').read_text())[record['promptId']]
assert graph == history['prompt'][2] == json.loads(output.info['prompt'])
previous = json.loads((root / 'run-h5-20261213.json').read_text())
h5 = Image.open(previous['savedPath']).convert('RGB')
h6 = output.convert('RGB')

def comparison(name, boxes, size):
    width, height = size
    canvas = Image.new('RGB', (width * 2 + 45, height + 60), '#222222')
    draw = ImageDraw.Draw(canvas)
    draw.text((15, 12), 'H5: 512 base -> 768; denoise 0.32', fill='white')
    draw.text((width + 30, 12), 'H6: 640 base -> 768; denoise 0.32', fill='white')
    for source, box, x in [(h5, boxes[0], 15), (h6, boxes[1], width + 30)]:
        canvas.paste(source.crop(box).resize(size, Image.Resampling.NEAREST), (x, 45))
    canvas.save(root / name)

comparison('run-h6-vs-h5-full-frames.png', [(0, 0, 768, 768)] * 2, (768, 768))
if args.face_box:
    comparison('run-h6-vs-h5-face-crops.png', [(325, 350, 393, 422), args.face_box], (300, 320))
    record['faceCropBoxes'] = {'H5': [325, 350, 393, 422], 'H6': args.face_box}
if args.leg_box:
    comparison('run-h6-vs-h5-leg-crops.png', [(300, 440, 470, 705), args.leg_box], (340, 530))
    record['legCropBoxes'] = {'H5': [300, 440, 470, 705], 'H6': args.leg_box}
record['executedGraphMatchesSavedAndPng'] = True
record['comparisonPaths'] = [str(path) for path in root.glob('run-h6-vs-h5-*.png')]
record_path.write_text(json.dumps(record, indent=2))
print(json.dumps({key: record.get(key) for key in ['promptId', 'status', 'elapsed', 'idleVramMiB', 'peakVramMiB', 'idleToPeakDeltaMiB', 'samplingProgressLines', 'cachedNodes', 'basePassCached', 'outputDimensions', 'pixelStatistics', 'savedFilename', 'abortSignals', 'castWarningPresent']}, indent=2))
