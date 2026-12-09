// Verifies that every expression, pose, outfit, CG and emote referenced in content/code exists as a file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { TALKS } from '../src/content/talks.js';
import { EVENTS, ENCOUNTERS } from '../src/content/events.js';
import { ENDINGS } from '../src/content/endings.js';
import { MOODS } from '../src/config.js';
import { ZO_EVENTS, ZO_TALKS, HZ_TALKS } from '../src/content/zo_events.js';
import { ZO_FACES, ZO_MOODS } from '../src/zo.js';
const zoRoot = new URL('..', import.meta.url).pathname + 'assets/characters/zo/';
let zoFaces = 0;
const root = new URL('..', import.meta.url).pathname + 'assets/characters/hinode/';
const vn = readFileSync(new URL('../src/vn.js', import.meta.url), 'utf8');
const FACE_FILES = JSON.parse(vn.match(/FACE_FILES = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const aliasBlock = vn.slice(vn.indexOf('const FACE_ALIAS = {'), vn.indexOf('};', vn.indexOf('const FACE_ALIAS = {')));
const alias = Object.fromEntries([...aliasBlock.matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const FACE_FRAMES = JSON.parse(vn.match(/FACE_FRAMES = (\{[^\n]+\});/)[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));
const H5_OF = Object.fromEntries([...vn.slice(vn.indexOf('const H5_OF = {'), vn.indexOf('};', vn.indexOf('const H5_OF = {'))).matchAll(/([\w]+): '([\w-]+)'/g)].map((m) => [m[1], m[2]]));
const faceFile = (k, fr = '') => root + 'h5/summer-student/' + (H5_OF[k] || 'neutral') + (fr ? '_' + fr : '') + '_face.webp';
const spriteFile = (s) => root + (s.includes('/') ? s : 'sprites/' + s) + (s.startsWith('h4/') ? '.webp' : '.png');
const game = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
const poseTargets = [...new Set([...game.matchAll(/'((?:v3|outfits|h4)\/[\w]+)'/g)].map((m) => m[1]))].filter((t) => !t.endsWith('_'));
const missing = new Set(); let faces = 0, cgs = 0, shows = 0;
const walk = (nodes) => { for (const n of nodes || []) {
  if (!n || typeof n !== 'object') continue;
  if (n.z !== undefined) { zoFaces++; const f = n.f || 'neutral'; if (!ZO_FACES.includes(f) || !existsSync(zoRoot + 'busts/' + f + '.png') || !existsSync(zoRoot + 'faces/' + f + '.png')) missing.add('zoface:' + f); }
  else if (n.f) { faces++; const k = FACE_FILES.includes(n.f) ? n.f : alias[n.f]; if (!k || !existsSync(faceFile(k))) missing.add('face:' + n.f); }
  if (n.cg) { cgs++; if (!existsSync(root + 'cg/' + n.cg + '.png')) missing.add('cg:' + n.cg); }
  if (typeof n.show === 'string') { shows++; if (!existsSync(spriteFile(n.show))) missing.add('sprite:' + n.show); }
  for (const k of ['then', 'else', 'lines', 'go']) if (Array.isArray(n[k])) walk(n[k]);
  for (const k of ['pick']) if (Array.isArray(n[k])) n[k].forEach(walk);
  for (const k of ['byStage', 'byMood', 'byQuality']) if (n[k]) Object.values(n[k]).forEach(walk);
  if (n.choice) for (const o of n.choice) { walk(o.go); walk(o.then); if (o.r) Object.values(o.r).forEach(walk); }
} };
for (const t of [...TALKS, ...EVENTS, ...ENCOUNTERS, ...Object.values(ENDINGS), ...ZO_EVENTS, ...ZO_TALKS, ...HZ_TALKS]) walk(t.lines);
for (const m of Object.values(ZO_MOODS)) if (!existsSync(zoRoot + (m.sprite.includes('/') ? m.sprite : 'body/' + m.sprite) + '.png')) missing.add('zosprite:' + m.sprite);
for (const e of Object.values(ENDINGS)) { if (e.cg && !existsSync(root + 'cg/' + e.cg + '.png')) missing.add('cg:' + e.cg); if (!existsSync(root + 'sprites/' + e.sprite + '.png')) missing.add('sprite:' + e.sprite); }
for (const m of Object.values(MOODS)) { const k = FACE_FILES.includes(m.face) ? m.face : alias[m.face]; if (!FACE_FILES.includes(k)) missing.add('moodface:' + m.face); }
for (const t of poseTargets) if (!existsSync(spriteFile(t))) missing.add('pose:' + t);
for (const f of FACE_FILES) { if (!existsSync(faceFile(f))) missing.add('facefile:' + f); if (!H5_OF[f]) missing.add('h5-expression-for:' + f); }
for (const o of ['summer-student', 'winter-student', 'casual-uniform', 'casual-photo-outfit', 'sport-uniform', 'new-year-kimono', 'winter-outdoor']) for (const e of ['neutral', 'soft-smile', 'teasing', 'happy', 'worried', 'sad', 'annoyed', 'surprised']) for (const f of ['_full', '_bust', '_face', '_t_bust', '_t_face', ...(e === 'happy' ? [] : ['_b2_bust', '_b2_face'])]) if (!existsSync(root + 'h5/' + o + '/' + e + f + '.webp')) missing.add('h5:' + o + '/' + e + f);
for (const e of ['heart', 'heart_pink', 'heart_small', 'heart_broken', 'question', 'exclaim', 'note', 'notes', 'drop', 'sparkle', 'gloom']) if (!existsSync(root + 'h4/e_' + e + '.png')) missing.add('emote:' + e);
console.log(`checked ${faces} Hinode face refs, ${zoFaces} Zo lines, ${cgs} CG refs, ${shows} sprite refs, ${poseTargets.length} pose targets`);
if (missing.size) { console.log('MISSING:', [...missing].join(', ')); process.exit(1); } else console.log('all assets present ✓');
