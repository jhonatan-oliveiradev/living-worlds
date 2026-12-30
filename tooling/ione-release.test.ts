import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,cp,rm,readdir,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
// @ts-expect-error executable JS module
import {packageIone,syncIone,verifyIone,mergeIoneProject} from './ione-release.mjs';
const source=JSON.parse(await readFile(new URL('../apps/ione/public/project.json',import.meta.url),'utf8'));
const files=['companion.webp','ione-blink.webp','ione-reading.webp','ione-seated.webp','observatory-clean.webp','observatory-concept.webp','observatory-west.webp'];
async function fixture(){
 const root=await mkdtemp(join(tmpdir(),'ione-release-test-')),dist=join(root,'apps/ione/dist');
 await mkdir(join(dist,'art'),{recursive:true});await mkdir(join(dist,'assets'));
 for(const name of files)await writeFile(join(dist,'art',name),name);
 await writeFile(join(dist,'ione-preview.jpg'),'preview');
 await writeFile(join(dist,'assets/index-current.js'),'void 0;');
 await writeFile(join(dist,'index.html'),'<title>IONE</title><script defer src="./assets/index-current.js"></script><img src="./art/ione-seated.webp">');
 await writeFile(join(dist,'project.json'),JSON.stringify(source));
 return {root,dist};
}
test('IONE release contains exact allowlisted assets, is reproducible and detects changes',async()=>{
 const {root}=await fixture();
 try{
  const dir=await packageIone(root);
  assert.match(basename(dir),/^ione-0\.1\.0-rc\.3-[a-f0-9]{12}$/);
  assert.equal(await packageIone(root),dir);
  assert.deepEqual((await readdir(dir)).sort(),['art','assets','index.html','ione-preview.jpg','project.json']);
  assert.equal((await readdir(join(dir,'art'))).length,7);
  const project=JSON.parse(await readFile(join(dir,'project.json'),'utf8'));
  assert.equal(project.general.supportsaudioprocessing,true);assert.ok(project.description.includes('World 02 / 05'));
  await writeFile(join(dir,'index.html'),'<title>IONE modified</title><script defer src="./assets/index-current.js"></script>');
  await assert.rejects(packageIone(root),/fingerprint mismatch/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('synchronization preserves editor identity, compatible user values and unrelated files; verifies payload',async()=>{
 const {root}=await fixture();
 try{
  const release=await packageIone(root),editor=join(root,'myprojects','ione');
  await mkdir(join(root,'myprojects'));await cp(release,editor,{recursive:true});
  const manifest=JSON.parse(await readFile(join(editor,'project.json'),'utf8'));
  manifest.workshopid='123';manifest.description='Custom description';manifest.general.properties.quality.value='eco';manifest.general.properties.cinematic.value=999;
  manifest.general.properties.audio.value=false;manifest.general.properties.custom={type:'bool',value:true};
  delete manifest.general.properties.framing;delete manifest.general.properties.audioStrength;manifest.general.properties.dressAudio.value=42;await writeFile(join(editor,'project.json'),JSON.stringify(manifest));
  await writeFile(join(editor,'assets/index-old.js'),'old');await writeFile(join(editor,'index.html'),'<title>IONE</title><script defer src="./assets/index-old.js"></script>');
  await writeFile(join(editor,'preview.jpg'),'editor thumbnail');
  const result=await syncIone(editor,release,root);
  const next=JSON.parse(await readFile(join(editor,'project.json'),'utf8'));
  assert.equal(next.workshopid,'123');assert.equal(next.description,'Custom description');
  assert.equal(next.general.properties.quality.value,'eco');assert.equal(next.general.properties.cinematic.value,65);
  assert.equal(next.general.properties.audio.value,false);assert.equal(next.general.properties.audioStrength.value,85);assert.equal(next.general.properties.dressAudio.value,42);assert.equal(next.general.properties.framing.value,'auto');
  assert.equal(next.general.supportsaudioprocessing,true);assert.ok(next.general.properties.custom.value);
  assert.equal(await readFile(join(result.backup,'assets/index-old.js'),'utf8'),'old');
  assert.ok(!(await readdir(join(editor,'assets'))).includes('index-old.js'));
  assert.deepEqual(result.extra,['preview.jpg']);
  assert.equal((await verifyIone(editor,release,root)).properties,Object.keys(source.general.properties).length);
  await writeFile(join(editor,'art/companion.webp'),'wrong');
  await assert.rejects(verifyIone(editor,release,root),/differs from release/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('rejects AION and the release directory, and rejects unsafe nested symlinks without writes',async()=>{
 const {root}=await fixture();
 try{
  const release=await packageIone(root);
  const editor=join(root,'myprojects','ione');await mkdir(join(root,'myprojects'));await cp(release,editor,{recursive:true});
  const file=join(editor,'project.json'),manifest=JSON.parse(await readFile(file,'utf8'));
  assert.throws(()=>mergeIoneProject({...manifest,title:'AION — The Living Singularity'},manifest));
  await assert.rejects(syncIone(release,release,root),/editor copy/);
  await writeFile(file,JSON.stringify({...manifest,title:'AION'}));
  await assert.rejects(syncIone(editor,release,root),/Choose the existing IONE/);
  await writeFile(file,JSON.stringify(manifest));
  await rm(join(editor,'art/companion.webp'));
  const outside=join(root,'outside');await writeFile(outside,'unrelated');
  await symlink(outside,join(editor,'art/companion.webp'));
  await assert.rejects(syncIone(editor,release,root),/Unsafe editor file/);
  assert.equal(await readFile(outside,'utf8'),'unrelated');
 }finally{await rm(root,{recursive:true,force:true});}
});
