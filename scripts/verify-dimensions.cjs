const fs=require('node:fs');
const assert=require('node:assert/strict');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {resolveDimensions,PixelLimitError}=require('../lib/dimensions.ts');
const cases=[['1:1',512,512,1024,1024],['4:3',512,384,1024,768],['3:2',512,336,1024,688],['16:9',512,288,1024,576],['3:4',384,512,768,1024],['2:3',336,512,688,1024],['9:16',288,512,576,1024]];
for(const [ratio,w,h,largeW,largeH] of cases){
 assert.deepEqual(resolveDimensions(ratio,512),{width:w,height:h});
 if(largeW*largeH>600000)assert.throws(()=>resolveDimensions(ratio,1024),error=>error instanceof PixelLimitError&&error.pixelCount===largeW*largeH);
 else assert.deepEqual(resolveDimensions(ratio,1024),{width:largeW,height:largeH});
}
assert.deepEqual(resolveDimensions('1:1',768),{width:768,height:768});
assert.throws(()=>resolveDimensions('bad',512));assert.throws(()=>resolveDimensions('1:1',513));
console.log('PASS: seven ratios at512, five pixel-limit rejections and two allowed ratios at1024, 16px snapping, invalid ratio/size.');

const {validateSettings,DEFAULT_SETTINGS,generationSettingsSchema}=require('../lib/generation-settings.ts');
assert.deepEqual(validateSettings({},[]),DEFAULT_SETTINGS);
const names=['a:comma,model.safetensors','second.safetensors','third.safetensors'];
const settings=validateSettings({loras:names,aspectRatio:'3:4',longEdge:640,steps:100},names);
assert.deepEqual(settings.loras,names);assert.equal(settings.steps,50);
assert.notEqual(settings.loras,names);
for(const raw of [{loras:['missing']},{loras:['second.safetensors','second.safetensors']},{loras:[...names,'fourth']},{cfg:7},{seed:-1},{finishing:'yes'},{sampler:'bad'},{scheduler:'bad'}])assert.throws(()=>validateSettings(raw,names));
assert.equal(generationSettingsSchema({LoraLoaderModelOnly:{input:{required:{lora_name:[names]}}}}).loras.options.length,3);
console.log('PASS: independent generation settings, fresh arrays, runtime LoRA inventory, delimiter-safe names, limits and invalid fields.');
