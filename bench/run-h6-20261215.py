"""One direct Run H6 submission; no retries. Records survive stopped tracking."""
import datetime as dt
import json
import re
import subprocess
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BASE = 'http://127.0.0.1:8188'
RECORD = ROOT / 'run-h6-20261215.json'
LOG = ROOT / 'run-h4-engine.err.log'
FLAGS = getattr(subprocess, 'CREATE_NO_WINDOW', 0)

def http(path, body=None, timeout=10):
    request = urllib.request.Request(BASE + path, data=None if body is None else json.dumps(body).encode(),
                                     headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read().decode('utf-8')
            return response.status, json.loads(raw) if raw else {}, raw
    except urllib.error.HTTPError as error:
        raw = error.read().decode('utf-8', errors='replace')
        return error.code, json.loads(raw), raw

def save(path, value):
    path.write_text(json.dumps(value, indent=2), encoding='utf-8')

def persist():
    temporary = RECORD.with_suffix('.tmp')
    save(temporary, record)
    temporary.replace(RECORD)

if RECORD.exists(): raise SystemExit('Run H6 record exists: refusing resubmission.')
_, stats, _ = http('/system_stats')
argv = stats['system']['argv']
for flag, expected in [('--lowvram', True), ('--cpu', False), ('--fp32-vae', True)]:
    print(f'{flag} present: {flag in argv}; expected {expected}', flush=True)
    if (flag in argv) != expected: raise SystemExit('Profile mismatch; no submission.')
assert argv[argv.index('--reserve-vram') + 1] == '0.2'
_, queue, _ = http('/queue')
if queue.get('queue_running') or queue.get('queue_pending'): raise SystemExit('Queue not empty; no submission.')
graph = json.loads((ROOT / 'graph-runH6.json').read_text())
reference = json.loads((ROOT / 'graph-runF.json').read_text(encoding='utf-8-sig'))
assert all(graph[str(i)] == reference[str(i)] for i in [1,2,3,4,6,7])
assert graph['10']['class_type'] == 'ImageScale'
assert graph['10']['inputs'] == {'image': ['12', 0], 'upscale_method': 'lanczos', 'width': 768, 'height': 768, 'crop': 'disabled'}
assert graph['12'] == {'class_type': 'VAEDecode', 'inputs': {'samples': ['7', 0], 'vae': ['3', 0]}}
assert graph['13'] == {'class_type': 'VAEEncode', 'inputs': {'pixels': ['10', 0], 'vae': ['3', 0]}}
assert graph['11']['inputs']['latent_image'] == ['13', 0]
assert graph['11']['inputs']['denoise'] == 0.32
assert graph['8']['class_type'] == 'VAEDecodeTiled' and graph['8']['inputs']['samples'] == ['11', 0]
assert graph['9']['inputs']['images'] == ['8', 0] and graph['9']['inputs']['filename_prefix'] == 'HOTPROMPTER_runH6'
assert graph['5']['inputs']['width'] == graph['5']['inputs']['height'] == 640
assert 640 // 16 == 40
prior = json.loads((ROOT / 'graph-runH5.json').read_text())
comparison = json.loads(json.dumps(graph))
comparison['5'] = prior['5']
comparison['9'] = prior['9']
assert comparison == prior, 'Unexpected H5-to-H6 change'
print('H6 graph assertions: ALL PASS', flush=True)
print(json.dumps({k: graph[k] for k in ['5','8','9','10','11','12','13']}, indent=2), flush=True)
_, info, _ = http('/object_info', timeout=20)
for node in graph.values():
    if node['class_type'] not in info: raise SystemExit('Missing node: ' + node['class_type'])
for node_id, field in [('1', 'unet_name'), ('2', 'clip_name'), ('3', 'vae_name')]:
    node = graph[node_id]
    combo = info[node['class_type']]['input']['required'][field]
    choices = combo[0] if isinstance(combo[0], list) else combo[1].get('options', []) if combo[0] == 'COMBO' else combo
    if node['inputs'][field] not in choices: raise SystemExit('Missing loader asset: ' + node['inputs'][field])
request = {'prompt': graph, 'client_id': str(uuid.uuid4())}
save(ROOT / 'run-h6-20261215-request.json', request)
offset = LOG.stat().st_size
idle_raw = subprocess.check_output(['nvidia-smi', '--query-gpu=memory.used', '--format=csv,noheader,nounits'],
                                   text=True, creationflags=FLAGS)
(ROOT / 'run-h6-20261215-idle.txt').write_text(idle_raw)
idle = int(idle_raw.strip().splitlines()[0])
print(f'Idle VRAM immediately before submit: {idle} MiB', flush=True)
record = {'label': 'gpu-image-space-refine-768-H6-20261215', 'measurement': 'direct submission; app builder bypassed',
          'graphSource': 'bench/graph-runH5.json; only node 5 base 512 to 640 and prefix changed; denoise 0.32, target 768 unchanged; no restart',
          'graphPath': str(ROOT / 'graph-runH6.json'), 'profileArgv': argv,
          'restart': json.loads((ROOT / 'run-h4-restart.json').read_text(encoding='utf-8-sig')),
          'consoleSource': str(LOG), 'idleVramMiB': idle, 'idleScope': 'whole GPU immediately before submission',
          'startedAt': dt.datetime.now(dt.timezone.utc).isoformat(), 'status': 'not-submitted', 'promptId': None,
          'deadlineSeconds': 10800, 'pollIntervalSeconds': 5, 'vramIntervalSeconds': 5,
          'staleHotprompterMetadata': False, 'abortSignals': []}
persist()
trace = (ROOT / 'run-h6-20261215-vram.txt').open('w')
trace_error = (ROOT / 'run-h6-20261215-vram-errors.txt').open('w')
monitor = subprocess.Popen(['nvidia-smi', '--query-gpu=memory.used', '--format=csv,noheader,nounits', '-l', '5'],
                           stdout=trace, stderr=trace_error, creationflags=FLAGS)
start = time.monotonic()
last_report = start
entry = None
console = ''
try:
    record['status'] = 'submitting'
    persist()
    try:
        code, response, raw = http('/prompt', request, timeout=30)
        (ROOT / 'run-h6-20261215-response.txt').write_text(raw)
        record.update(submissionHttpStatus=code, submissionResponse=response)
    except Exception as error:
        record.update(status='acceptance-unknown', error=str(error))
        raise RuntimeError('POST failed: acceptance UNKNOWN; do not resubmit.') from error
    prompt_id = response.get('prompt_id')
    if code != 200 or not prompt_id:
        record['status'] = 'rejected' if code >= 400 else 'acceptance-unknown'
        raise RuntimeError('No accepted prompt ID: ' + raw)
    record.update(promptId=prompt_id, status='running')
    persist()
    print('Run H6 accepted: ' + prompt_id, flush=True)
    while time.monotonic() - start < 10800:
        time.sleep(5)
        with LOG.open('rb') as stream:
            stream.seek(offset)
            console = stream.read().decode('utf-8', errors='replace')
        signals = [line for line in console.splitlines() if re.search(r'OutOfMemoryError|out of memory|falling back|fallback to cpu|running on cpu', line, re.I)]
        if signals:
            record.update(status='aborted-signal', abortSignals=signals)
            _, queue, _ = http('/queue')
            if any(item[1] == prompt_id for item in queue.get('queue_running', [])): http('/interrupt', {})
            elif any(item[1] == prompt_id for item in queue.get('queue_pending', [])): http('/queue', {'delete': [prompt_id]})
            print('ABORT: ' + '\n'.join(signals), flush=True)
            break
        try:
            code, history, _ = http('/history/' + prompt_id)
            if code != 200: raise RuntimeError(f'History HTTP {code}')
        except Exception as error:
            record.update(status='tracking-stopped', error=str(error))
            break
        entry = history.get(prompt_id)
        if entry:
            state = entry.get('status', {})
            if state.get('completed') and state.get('status_str') == 'success':
                record['status'] = 'complete'
                break
            if state.get('status_str') == 'error':
                record['status'] = 'error'
                break
        if time.monotonic() - last_report >= 30:
            record['timeObservedSeconds'] = time.monotonic() - start
            persist()
            progress = re.findall(r'\d+%\|[^\r\n]+', console)
            print(f"Run H6: {record['timeObservedSeconds']:.1f}s; " + (progress[-1] if progress else 'loading'), flush=True)
            last_report = time.monotonic()
    else: record['status'] = 'tracking-stopped'
except Exception as error:
    record['error'] = str(error)
    if record['status'] not in ['acceptance-unknown', 'rejected']: record['status'] = 'tracking-stopped'
finally:
    monitor.terminate()
    try: monitor.wait(timeout=5)
    except subprocess.TimeoutExpired: monitor.kill(); monitor.wait()
    trace.close(); trace_error.close()
    record['elapsed'] = time.monotonic() - start
    record['elapsedLabel'] = 'end-to-end wall time' if record['status'] == 'complete' else 'time observed'
    values = [int(line) for line in (ROOT / 'run-h6-20261215-vram.txt').read_text().splitlines() if line.strip().isdigit()]
    record['peakVramMiB'] = max(values) if values else None
    record['idleToPeakDeltaMiB'] = max(values) - idle if values else None
    with LOG.open('rb') as stream:
        stream.seek(offset)
        console = stream.read().decode('utf-8', errors='replace')
    (ROOT / 'run-h6-20261215-console.txt').write_text(console, encoding='utf-8')
    record['partialLoadingLines'] = [line for line in console.splitlines() if re.search('loaded partially|offloaded', line, re.I)]
    record['castWarningPresent'] = 'invalid value encountered in cast' in console
    record['samplingProgressLines'] = re.findall(r'100%\|[^\r\n]+', console)
    record['samplingSecondsPerIteration'] = re.findall(r'([0-9.]+)s/it', '\n'.join(record['samplingProgressLines']))
    if entry is None and record.get('promptId'):
        try:
            _, final_history, _ = http('/history/' + record['promptId'])
            entry = final_history.get(record['promptId'])
        except Exception as error:
            record['finalHistoryError'] = str(error)
    if entry:
        save(ROOT / 'run-h6-20261215-history.json', {record['promptId']: entry})
        record['messages'] = entry.get('status', {}).get('messages', [])
        images = [image for output in entry.get('outputs', {}).values() for image in output.get('images', [])]
        if images:
            image = images[0]
            destination = Path('C:/Users/OB1JB/Desktop/SERVER_DUMPBOX/COMFIUI OUTPUT') / image.get('subfolder', '') / image['filename']
            record.update(savedFilename=image['filename'], savedPath=str(destination))
            try:
                import numpy as np
                from PIL import Image, ImageStat
                output_image = Image.open(destination).convert('RGB')
                record['outputDimensions'] = list(output_image.size)
                record['mechanismClosed'] = output_image.size == (768, 768)
                persist()
                if not record['mechanismClosed']:
                    record['status'] = 'dimension-mismatch'
                    raise RuntimeError('Output is not 768x768; stop before quality or denoise judgement.')
                pixels = np.asarray(output_image)
                record['pixelStatistics'] = {'min': pixels.min(axis=(0, 1)).tolist(), 'max': pixels.max(axis=(0, 1)).tolist(),
                    'mean': pixels.mean(axis=(0, 1)).tolist(), 'nonzeroPixels': int(np.count_nonzero(np.any(pixels != 0, axis=2)))}
                old = json.loads((ROOT / 'gpu-512-cfg25-negative.json').read_text(encoding='utf-8-sig'))
                baseline_path = destination.parent / old['savedFilename']
                if not baseline_path.exists():
                    record['runFOriginalMissing'] = str(baseline_path)
                    record['runFComparisonSource'] = 'bench/run-f-vs-c-crops.png preserved display crop'
                    persist()
                record['faceComparisonPendingVisualCrop'] = True
                record['runFComparisonSource'] = 'bench/run-f-vs-c-crops.png preserved Run F crop'
                record['cachedNodes'] = [node for event, payload in record['messages'] if event == 'execution_cached' for node in payload.get('nodes', [])]
                record['basePassCached'] = '7' in record['cachedNodes']
            except Exception as error: record['postprocessingError'] = str(error)
    persist()
    print(json.dumps(record, indent=2), flush=True)
