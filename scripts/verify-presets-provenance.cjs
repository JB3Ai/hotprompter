const fs=require('node:fs');const path=require('node:path');const os=require('node:os');const assert=require('node:assert/strict');const ts=require('typescript');const Module=require('node:module');
const project=path.resolve(__dirname,'..');const originalCwd=process.cwd();const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'hotprompter-provenance-'));
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const resolve=Module._resolveFilename;Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?path.join(project,name.slice(2)):name,...args)};
process.chdir(scratch);
(async()=>{
 const p=require(path.join(project,'lib/preset-library.ts'));const store=require(path.join(project,'lib/preset-library-store.ts'));const jobs=require(path.join(project,'lib/job-records.ts'));const {freezeJob}=require(path.join(project,'lib/snapshot.ts'));
 const fields=require(path.join(project,'lib/options.ts')).FIELD_DEFS;
 const scene=fields.find(f=>f.key==='scene').options[0];const theme=fields.find(f=>f.key==='theme').options[0];
 const base={id:'scene-test-0001',name:'Scene fixture',schema:2,kind:'scene',version:1,...p.capturePreset({scene,theme},'scene'),chips:[],notes:'',source:'authored',createdAt:new Date().toISOString(),quarantined:false};
 p.validateLibraryPreset(base);
 assert.throws(()=>p.validateLibraryPreset({...base,owns:['age'],rotaries:{age:p.optionId('age','30')}}));
 const envelope=store.exportLibrary([base]);assert.equal(store.verifyLibraryImport(envelope).length,1);
 assert.throws(()=>store.verifyLibraryImport({...envelope,body:{...envelope.body,presets:[{...base,name:'tampered'}]}}));
 const retired=store.verifyLibraryImport(store.exportLibrary([{...base,rotaries:{scene:'unknown-id'}}]));
 assert.equal(retired[0].quarantined,true);assert.deepEqual(retired[0].rotaries,{});
 const legacyImport={...base,id:'camera-import-01',kind:'camera',owns:['renderStyle','composition'],rotaries:{renderStyle:p.optionId('renderStyle',fields.find(f=>f.key==='look').options[0]),composition:p.optionId('composition','full body')},chips:[p.optionId('composition','full body')]};
 const legacyEnvelope=store.exportLibrary([legacyImport]);
 const imported=store.verifyLibraryImport(legacyEnvelope)[0];
 assert.deepEqual(imported.owns,['look','cameraAngle']);assert.equal(p.presetValues(imported).cameraAngle,'full body');assert.equal(imported.quarantined,false);
 assert.throws(()=>store.verifyLibraryImport({...legacyEnvelope,sha256:'0'.repeat(64)}),/checksum/);
 const wardrobe=store.verifyLibraryImport(store.exportLibrary([{...base,kind:'complete',owns:['wearing'],rotaries:{wearing:p.optionId('wearing','fully clothed')}}]))[0];
 assert.equal(wardrobe.quarantined,false);assert.equal(p.presetValues(wardrobe).attire,'fully clothed');
 const explicitDraft=Object.fromEntries(fields.filter(f=>f.explicit).map(f=>[f.key,f.options[0]]));
 const complete={...base,kind:'complete',...p.capturePreset(explicitDraft,'complete')};
 p.validateLibraryPreset(complete);
 assert.deepEqual(p.presetValues(complete),explicitDraft);
 assert.deepEqual(p.presetValues(store.verifyLibraryImport(store.exportLibrary([complete]))[0]),explicitDraft);
 for(const kind of ['scene','subject','camera']){
   assert.deepEqual(p.capturePreset(explicitDraft,kind).rotaries,{});
   assert.throws(()=>p.validateLibraryPreset({...complete,kind}));
 }
 const merge=p.mergePresetStack([base],{scene:'manual room'},['theme'],{theme:'pinned theme'});
 assert.equal(merge.draft.scene,'manual room');assert.equal(merge.draft.theme,'pinned theme');
 const reconciled=p.reconcilePreset({...base,rotaries:{...base.rotaries,scene:'retired-option'}});assert.equal(reconciled.skipped,1);
 await store.mutateLibrary(l=>{l.presets.push(base)});
 const legacyCamera={...base,id:'camera-legacy-01',kind:'camera',owns:['composition'],rotaries:{composition:p.optionId('composition','full body')},chips:[]};
 await store.mutateLibrary(l=>{l.presets.push(legacyCamera)});
 const migratedCamera=(await store.readLibrary()).presets.find(x=>x.id===legacyCamera.id);
 assert.deepEqual(p.presetValues(migratedCamera),{cameraAngle:'full body'});
 assert.deepEqual(migratedCamera.owns,['cameraAngle']);
 assert.equal(migratedCamera.quarantined,false);
 await store.mutateLibrary(l=>{l.presets=l.presets.filter(x=>x.id!==legacyCamera.id)});
 const api=require(path.join(project,'app/api/preset-library/route.ts'));
 const post=body=>api.POST(new Request('http://127.0.0.1/api/preset-library',{method:'POST',body:JSON.stringify(body)}));
 const fork=await (await post({action:'fork',id:base.id})).json();assert.equal(fork.presets[0].parentId,base.id);assert.equal(fork.presets[0].version,2);
 assert.equal((await store.readLibrary()).presets.find(x=>x.id===base.id).version,1);
 const invalid=await post({action:'import',envelope:{...envelope,sha256:'0'.repeat(64)}});assert.equal(invalid.status,400);
 const beforeCount=(await store.readLibrary()).presets.length;assert.equal(beforeCount,2);
 const capturedResponse=await post({action:'capture',name:'Complete explicit fixture',kind:'complete',draft:explicitDraft});
 assert.equal(capturedResponse.status,200);const captured=(await capturedResponse.json()).preset;
 assert.deepEqual(p.presetValues(captured),explicitDraft);
 const variedResponse=await post({action:'variants',id:captured.id,key:'attire',count:2});
 assert.equal(variedResponse.status,200);
 const varied=(await variedResponse.json()).presets;assert.equal(varied.length,2);
 for(const child of varied){assert(child.rotaries.attire);p.validateLibraryPreset(child);}
 await store.mutateLibrary(l=>{l.presets=l.presets.filter(x=>x.id!==captured.id&&!varied.some(v=>v.id===x.id))});
 const dbPath=path.join(project,'lib/db.ts');const priorDb=require.cache[dbPath];
 let rows=[{id:'legacy-db-01',name:'Stored fixture',draft:JSON.stringify({persona:'woman',age:'35',fantasyRace:'elf',wearing:'fully clothed'}),prompt:'stale prompt'}];
 require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{prisma:{preset:{findMany:async()=>rows}}}};
 try{
   const savedApi=require(path.join(project,'app/api/presets/route.ts'));
   const original=JSON.stringify(rows);
   const response=await savedApi.GET();assert.equal(response.status,200);
   const saved=(await response.json()).presets[0];
   assert.equal(JSON.parse(saved.draft).attire,'fully clothed');assert.equal(JSON.parse(saved.draft).wearing,undefined);
   assert(saved.prompt.startsWith('an adult 35-year-old elf woman'));assert.equal(JSON.stringify(rows),original);
   rows=[{...rows[0],draft:'{broken'}];assert.equal((await savedApi.GET()).status,500);
   rows=[{...rows[0],draft:JSON.stringify({persona:'woman',age:'invalid'})}];assert.equal((await savedApi.GET()).status,500);
 }finally{if(priorDb)require.cache[dbPath]=priorDb;else delete require.cache[dbPath];}
 const {captureProvenance}=require(path.join(project,'lib/provenance-server.ts'));
 const prompt=`adult 30-year-old woman, ${scene}, professional photograph`;
 const provenance=await captureProvenance(prompt,[base.id],{});
 assert.equal(provenance.presetContrib[scene],base.id);
 const input={id:'testjob',prompt,negativePrompt:'blur',seed:42,width:512,height:512,steps:12,cfg:3,sampler:'euler',scheduler:'simple',denoise:1,provenance,draft:{scene}};
 let originalBytes;
 for(let i=0;i<5;i++){
   const snapshot=freezeJob({...input,seed:i});assert(Object.isFrozen(snapshot.provenance.presetContrib));await jobs.saveFrozenRecord(snapshot);
   const filename=path.join(scratch,'.data','jobs',snapshot.hash+'.snapshot.json');const before=fs.readFileSync(filename,'utf8');
   await Promise.all([jobs.updateMarks(snapshot.hash,{marks:'keep'}),jobs.updateMarks(snapshot.hash,{notes:'fixture note'})]);
   assert.equal(fs.readFileSync(filename,'utf8'),before);assert.equal((await jobs.readMarks(snapshot.hash)).notes,'fixture note');
   if(i===3){const rating=(await jobs.readPresetRatings())[base.id];assert.equal(rating.n,4);assert.equal(rating.rate,null)}
   if(i===4){originalBytes=before;const rating=(await jobs.readPresetRatings())[base.id];assert.equal(rating.n,5);assert.equal(rating.rate,1)}
 }
 const snapshot=freezeJob(input);const bytes=JSON.stringify(snapshot);base.rotaries.scene='changed';assert.equal(JSON.stringify(snapshot),bytes);
 assert(originalBytes);
 console.log('PASS: zone ownership, canonical checksums, atomic rejection, sticky manual/pinned values, counted drift, immutable forks, frozen attribution, concurrent sidecars, byte-identical snapshots, n>=5 ranking.');
 console.log('Fixture data isolated at '+scratch);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>process.chdir(originalCwd));
