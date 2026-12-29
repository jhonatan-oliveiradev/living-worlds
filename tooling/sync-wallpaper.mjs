import { readFile, writeFile, copyFile, cp, stat, lstat, realpath, rename } from 'node:fs/promises';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../apps/aion/dist/', import.meta.url));
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const parse = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
export function mergeProject(project, properties) {
  if (project.type !== 'web' || project.file !== 'index.html' || !/\baion\b/i.test(project.title ?? '')) {
    throw new Error('Select the existing AION Web wallpaper project (index.html), not another wallpaper.');
  }
  if (project.general !== undefined && !isObject(project.general)) throw new Error('Invalid project.general');
  if (project.general?.properties !== undefined && !isObject(project.general.properties)) throw new Error('Invalid project properties');
  const existing = project.general?.properties ?? {};
  const merged = { ...existing };
  for (const [key, prop] of Object.entries(properties)) {
    const current = existing[key]?.value;
    const compatible = prop.type === 'slider' ? typeof current === 'number' && current >= prop.min && current <= prop.max
      : prop.type === 'bool' ? typeof current === 'boolean'
      : prop.type === 'combo' && prop.options.some(option => option.value === current);
    merged[key] = { ...prop, value: compatible ? current : prop.value };
  }
  // Desktop capture is gated by this native capability; the custom audio toggle
  // controls only visual response, not whether the host delivers spectrum data.
  return { ...project, general: { ...project.general, supportsaudioprocessing: true, properties: merged }, preview: 'aion-preview.jpg' };
}

async function sync(input) {
  const directory = resolve(basename(input).toLowerCase() === 'project.json' ? dirname(input) : input);
  if (await realpath(directory) === await realpath(dist)) throw new Error('Choose the imported Wallpaper Engine project, not dist.');
  const manifest = join(directory, 'project.json');
  const project = await parse(manifest);
  const properties = await parse(join(dist, 'wallpaper-properties.json'));
  const next = mergeProject(project, properties);
  // Never follow destination symlinks; only overwrite the known AION build files.
  for (const path of ['index.html', 'wallpaper-properties.json', 'aion-preview.jpg', 'assets']) {
    await stat(join(dist, path));
    const dest = await lstat(join(directory, path)).catch(e => e.code === 'ENOENT' ? null : Promise.reject(e));
    if (dest?.isSymbolicLink()) throw new Error('Refusing to overwrite symbolic link: ' + path);
  }
  const backup = join(directory, '.aion-project-' + new Date().toISOString().replace(/[:.]/g, '-') + '.bak');
  await copyFile(manifest, backup);
  await cp(join(dist, 'assets'), join(directory, 'assets'), { recursive: true, force: true });
  for (const path of ['index.html', 'wallpaper-properties.json', 'aion-preview.jpg']) await copyFile(join(dist, path), join(directory, path));
  const temporary = manifest + '.aion-tmp';
  await writeFile(temporary, JSON.stringify(next, null, 2) + '\n');
  await rename(temporary, manifest);
  console.log('AION synchronized: ' + directory);
  console.log('Project metadata backup: ' + backup);
  console.log('Native audio processing capability enabled (general.supportsaudioprocessing).');
  console.log(Object.keys(properties).length + ' AION properties installed; restart Wallpaper Engine and reapply.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) { console.error('Usage: npm run wallpaper:sync -- "C:\\path\\to\\AION project"'); process.exitCode = 1; }
  else sync(process.argv[2]).catch(error => { console.error(error.message); process.exitCode=1; });
}
