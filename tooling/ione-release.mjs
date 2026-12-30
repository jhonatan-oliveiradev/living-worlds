// IONE only. Never upload, delete a Workshop item, or modify AION.
import {readFile,writeFile,mkdir,readdir,lstat,realpath,mkdtemp,rename,rm,copyFile} from 'node:fs/promises';
import {resolve,join,dirname,basename,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';

const root=fileURLToPath(new URL('../',import.meta.url));
export const version='0.1.0-rc.3';
export const title='IONE — The Last Observer | Living Worlds';
export const description='At the edge of the known universe, Ione Vesper keeps watch. An original anime-inspired 2D observatory with animated character and nebula dress, a sleeping companion, responsive starlight, frequency-reactive dress nebula, sky, starlight and ambient radiance, and rare cosmic events. Real-time WebGL lighting and configurable quality and framing. Designed for 4K displays and ultrawide framing. Original artwork is not native 4K. World 02 / 05 — Living Worlds. Created and directed by Jhonatan Oliveira.';
const requiredArt=['companion.webp','ione-blink.webp','ione-reading.webp','ione-seated.webp','observatory-clean.webp','observatory-concept.webp','observatory-west.webp'];
const projectPattern=/\bione\b/i;
const asObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const missing=e=>e.code==='ENOENT'?null:Promise.reject(e);
const json=async path=>JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''));
const serial=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
function validateProject(p){
  if(!asObject(p)||p.type!=='web'||p.file!=='index.html'||!projectPattern.test(p.title??'')||/\baion\b/i.test(p.title??''))throw Error('Choose the existing IONE Web wallpaper (index.html), not AION or another project.');
  if(!asObject(p.general??{})||!asObject(p.general?.properties??{}))throw Error('Invalid IONE project metadata.');
}
function compatible(prop,value){
  return prop.type==='slider'?typeof value==='number'&&Number.isFinite(value)&&value>=prop.min&&value<=prop.max
    :prop.type==='bool'?typeof value==='boolean'
    :prop.type==='combo'&&prop.options.some(x=>x.value===value);
}
export function mergeIoneProject(project,release){
  validateProject(project);validateProject(release);
  const source=release.general?.properties;
  if(!asObject(source)||!Object.keys(source).length)throw Error('Missing release properties.');
  const existing=project.general?.properties??{},properties={...existing};
  for(const [key,prop] of Object.entries(source)){
    if(!asObject(prop)||!['slider','bool','combo'].includes(prop.type)||!compatible(prop,prop.value))throw Error('Invalid release property: '+key);
    properties[key]={...prop,value:compatible(prop,existing[key]?.value)?existing[key].value:prop.value};
  }
  return {...project,description:project.description||release.description,preview:'ione-preview.jpg',general:{...project.general,supportsaudioprocessing:true,properties}};
}
async function regularFile(path){
  const stat=await lstat(path);
  if(!stat.isFile()||stat.isSymbolicLink())throw Error('Expected regular file: '+path);
  return readFile(path);
}
async function regularDirectory(path){
  const stat=await lstat(path);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Expected regular directory: '+path);
}
async function payload(dir){
  await regularDirectory(dir);await regularDirectory(join(dir,'art'));await regularDirectory(join(dir,'assets'));
  const files=new Map();
  for(const name of ['index.html','ione-preview.jpg',...requiredArt.map(n=>'art/'+n)])files.set(name,await regularFile(join(dir,name)));
  const assets=(await readdir(join(dir,'assets'))).sort();
  if(!assets.length||assets.some(name=>!/^index-[A-Za-z0-9_-]+\.(js|css)$/.test(name)))throw Error('Unexpected asset in IONE build/release.');
  for(const n of assets)files.set('assets/'+n,await regularFile(join(dir,'assets',n)));
  const html=files.get('index.html').toString('utf8');
  if(!/\bIONE\b/.test(html)||/<script[^>]*type=["']module/.test(html))throw Error('Not the classic IONE production entrypoint.');
  const refs=[...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)].map(m=>m[1]);
  if(!refs.some(r=>r.endsWith('.js'))||refs.some(r=>!r.startsWith('./')||!files.has(r.slice(2))))throw Error('Missing or non-local HTML dependency.');
  if(assets.some(n=>!refs.includes('./assets/'+n)))throw Error('Unreferenced build asset.');
  return files;
}
function digest(files){
  const hash=createHash('sha256');
  for(const [name,content] of [...files].sort(([a],[b])=>a.localeCompare(b)))hash.update(name+'\0').update(content).update('\0');
  return hash.digest('hex').slice(0,12);
}
async function allFiles(dir,prefix=''){
  const result=[];
  for(const name of (await readdir(dir)).sort()){
    const path=join(dir,name),rel=prefix+name,s=await lstat(path);
    if(s.isSymbolicLink())throw Error('Unexpected symbolic link: '+path);
    if(s.isDirectory())result.push(...await allFiles(path,rel+'/'));
    else if(s.isFile())result.push(rel);
    else throw Error('Unexpected entry: '+path);
  }
  return result;
}
async function validateRelease(directory){
  const dir=resolve(directory);const files=await payload(dir);
  const manifest=await regularFile(join(dir,'project.json'));
  const project=JSON.parse(manifest.toString('utf8'));validateProject(project);
  if(project.preview!=='ione-preview.jpg'||project.general?.supportsaudioprocessing!==true||!project.description)throw Error('Incomplete IONE release metadata.');
  mergeIoneProject(project,project);files.set('project.json',manifest);
  const expected='ione-'+version+'-'+digest(files);
  if(basename(dir)!==expected)throw Error('Release fingerprint mismatch; regenerate the clean release.');
  if((await allFiles(dir)).some(path=>!files.has(path)))throw Error('Unexpected file in release folder.');
  return {dir,files,project};
}
export async function packageIone(rootDir=root){
  const dist=join(rootDir,'apps/ione/dist'),files=await payload(dist);
  const build=await json(join(dist,'project.json'));validateProject(build);
  const manifest=mergeIoneProject({title,type:'web',file:'index.html',description,general:{}},build);
  files.set('project.json',serial(manifest));
  const releases=join(rootDir,'release'),target=join(releases,'ione-'+version+'-'+digest(files));
  await mkdir(releases,{recursive:true});
  if(await lstat(target).catch(missing)){await validateRelease(target);return target;}
  const staging=await mkdtemp(join(releases,'.ione-stage-'));
  try{
    for(const [name,content] of files){const path=join(staging,name);await mkdir(dirname(path),{recursive:true});await writeFile(path,content);}
    await rename(staging,target);
  }finally{await rm(staging,{recursive:true,force:true});}
  await validateRelease(target);
  return target;
}
function contains(parent,child){
  const r=relative(parent,child);return r===''||(!r.startsWith('..'+sep)&&r!=='..'&&!isAbsolute(r));
}
async function editorDirectory(input,rootDir,release){
  const raw=resolve(basename(input).toLowerCase()==='project.json'?dirname(input):input);
  await regularDirectory(raw);
  const dir=await realpath(raw);
  if(contains(await realpath(join(rootDir,'release')).catch(missing)??resolve(rootDir,'release'),dir)||contains(resolve(rootDir,'apps/ione/dist'),dir)||dir===await realpath(release.dir))throw Error('Choose the Wallpaper Engine editor copy in myprojects, not the release or dist.');
  const file=join(dir,'project.json');await regularFile(file);
  const project=await json(file);validateProject(project);
  return {dir,file,project};
}
async function checkTargets(dir,files){
  for(const folder of ['art','assets']){
    const s=await lstat(join(dir,folder)).catch(missing);
    if(s&&(!s.isDirectory()||s.isSymbolicLink()))throw Error('Unsafe editor directory: '+folder);
  }
  for(const name of files.keys()){
    const s=await lstat(join(dir,name)).catch(missing);
    if(s&&(!s.isFile()||s.isSymbolicLink()))throw Error('Unsafe editor file: '+name);
  }
}
export async function syncIone(projectPath,releasePath,rootDir=root){
  const release=await validateRelease(releasePath),editor=await editorDirectory(projectPath,rootDir,release);
  const next=mergeIoneProject(editor.project,release.project);
  await checkTargets(editor.dir,release.files);
  await allFiles(editor.dir); // reject symlinks before modifying anything
  for(const name of ['index.html','project.json'])if(await lstat(join(editor.dir,'.ione-'+name+'.tmp')).catch(missing))throw Error('Stale IONE temporary file; inspect it before retrying: '+name);
  // Back up managed files and metadata OUTSIDE the Workshop upload tree.
  const backups=join(rootDir,'release','.ione-editor-backups');await mkdir(backups,{recursive:true});
  const backup=await mkdtemp(join(backups,'ione-'));
  const oldHtml=await regularFile(join(editor.dir,'index.html')).catch(missing);
  const oldAssets=oldHtml?[...oldHtml.toString().matchAll(/\b(?:src|href)=["']\.\/(assets\/index-[A-Za-z0-9_-]+\.(?:js|css))["']/g)].map(m=>m[1]):[];
  const stale=[...new Set(oldAssets.filter(n=>!release.files.has(n)))];
  for(const name of new Set([...release.files.keys(),...stale])){
    const from=join(editor.dir,name),s=await lstat(from).catch(missing);
    if(!s)continue;
    if(!s.isFile()||s.isSymbolicLink())throw Error('Unsafe previous editor file: '+name);
    const to=join(backup,name);await mkdir(dirname(to),{recursive:true});await copyFile(from,to);
  }
  // Assets first, HTML last, then metadata via rename. Remove only superseded
  // bundle names actually referenced by the previous HTML, after backing up.
  for(const [name,content] of release.files)if(name!=='index.html'&&name!=='project.json'){
    const path=join(editor.dir,name);await mkdir(dirname(path),{recursive:true});await writeFile(path,content);
  }
  for(const [name,content] of [['index.html',release.files.get('index.html')],['project.json',serial(next)]]){
    const temp=join(editor.dir,'.ione-'+name+'.tmp');
    await writeFile(temp,content,{flag:'wx'});
    try{await rename(temp,join(editor.dir,name));}finally{await rm(temp,{force:true});}
  }
  for(const name of stale)await rm(join(editor.dir,name));
  const verified=await verifyIone(projectPath,releasePath,rootDir);
  return {...verified,backup};
}
export async function verifyIone(projectPath,releasePath,rootDir=root){
  const release=await validateRelease(releasePath),editor=await editorDirectory(projectPath,rootDir,release);
  await checkTargets(editor.dir,release.files);
  for(const [name,content] of release.files)if(name!=='project.json'&&!(await regularFile(join(editor.dir,name))).equals(content))throw Error('Editor file differs from release: '+name);
  if(!isDeepStrictEqual(mergeIoneProject(editor.project,release.project),editor.project))throw Error('Editor metadata missing or incompatible; synchronize the release first.');
  const extra=(await allFiles(editor.dir)).filter(n=>!release.files.has(n));
  return {dir:editor.dir,release:release.dir,properties:Object.keys(release.project.general.properties).length,extra};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [command,editor,release]=process.argv.slice(2);
  const run=async()=>{
    if(command==='package'&&!editor)return console.log('Clean IONE release candidate: '+await packageIone()+'\nImport index.html from this folder into the editor. Nothing has been published.');
    if((command==='sync'||command==='verify')&&editor&&release){
      const result=command==='sync'?await syncIone(editor,release):await verifyIone(editor,release);
      console.log('IONE editor matches release: '+result.dir+'\nRelease: '+result.release+'\n'+result.properties+' IONE properties installed.');
      if(result.backup)console.log('Editor backup: '+result.backup);
      if(result.extra.length)console.log('Additional editor files (review, not deleted): '+result.extra.join(', '));
      return;
    }
    throw Error('Usage: npm run wallpaper:package:ione OR npm run wallpaper:sync:ione -- "editor-project" "release-directory" OR npm run wallpaper:verify:ione -- "editor-project" "release-directory"');
  };
  run().catch(e=>{console.error(e.message);process.exitCode=1;});
}
