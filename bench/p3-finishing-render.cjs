const fs=require('node:fs');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('../.runtime/browser-tools/node_modules/playwright');
const file='bench/p3-finishing-render.json';
if(fs.existsSync(file))throw Error('Record exists; do not resubmit');
const record={status:'preflight',errors:[],peakVramMiB:null,promptId:null};
const save=()=>fs.writeFileSync(file,JSON.stringify(record,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const gpu=()=>Number(execFileSync('nvidia-smi',['--query-gpu=memory.used','--format=csv,noheader,nounits'],{encoding:'utf8',windowsHide:true}).trim().split('\n')[0]);
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:1500,height:1100}});
 page.on('pageerror',e=>record.errors.push(e.message));
 try{
  const tabTo=async locator=>{for(let i=0;i<500;i++){if(await locator.evaluate(el=>el===document.activeElement))return;await page.keyboard.press('Tab')}throw Error('Keyboard focus target unreachable')};
  const activate=async locator=>{await tabTo(locator);await page.keyboard.press('Space')};
  await page.goto('http://127.0.0.1:3002',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Object.keys(document.querySelector('input[type="checkbox"]')??{}).some(k=>k.startsWith('__reactProps')));
  await activate(page.getByRole('checkbox',{name:'I confirm I am 18 years or older.'}));
  await page.getByLabel('Long edge',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Seed',{exact:true}).inputValue(),'');
  assert(await page.locator('#negative-prompt').isDisabled());
  assert.equal(await page.getByText('Generation profile',{exact:true}).count(),0);
  assert.equal(await page.getByRole('button',{name:'Copy',exact:true}).count(),1);
  assert.equal(await page.locator('[data-group="Explicit (18+)"] fieldset[aria-disabled="true"]').count(),6);
  assert.equal(await page.getByRole('button',{name:'Randomise Explicit (18+)',exact:true}).isDisabled(),true);
  const subject=()=>page.locator('#prompt-persona').inputValue();const age=()=>page.locator('#prompt-age').inputValue();
  const before=[await subject(),await age()];
  for(const group of ['Look & Camera','Scene & Theme'])await activate(page.getByRole('button',{name:'Randomise '+group,exact:true}));
  assert.deepEqual([await subject(),await age()],before);
  await activate(page.getByRole('button',{name:'Pin all Subject',exact:true}));
  assert(await page.getByRole('button',{name:'Randomise Subject',exact:true}).isDisabled());
  await activate(page.getByRole('button',{name:'Pin all Subject',exact:true}));
  await activate(page.getByRole('button',{name:'Randomise Subject',exact:true}));
  assert.notEqual(await age(),'');
  const longEdge=page.getByLabel('Long edge',{exact:true});await tabTo(longEdge);await page.keyboard.press('End');await page.keyboard.press('Tab');
  assert.equal(await longEdge.inputValue(),'1024');
  const ratios=page.getByRole('button',{name:/^Aspect ratio /});assert.equal(await ratios.count(),7);
  assert.equal(await ratios.evaluateAll(nodes=>nodes.filter(n=>n.disabled).length),5);
  assert(await page.getByRole('button',{name:'Aspect ratio 16:9',exact:true}).isEnabled());
  assert(await page.getByRole('button',{name:'Aspect ratio 9:16',exact:true}).isEnabled());
  await activate(page.getByRole('button',{name:'Aspect ratio 16:9',exact:true}));
  await tabTo(longEdge);await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.keyboard.press('Tab');
  assert.equal(await longEdge.inputValue(),'640');
  await activate(page.getByRole('button',{name:'Aspect ratio 3:4',exact:true}));
  const stepsInput=page.getByLabel('Steps',{exact:true});await tabTo(stepsInput);await page.keyboard.press('Control+a');await page.keyboard.type('20');await page.keyboard.press('Tab');
  const prompt=page.locator('#active-prompt');await tabTo(prompt);await page.keyboard.press('Control+a');await page.keyboard.type('an adult 35-year-old gardener outside a stone cottage at dusk, overcast light, 35mm');await page.keyboard.press('Tab');
  await activate(page.getByLabel(/Finishing pass/));
  const seedInput=page.getByLabel('Seed',{exact:true});await tabTo(seedInput);await page.keyboard.press('Control+a');await page.keyboard.type('217773220');await page.keyboard.press('Tab');
  assert.equal(await page.getByLabel(/Finishing pass/).isChecked(),true);
  for(const [width,height,label] of [[1500,1100,'desktop'],[1000,1100,'tablet'],[390,844,'mobile']]){
   await page.setViewportSize({width,height});await page.screenshot({path:'bench/p3-finishing-'+label+'.png',fullPage:true});
   const columns=await page.locator('.control-groups').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
   assert.equal(columns,width>=1280?3:width>=768?2:1);
  }
  await page.setViewportSize({width:1500,height:1100});
  const button=page.getByRole('button',{name:'Generate image',exact:true});
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Generate image'&&!b.disabled),null,{timeout:120000});
  await page.screenshot({path:'bench/p3-finishing-configured.png',fullPage:true});
  record.keyboardOnly=true;record.acceptanceChecks='separate defaults, negative disabled, six explicit fields, unique Copy, group dice boundaries, state pin-all, 5/2 disabled ratios, desktop/tablet/mobile grids';
  const queue=await (await fetch('http://127.0.0.1:8188/queue')).json();
  assert(!queue.queue_running.length&&!queue.queue_pending.length);
  record.idleVramMiB=gpu();record.peakVramMiB=record.idleVramMiB;
  const log='bench/stage1-engine-engine.err.log';const offset=fs.statSync(log).size;
  record.startedAt=new Date().toISOString();const start=Date.now();record.status='submitting';save();
  const responsePromise=page.waitForResponse(r=>r.url().endsWith('/api/generate-image')&&r.request().method()==='POST',{timeout:60000});
  await tabTo(button);await page.keyboard.press('Enter');
  const response=await responsePromise;record.request=response.request().postDataJSON();record.response=await response.json();
  record.promptId=record.response.promptId;
  if(!response.ok()||!record.promptId)throw Error('Submission rejected or acceptance unknown: '+JSON.stringify(record.response));
  assert.equal(record.request.width,480);assert.equal(record.request.longEdge,640);assert.equal(record.request.aspectRatio,'3:4');assert.equal(record.request.finishing,true);assert.equal(record.request.steps,20);assert.equal(record.request.sampler,'euler');assert.equal(record.request.scheduler,'simple');
  record.status='running';save();console.log('Finishing UI render accepted: '+record.promptId);
  while(Date.now()-start<10800000){
   await sleep(5000);record.elapsed=(Date.now()-start)/1000;const currentVram=gpu();record.peakVramMiB=Math.max(record.peakVramMiB,currentVram);fs.appendFileSync('bench/p3-finishing-vram.txt',new Date().toISOString()+' '+currentVram+'\n');
   const consoleText=fs.readFileSync(log).subarray(offset).toString();
   const signals=consoleText.split(/\r?\n/).filter(line=>/OutOfMemoryError|out of memory|falling back|fallback to cpu|running on cpu/i.test(line));
   if(signals.length){record.status='aborted-signal';record.abortSignals=signals;const q=await(await fetch('http://127.0.0.1:8188/queue')).json();if(q.queue_running.some(item=>item[1]===record.promptId))await fetch('http://127.0.0.1:8188/interrupt',{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});break;}
   const history=await(await fetch('http://127.0.0.1:8188/history/'+record.promptId)).json();const entry=history[record.promptId];
   if(entry){fs.writeFileSync('bench/p3-finishing-history.json',JSON.stringify(entry,null,2));
    if(entry.status.status_str==='error'){record.status='error';record.messages=entry.status.messages;break;}
    if(entry.status.completed){record.status='complete';record.graph=entry.prompt[2];record.messages=entry.status.messages;record.images=Object.values(entry.outputs).flatMap(o=>o.images||[]);assert.equal(Object.keys(record.graph).length,18);assert.equal(record.graph['9'].inputs.images[0],'48');assert.equal(record.graph['43'].inputs.denoise,0.38);assert.equal(record.graph['5'].inputs.width,480);assert.equal(record.graph['5'].inputs.height,640);assert.equal(record.graph['8'].class_type,'VAEDecodeTiled');assert.equal(record.graph['7'].inputs.steps,20);assert.equal(record.graph['7'].inputs.sampler_name,'euler');assert.equal(record.graph['7'].inputs.scheduler,'simple');break;}
   }
   save();
  }
  if(record.status==='running')record.status='tracking-stopped';
  record.elapsed=(Date.now()-start)/1000;record.elapsedLabel=record.status==='complete'?'end-to-end wall time':'time observed';
  fs.writeFileSync('bench/p3-finishing-console.txt',fs.readFileSync(log).subarray(offset));save();
  await page.screenshot({path:'bench/p3-finishing-result.png',fullPage:true});
 }catch(e){record.error=e.message;if(record.status==='submitting')record.status='acceptance-unknown';else if(record.status==='running')record.status='tracking-stopped';else if(record.status!=='complete')record.status='preflight-error';save();throw e;}
 finally{await browser.close();save();}
 console.log(JSON.stringify(record,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
