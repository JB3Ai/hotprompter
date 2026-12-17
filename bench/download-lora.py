import hashlib,json,time,urllib.request
from pathlib import Path
metadata=json.loads(Path('bench/lora-candidate.json').read_text());item=metadata['files'][0];name=Path(item['rfilename']).name
root=Path(r'D:\ComfyUI-GGUF\ComfyUI\models\loras').resolve();target=(root/name).resolve();assert target.parent==root
url=f"https://huggingface.co/{metadata['repo']}/resolve/{metadata['revision']}/{item['rfilename']}?download=true"
record={'source':metadata['card'],'revision':metadata['revision'],'url':url,'path':str(target),'expectedBytes':item['size'],'expectedSha256':item['lfs']['sha256'],'license':'qwen-research','status':'starting'}
def save():Path('bench/lora-download.json').write_text(json.dumps(record,indent=2))
save();started=time.monotonic()
if target.exists():
    digest=hashlib.file_digest(target.open('rb'),'sha256').hexdigest();assert digest==item['lfs']['sha256'],'Existing file differs; left untouched'
    record.update(status='existing-verified',sha256=digest,bytes=target.stat().st_size)
else:
    temporary=target.with_suffix(target.suffix+'.partial');assert not temporary.exists(),'Partial file already exists; inspect before proceeding'
    digest=hashlib.sha256();count=0
    with urllib.request.urlopen(url,timeout=30) as response,temporary.open('xb') as output:
        while True:
            chunk=response.read(1024*1024)
            if not chunk:break
            count+=len(chunk);assert count<=item['size'],'Unexpected download size';digest.update(chunk);output.write(chunk)
            if time.monotonic()-started>600:raise TimeoutError('Download exceeded ten minutes')
    assert count==item['size'];assert digest.hexdigest()==item['lfs']['sha256'];temporary.rename(target)
    record.update(status='downloaded-verified',sha256=digest.hexdigest(),bytes=count)
record['elapsed']=time.monotonic()-started;save();print(json.dumps(record,indent=2))
