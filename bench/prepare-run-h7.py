import copy
import json
from pathlib import Path

root = Path(__file__).resolve().parent
label = 'run-h7-20261215'
assert not (root / (label + '.json')).exists(), 'Existing run; do not resubmit'
old = json.loads((root / 'graph-runH6.json').read_text())
g = copy.deepcopy(old)
x, y = 160, 248
assert 0 <= x <= 512 and 0 <= y <= 512
assert 256 % 16 == 512 % 16 == 0
assert not set(map(str, range(14, 23))) & set(g)
g['14'] = {'class_type': 'ImageCrop', 'inputs': {'image': ['8', 0], 'width': 256, 'height': 256, 'x': x, 'y': y}}
g['15'] = {'class_type': 'ImageScale', 'inputs': {'image': ['14', 0], 'upscale_method': 'lanczos', 'width': 512, 'height': 512, 'crop': 'disabled'}}
g['16'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['15', 0], 'vae': ['3', 0]}}
sampler = {key: copy.deepcopy(g['7']['inputs'][key]) for key in ['model', 'positive', 'negative']}
sampler.update(latent_image=['16', 0], seed=12345, steps=10, cfg=2.5, sampler_name='euler', scheduler='simple', denoise=0.45)
g['17'] = {'class_type': 'KSampler', 'inputs': sampler}
g['18'] = {'class_type': 'VAEDecode', 'inputs': {'samples': ['17', 0], 'vae': ['3', 0]}}
g['19'] = {'class_type': 'ImageScale', 'inputs': {'image': ['18', 0], 'upscale_method': 'lanczos', 'width': 256, 'height': 256, 'crop': 'disabled'}}
g['20'] = {'class_type': 'SolidMask', 'inputs': {'value': 1.0, 'width': 256, 'height': 256}}
g['21'] = {'class_type': 'FeatherMask', 'inputs': {'mask': ['20', 0], 'left': 16, 'top': 16, 'right': 16, 'bottom': 16}}
g['22'] = {'class_type': 'ImageCompositeMasked', 'inputs': {'destination': ['8', 0], 'source': ['19', 0], 'x': x, 'y': y, 'resize_source': False, 'mask': ['21', 0]}}
g['9']['inputs'].update(images=['22', 0], filename_prefix='HOTPROMPTER_runH7')
assert all(g[k] == v for k, v in old.items() if k != '9')
assert all(g['17']['inputs'][k] == g['7']['inputs'][k] for k in ['model', 'positive', 'negative'])
(root / 'graph-runH7.json').write_text(json.dumps(g, indent=2))
diff = [{'path': '9.inputs.images', 'before': ['8', 0], 'after': ['22', 0]}, {'path': '9.inputs.filename_prefix', 'before': 'HOTPROMPTER_runH6', 'after': 'HOTPROMPTER_runH7'}]
diff += [{'path': k, 'before': None, 'after': g[k]} for k in map(str, range(14, 23))]
(root / (label + '-changed-keys.json')).write_text(json.dumps(diff, indent=2))
print('H7 crop x=160 y=248 size=256; graph assertions ALL PASS')
print(json.dumps(diff, indent=2))
source = (root / 'run-h6-20261215.py').read_text().replace('run-h6-20261215', label).replace('graph-runH6.json', 'graph-runH7.json').replace('HOTPROMPTER_runH6', 'HOTPROMPTER_runH7').replace('Run H6', 'Run H7').replace('H6-20261215', 'H7-20261215')
start = source.index("reference = json.loads(")
end = source.index("_, info, _ = http('/object_info'", start)
assertions = '''prior = json.loads((ROOT / 'graph-runH6.json').read_text())
assert all(graph[k] == v for k, v in prior.items() if k != '9')
assert graph['14']['inputs'] == {'image': ['8',0], 'width':256, 'height':256, 'x':160, 'y':248}
assert graph['15']['inputs']['width'] == graph['15']['inputs']['height'] == 512
assert graph['19']['inputs']['width'] == graph['19']['inputs']['height'] == 256
assert 256 % 16 == 512 % 16 == 0
assert graph['9']['inputs']['images'] == ['22',0]
assert graph['9']['inputs']['filename_prefix'] == 'HOTPROMPTER_runH7'
assert graph['22']['inputs']['destination'] == ['8',0]
assert graph['22']['inputs']['source'] == ['19',0]
assert graph['22']['inputs']['mask'] == ['21',0]
assert graph['20']['class_type'] == 'SolidMask' and graph['21']['class_type'] == 'FeatherMask'
assert graph['17']['inputs']['denoise'] == 0.45
assert all(graph['17']['inputs'][key] == graph['7']['inputs'][key] for key in ['model','positive','negative'])
print('H7 assertions ALL PASS; crop x=160 y=248; 16px feathered MASK; node 9 -> 22, destination 8; sampler conditioning unchanged', flush=True)
'''
source = source[:start] + assertions + source[end:]
anchor = "request = {'prompt': graph, 'client_id': str(uuid.uuid4())}"
validation = '''for node_id, node in graph.items():
    schema = info[node['class_type']]
    required = schema['input'].get('required', {})
    missing = {key for key, spec in required.items() if key not in node['inputs'] and not (spec[0] == 'COMFY_AUTOGROW_V3' and spec[1].get('template', {}).get('min') == 0)}
    assert not missing, f'Missing inputs at node {node_id}: {missing}'
    fields = {**required, **schema['input'].get('optional', {})}
    for key, value in node['inputs'].items():
        if isinstance(value, list) and len(value) == 2 and isinstance(value[0], str) and isinstance(value[1], int):
            actual = info[graph[value[0]]['class_type']]['output'][value[1]]
            expected = fields[key][0]
            assert actual == expected or expected == '*', f'Type mismatch {node_id}.{key}: {actual} -> {expected}'
print('Live required-input and link-type validation ALL PASS', flush=True)
'''
source = source.replace(anchor, validation + anchor)
source = source.replace('bench/graph-runH5.json; only node 5 base 512 to 640 and prefix changed; denoise 0.32, target 768 unchanged; no restart', 'bench/graph-runH6.json; append crop x160 y248 256->512 refine0.45 ->256; corrected SolidMask/FeatherMask16 instead of invalid IMAGE mask; no restart')
source = source.replace("'staleHotprompterMetadata': False, 'abortSignals': []", "'staleHotprompterMetadata': False, 'abortSignals': [], 'cropBox': [160,248,416,504], 'maskCorrection': 'SolidMask -> FeatherMask, 16px all edges; EmptyImage/ImageBlur outputs IMAGE, not MASK; constant white blur cannot feather', 'scaleCropMode': 'disabled explicitly supplied to required ImageScale inputs'")
(root / (label + '.py')).write_text(source)
