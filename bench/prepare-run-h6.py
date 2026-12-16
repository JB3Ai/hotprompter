import copy
import json
from pathlib import Path

root = Path(__file__).resolve().parent
label = 'run-h6-20261215'
assert not (root / (label + '.json')).exists(), 'Existing run; do not resubmit'
old = json.loads((root / 'graph-runH5.json').read_text())
graph = copy.deepcopy(old)
assert old['5']['class_type'] == 'EmptyLatentImage'
assert old['5']['inputs']['width'] == old['5']['inputs']['height'] == 512
graph['5']['inputs']['width'] = graph['5']['inputs']['height'] = 640
graph['9']['inputs']['filename_prefix'] = 'HOTPROMPTER_runH6'
assert 640 // 16 == 40 and 640 % 16 == 0
assert graph['10'] == {'class_type': 'ImageScale', 'inputs': {'image': ['12', 0], 'upscale_method': 'lanczos', 'width': 768, 'height': 768, 'crop': 'disabled'}}
assert graph['12'] == {'class_type': 'VAEDecode', 'inputs': {'samples': ['7', 0], 'vae': ['3', 0]}}
assert graph['13'] == {'class_type': 'VAEEncode', 'inputs': {'pixels': ['10', 0], 'vae': ['3', 0]}}
assert graph['11']['inputs']['latent_image'] == ['13', 0]
assert graph['11']['inputs']['denoise'] == 0.32
check = copy.deepcopy(graph)
check['5'] = old['5']
check['9'] = old['9']
assert check == old, 'Unexpected graph changes'
(root / 'graph-runH6.json').write_text(json.dumps(graph, indent=2))
diff = [{'path': '5.inputs.' + key, 'before': 512, 'after': 640} for key in ['width', 'height']]
diff.append({'path': '9.inputs.filename_prefix', 'before': old['9']['inputs']['filename_prefix'], 'after': 'HOTPROMPTER_runH6'})
(root / (label + '-changed-keys.json')).write_text(json.dumps(diff, indent=2))
print('H6 assertions ALL PASS: 640 / 16 = 40 latent; ImageScale lanczos 768; refine latent [13,0]; denoise 0.32')
print(json.dumps(diff, indent=2))
source = (root / 'run-h5-20261213.py').read_text()
source = source.replace('run-h5-20261213', label).replace('graph-runH5.json', 'graph-runH6.json').replace('HOTPROMPTER_runH5', 'HOTPROMPTER_runH6').replace('Run H5', 'Run H6').replace('H5 graph assertions', 'H6 graph assertions').replace('H5-20261213', 'H6-20261215')
source = source.replace("assert all(graph[str(i)] == reference[str(i)] for i in range(1, 8))", "assert all(graph[str(i)] == reference[str(i)] for i in [1,2,3,4,6,7])")
source = source.replace("assert graph['5']['inputs']['width'] == graph['5']['inputs']['height'] == 512", "assert graph['5']['inputs']['width'] == graph['5']['inputs']['height'] == 640\nassert 640 // 16 == 40\nprior = json.loads((ROOT / 'graph-runH5.json').read_text())\ncomparison = json.loads(json.dumps(graph))\ncomparison['5'] = prior['5']\ncomparison['9'] = prior['9']\nassert comparison == prior, 'Unexpected H5-to-H6 change'")
source = source.replace('bench/graph-runH4.json; only refine denoise 0.4 to 0.32 and output prefix changed; no restart', 'bench/graph-runH5.json; only node 5 base 512 to 640 and prefix changed; denoise 0.32, target 768 unchanged; no restart')
(root / (label + '.py')).write_text(source)
