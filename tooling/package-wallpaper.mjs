import { readFile, writeFile, mkdir, readdir, lstat, mkdtemp, rename, rm } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mergeProject } from './sync-wallpaper.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const releaseVersion = '0.1.0-rc.1';
const title = 'AION — The Living Singularity';
export function releaseManifest(properties) {
  return mergeProject({
    title, type: 'web', file: 'index.html', preview: 'aion-preview.jpg',
    description: 'A living artificial singularity, JO–001. Real-time procedural plasma, gravitational cursor interaction, optional audio response, rare cosmic phenomena and a fictional observatory. Designed for 4K and ultrawide displays. Created by Jhonatan Oliveira / Living Worlds.',
    general: {}
  }, properties);
}

export async function packageWallpaper(rootDir = root) {
  const dist=join(rootDir,'apps/aion/dist');
  const files=new Map();
  const add=async (relative) => {
    const path=join(dist,relative), stat=await lstat(path);
    if(stat.isSymbolicLink()) throw new Error('Unexpected build symlink: '+relative);
    if(stat.isDirectory()) {
      for (const name of (await readdir(path)).sort()) await add(relative+'/'+name);
    } else if(stat.isFile()) files.set(relative,await readFile(path));
    else throw new Error('Unexpected build entry: '+relative);
  };
  for(const name of ['index.html','aion-preview.jpg','assets']) await add(name);
  const properties=JSON.parse(await readFile(join(dist,'wallpaper-properties.json'),'utf8'));
  files.set('project.json',Buffer.from(JSON.stringify(releaseManifest(properties),null,2)+'\n'));
  const require=createRequire(join(rootDir,'apps/aion/package.json'));
  const license=await readFile(join(dirname(dirname(require.resolve('three'))),'LICENSE'));
  files.set('THIRD-PARTY-NOTICES.txt',Buffer.concat([Buffer.from('Three.js — MIT License\n\n'),license]));
  const hash=createHash('sha256');
  for(const [name,content] of files) hash.update(name+'\0').update(content).update('\0');
  const fingerprint=hash.digest('hex').slice(0,12);
  const releases=join(rootDir,'release');
  const target=join(releases,'aion-'+releaseVersion+'-'+fingerprint);
  await mkdir(releases,{recursive:true});
  const existing=await lstat(target).catch(e=>e.code==='ENOENT'?null:Promise.reject(e));
  if(existing) {
    if(!existing.isDirectory() || existing.isSymbolicLink()) throw new Error('Release path is not a regular directory: '+target);
    // Do not silently reuse a user-modified package or overwrite any existing files.
    const contents=[];
    const scan=async (path,prefix='')=>{
      for(const name of await readdir(path)){
        const rel=prefix+name, stat=await lstat(join(path,name));
        if(stat.isSymbolicLink()) throw new Error('Release contains a symlink: '+rel);
        if(stat.isDirectory()) await scan(join(path,name),rel+'/');
        else if(stat.isFile()) contents.push(rel);
        else throw new Error('Unexpected existing release entry: '+rel);
      }
    };
    await scan(target);
    if(contents.length!==files.size) throw new Error('Existing release contains unexpected files: '+target);
    for(const [name,content] of files) if(!(await readFile(join(target,name))).equals(content)) throw new Error('Existing release was modified: '+name);
    return target;
  }
  const staging=await mkdtemp(join(releases,'.aion-stage-'));
  try {
    for(const [name,content] of files) {
      const path=join(staging,name); await mkdir(dirname(path),{recursive:true}); await writeFile(path,content);
    }
    await rename(staging,target);
  } finally { await rm(staging,{recursive:true,force:true}); }
  return target;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  packageWallpaper().then(path=>console.log('Clean AION release candidate: '+path+'\nImport/verify in Wallpaper Engine; nothing has been published.')).catch(e=>{console.error(e.message);process.exitCode=1;});
}
