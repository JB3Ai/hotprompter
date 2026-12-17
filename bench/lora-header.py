import json,struct
from pathlib import Path
r=json.loads(Path('bench/lora-download.json').read_text());p=Path(r['path'])
with p.open('rb') as f:
 size=struct.unpack('<Q',f.read(8))[0];assert size<16*1024*1024;header=json.loads(f.read(size))
keys=[k for k in header if k!='__metadata__'];summary={'headerBytes':size,'tensorCount':len(keys),'up':sum('lora_up' in k for k in keys),'down':sum('lora_down' in k for k in keys),'diff':sum(k.endswith('.diff') for k in keys),'metadata':header.get('__metadata__',{})};Path('bench/lora-header-summary.json').write_text(json.dumps(summary,indent=2));print(json.dumps({k:v for k,v in summary.items() if k!='metadata'}))
