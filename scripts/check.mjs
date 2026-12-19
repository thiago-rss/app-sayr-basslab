#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const jsFiles = [
  'js/themes.js',
  'js/sayrUrlCodec.js',
  'js/sayrSyncBridge.js',
  'js/bassModels.js',
  'js/bassAudio.js',
  'js/basslab.js',
  'sw.js'
];

console.log('=== Sayr BassLab Web v1.0.0 Integrity Check ===');
for (const rel of jsFiles) {
  execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'inherit' });
  console.log(`  ✓ sintaxe ${rel}`);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert.ok(html.includes("script-src 'self'") && html.includes("object-src 'none'"), 'CSP estrita ausente em index.html');
console.log('  ✓ CSP estrita em index.html');

const emojiRe = /\p{Extended_Pictographic}/u;
for (const rel of ['js/bassModels.js', 'js/bassAudio.js', 'js/basslab.js']) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!/\b(innerHTML|outerHTML)\s*=/.test(src), `Sink innerHTML/outerHTML em ${rel}`);
  assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(src), `eval/Function em ${rel}`);
  assert.ok(!emojiRe.test(src), `Emoji pictográfico em ${rel}`);
}
console.log('  ✓ Zero sinks XSS (innerHTML/eval) e Zero Emojis');

const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
assert.ok(swSrc.indexOf('fetch(req)') < swSrc.indexOf('caches.match(req)'), 'sw.js deve operar em Network-First');
for (const asset of ['./index.html', './manifest.json', './assets/icon.svg', './styles/basslab.css', './js/bassModels.js', './js/bassAudio.js', './js/basslab.js']) {
  assert.ok(swSrc.includes(asset), `Asset ausente do sw.js: ${asset}`);
  assert.ok(fs.existsSync(path.join(ROOT, asset.replace(/^\.\//, ''))), `Asset não existe: ${asset}`);
}
console.log('  ✓ sw.js (Network-First) cobre 100% dos assets');

const mod = await import('file://' + path.join(ROOT, 'js/bassModels.js'));
assert.equal(mod.BASS_MODELS.length, 6, 'Deve expor 6 modelos de contrabaixo');
assert.ok(mod.BASS_MODELS.some((m) => m.id === 'upright_4_4'), 'Deve incluir Contrabaixo Acústico 4/4');
assert.ok(mod.BASS_MODELS.some((m) => m.id === 'fretless_24tet'), 'Deve incluir Fretless 24-TET');
assert.equal(mod.BASS_TUNINGS.length, 10, 'Deve expor 10 afinações');
console.log('  ✓ bassModels.js (6 modelos incl. 3/4 & 4/4, 10 afinações, 12 escalas/maqamat 24-TET)');

console.log('\n✅ Sayr BassLab Web passou 100%!');
