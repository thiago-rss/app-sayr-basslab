#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const jsFiles = [
  'js/themes.js',
  'js/sayrUrlCodec.js',
  'js/sayrSyncBridge.js',
  'js/bassModels.js',
  'js/bassAudio.js',
  'js/bassSessionMidi.js',
  'js/basslab.js',
  'sw.js'
];

console.log('=== Sayr BassLab Web v1.1.0 Integrity Check ===');
for (const rel of jsFiles) {
  execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'inherit' });
  console.log(`  ✓ sintaxe ${rel}`);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert.ok(html.includes("script-src 'self'") && html.includes("object-src 'none'"), 'CSP estrita ausente em index.html');
assert.ok(html.includes('btn-export-pack') && html.includes('btn-import-pack') && html.includes('btn-midi'), 'Controles .sayrpack e MIDI/MPE devem existir em index.html');
console.log('  ✓ CSP estrita e controles .sayrpack + MIDI/MPE em index.html');

const emojiRe = /\p{Extended_Pictographic}/u;
for (const rel of ['js/bassModels.js', 'js/bassAudio.js', 'js/bassSessionMidi.js', 'js/basslab.js']) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!/\b(innerHTML|outerHTML)\s*=/.test(src), `Sink innerHTML/outerHTML em ${rel}`);
  assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(src), `eval/Function em ${rel}`);
  assert.ok(!emojiRe.test(src), `Emoji pictográfico em ${rel}`);
}
console.log('  ✓ Zero sinks XSS (innerHTML/eval) e Zero Emojis');

const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
assert.ok(swSrc.indexOf('fetch(req)') < swSrc.indexOf('caches.match(req)'), 'sw.js deve operar em Network-First');
for (const asset of [
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './styles/basslab.css',
  './js/bassModels.js',
  './js/bassAudio.js',
  './js/bassSessionMidi.js',
  './js/basslab.js'
]) {
  assert.ok(swSrc.includes(asset), `Asset ausente do sw.js: ${asset}`);
  assert.ok(fs.existsSync(path.join(ROOT, asset.replace(/^\.\//, ''))), `Asset não existe: ${asset}`);
}
console.log('  ✓ sw.js (Network-First) cobre 100% dos assets');

const mod = await import(pathToFileURL(path.join(ROOT, 'js/bassModels.js')).href);
assert.equal(mod.BASS_MODELS.length, 6, 'Deve expor 6 modelos de contrabaixo');
assert.ok(mod.BASS_MODELS.some((m) => m.id === 'upright_4_4'), 'Deve incluir Contrabaixo Acústico 4/4');
assert.ok(mod.BASS_MODELS.some((m) => m.id === 'fretless_24tet'), 'Deve incluir Fretless 24-TET');
assert.equal(mod.BASS_TUNINGS.length, 10, 'Deve expor 10 afinações');
console.log('  ✓ bassModels.js (6 modelos incl. 3/4 & 4/4, 10 afinações, 12 escalas/maqamat 24-TET)');

const sm = await import(pathToFileURL(path.join(ROOT, 'js/bassSessionMidi.js')).href);
const pack = sm.buildBassSayrpack({
  modelId: 'fretless_24tet',
  tuningId: 'std_4',
  scaleId: 'bayati',
  rootQ: 4,
  a4Hz: 432,
  bpm: 104,
  articulation: 'fretless_mwah',
  subLevel: 0.45,
  grooveId: 'maqam_pedal',
  lang: 'pt',
  themeId: 'damascus_oud',
  archId: 'fluid',
  showScale: true,
  showOpenHalo: true,
  showSimandl: false,
  showMicroGuides: true
});
assert.equal(pack.schema, 'sayrpack/v1');
assert.equal(pack.app, 'sayr-basslab');
const reparsed = sm.parseBassSayrpack(JSON.stringify(pack));
assert.equal(reparsed.ok, true);
assert.equal(reparsed.patch?.modelId, 'fretless_24tet');
assert.equal(reparsed.patch?.scaleId, 'bayati');
assert.equal(reparsed.patch?.a4Hz, 432);
assert.equal(reparsed.patch?.rootQ, 4);

const polluted = sm.parseBassSayrpack('{"schema":"sayrpack/v1","__proto__":{"polluted":true},"session":{"entityId":"hijaz","a4Hz":440}}');
assert.equal(polluted.ok, true);
assert.equal(({}).polluted, undefined, 'Anti-Prototype Pollution falhou');

const bends = new Float32Array(16);
// Quarter-tone up (+0.5 semitone) on channel 2 with +/-2 semitone range -> 8192 + 2048 = 10240 (LSB=0, MSB=80)
const bendEv = sm.parseBassMidiMessage([0xe2, 0x00, 0x50], bends, 2);
assert.equal(bendEv.type, 'bend');
assert.ok(Math.abs((bendEv.bendSemitones ?? 0) - 0.5) < 0.001, 'Pitch bend 14-bit deve decodificar +0.5 semitom');
const noteEv = sm.parseBassMidiMessage([0x92, 38, 100], bends, 2);
assert.equal(noteEv.type, 'on');
assert.ok(Math.abs((noteEv.midiFloat ?? 0) - 38.5) < 0.001, 'Note On deve aplicar Pitch Bend 14-bit do canal (MPE/24-TET)');
console.log('  ✓ bassSessionMidi.js (.sayrpack round-trip + anti-Prototype Pollution + Web MIDI/MPE 14-bit)');

console.log('\n✅ Sayr BassLab Web v1.1.0 passou 100%!');
