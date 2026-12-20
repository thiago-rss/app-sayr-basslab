// @ts-check
/**
 * bassSessionMidi.js — Paridade .sayrpack (sayrpack/v1) + Web MIDI / MPE 14-bit para Sayr BassLab Web v1.1
 * Zero dependências externas · Anti-Prototype Pollution · CSP-safe · Zero Emojis
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Remove recursivamente chaves perigosas (anti-Prototype Pollution).
 * @param {unknown} val
 * @param {number} depth
 * @returns {any}
 */
function sanitizeObject(val, depth = 0) {
  if (depth > 8 || val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map((item) => sanitizeObject(item, depth + 1));
  const out = Object.create(null);
  for (const [k, v] of Object.entries(val)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    out[k] = sanitizeObject(v, depth + 1);
  }
  return out;
}

/**
 * Constrói um envelope sayrpack/v1 interoperável com o Portal Sayr Audio Labs e Sayr Studio macOS.
 * @param {Record<string, any>} state
 */
export function buildBassSayrpack(state) {
  return {
    schema: 'sayrpack/v1',
    kind: 'session',
    app: 'sayr-basslab',
    appVersion: '1.1.0',
    createdAt: new Date().toISOString(),
    title: `Sayr BassLab · ${String(state.scaleId || 'major').toUpperCase()}`,
    session: {
      entityId: String(state.scaleId || 'major'),
      rootQ: ((Math.trunc(Number(state.rootQ) || 0) % 24) + 24) % 24,
      a4Hz: Math.max(415, Math.min(446, Math.round(Number(state.a4Hz) || 440))),
      bpm: Math.max(48, Math.min(200, Math.round(Number(state.bpm) || 96))),
      lang: String(state.lang || 'pt'),
      themeId: String(state.themeId || 'damascus_oud'),
      archId: String(state.archId || 'fluid')
    },
    basslab: {
      modelId: String(state.modelId || 'electric_4'),
      tuningId: String(state.tuningId || 'std_4'),
      articulation: String(state.articulation || 'fingerstyle'),
      subLevel: Math.max(0, Math.min(1, Number(state.subLevel ?? 0.35))),
      grooveId: String(state.grooveId || 'walking'),
      showScale: Boolean(state.showScale),
      showOpenHalo: Boolean(state.showOpenHalo),
      showSimandl: Boolean(state.showSimandl),
      showMicroGuides: Boolean(state.showMicroGuides)
    }
  };
}

/**
 * Faz parse e valida um arquivo .sayrpack (ou JSON de sessão Sayr) retornando um patch seguro.
 * @param {string} rawText
 * @returns {{ ok: boolean, patch?: Record<string, any>, error?: string }}
 */
export function parseBassSayrpack(rawText) {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'Empty payload' };
  }
  if (rawText.length > 2 * 1024 * 1024) {
    return { ok: false, error: 'Payload too large' };
  }
  let parsed;
  try {
    parsed = sanitizeObject(JSON.parse(rawText));
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid root object' };
  }
  const schema = String(parsed.schema || '');
  if (schema && schema !== 'sayrpack/v1' && schema !== 'oudpack/v1') {
    return { ok: false, error: `Unsupported schema: ${schema}` };
  }
  const ses = (parsed.session && typeof parsed.session === 'object') ? parsed.session : parsed;
  const bl = (parsed.basslab && typeof parsed.basslab === 'object') ? parsed.basslab : {};

  /** @type {Record<string, any>} */
  const patch = {};
  const rawEntity = ses.entityId || ses.maqamId || ses.scaleId;
  if (typeof rawEntity === 'string' && rawEntity.trim()) {
    patch.scaleId = rawEntity.trim().replace(/^maqam_/, '');
  }
  if (Number.isFinite(Number(ses.rootQ))) {
    patch.rootQ = ((Math.trunc(Number(ses.rootQ)) % 24) + 24) % 24;
  }
  if (Number.isFinite(Number(ses.a4Hz))) {
    patch.a4Hz = Math.max(415, Math.min(446, Math.round(Number(ses.a4Hz))));
  }
  if (Number.isFinite(Number(ses.bpm))) {
    patch.bpm = Math.max(48, Math.min(200, Math.round(Number(ses.bpm))));
  }
  if (typeof ses.lang === 'string') patch.lang = ses.lang;
  if (typeof ses.themeId === 'string') patch.themeId = ses.themeId;
  if (typeof ses.archId === 'string') patch.archId = ses.archId;

  if (typeof bl.modelId === 'string') patch.modelId = bl.modelId;
  if (typeof bl.tuningId === 'string') patch.tuningId = bl.tuningId;
  if (typeof bl.articulation === 'string') patch.articulation = bl.articulation;
  if (Number.isFinite(Number(bl.subLevel))) patch.subLevel = Math.max(0, Math.min(1, Number(bl.subLevel)));
  if (typeof bl.grooveId === 'string') patch.grooveId = bl.grooveId;
  if (typeof bl.showScale === 'boolean') patch.showScale = bl.showScale;
  if (typeof bl.showOpenHalo === 'boolean') patch.showOpenHalo = bl.showOpenHalo;
  if (typeof bl.showSimandl === 'boolean') patch.showSimandl = bl.showSimandl;
  if (typeof bl.showMicroGuides === 'boolean') patch.showMicroGuides = bl.showMicroGuides;

  return { ok: true, patch };
}

/**
 * Decodifica uma mensagem MIDI bruta com suporte a Pitch Bend 14-bit por canal (MPE / microtonal).
 * @param {Uint8Array | number[]} data
 * @param {Float32Array} channelBendSemitones
 * @param {number} [bendRangeSemitones=2]
 * @returns {{ type: 'on' | 'off' | 'bend' | 'other', channel: number, midiFloat?: number, velocity?: number, bendSemitones?: number }}
 */
export function parseBassMidiMessage(data, channelBendSemitones, bendRangeSemitones = 2) {
  if (!data || data.length < 2) return { type: 'other', channel: 0 };
  const status = data[0] & 0xf0;
  const channel = data[0] & 0x0f;
  const d1 = data[1] & 0x7f;
  const d2 = data.length > 2 ? (data[2] & 0x7f) : 0;

  if (status === 0xe0) {
    // 14-bit Pitch Bend (0..16383, centro 8192)
    const raw14 = (d2 << 7) | d1;
    const norm = (raw14 - 8192) / 8192;
    const semi = norm * bendRangeSemitones;
    if (channelBendSemitones && channel < channelBendSemitones.length) {
      channelBendSemitones[channel] = semi;
    }
    return { type: 'bend', channel, bendSemitones: semi };
  }

  if (status === 0x90 && d2 > 0) {
    const bend = (channelBendSemitones && channel < channelBendSemitones.length)
      ? channelBendSemitones[channel]
      : 0;
    return {
      type: 'on',
      channel,
      midiFloat: d1 + bend,
      velocity: Math.max(0.15, Math.min(1, d2 / 127))
    };
  }

  if (status === 0x80 || (status === 0x90 && d2 === 0)) {
    return { type: 'off', channel, midiFloat: d1 };
  }

  return { type: 'other', channel };
}

/**
 * Controlador Web MIDI / MPE 14-bit para o navegador (com degradação elegante quando indisponível).
 * @param {{ onNoteOn: (midiFloat: number, velocity: number) => void, onStatus?: (info: { connected: boolean, inputs: number, mpeMode: boolean }) => void }} opts
 */
export function createBassMidiController(opts) {
  const channelBend = new Float32Array(16);
  let mpeMode = false;
  /** @type {any} */
  let midiAccess = null;

  function bindInputs() {
    if (!midiAccess) return 0;
    let count = 0;
    for (const input of midiAccess.inputs.values()) {
      count += 1;
      input.onmidimessage = (ev) => {
        const range = mpeMode ? 48 : 2;
        const parsed = parseBassMidiMessage(ev.data, channelBend, range);
        if (parsed.type === 'on' && typeof parsed.midiFloat === 'number') {
          opts.onNoteOn(parsed.midiFloat, parsed.velocity ?? 0.85);
        }
      };
    }
    opts.onStatus?.({ connected: true, inputs: count, mpeMode });
    return count;
  }

  async function connect() {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
      opts.onStatus?.({ connected: false, inputs: 0, mpeMode });
      return { ok: false, inputs: 0 };
    }
    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      midiAccess.onstatechange = () => bindInputs();
      const inputs = bindInputs();
      return { ok: true, inputs };
    } catch {
      opts.onStatus?.({ connected: false, inputs: 0, mpeMode });
      return { ok: false, inputs: 0 };
    }
  }

  function setMpeMode(enabled) {
    mpeMode = Boolean(enabled);
    channelBend.fill(0);
    opts.onStatus?.({ connected: Boolean(midiAccess), inputs: midiAccess ? midiAccess.inputs.size : 0, mpeMode });
  }

  return {
    connect,
    setMpeMode,
    isConnected: () => Boolean(midiAccess),
    isMpeMode: () => mpeMode
  };
}

/**
 * Gera um arquivo MIDI SMF-0 (.mid) com Pitch Bend 14-bit para notas microtonais do groove ativo.
 * @param {{ degrees: number[], stepsQ: number[], rootQ: number, bpm: number, repeats?: number }} opts
 * @returns {Uint8Array}
 */
export function buildBassGrooveMidiBytes({ degrees, stepsQ, rootQ = 0, bpm = 96, repeats = 2 }) {
  const safeDegrees = Array.isArray(degrees) && degrees.length ? degrees : [0, -1, 4, -1];
  const safeSteps = Array.isArray(stepsQ) && stepsQ.length ? stepsQ : [0, 4, 8, 10, 14, 18, 22];
  const safeBpm = Math.max(48, Math.min(200, Math.round(Number(bpm) || 96)));
  const safeRepeats = Math.max(1, Math.min(8, Math.round(Number(repeats) || 2)));
  const ppq = 480;
  const stepTicks = ppq / 2;
  const tempoUs = Math.round(60000000 / safeBpm);

  /** @type {number[]} */
  const track = [];
  const pushVlq = (val) => {
    let v = Math.max(0, Math.trunc(val));
    const bytes = [v & 0x7f];
    v >>= 7;
    while (v > 0) {
      bytes.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    track.push(...bytes);
  };

  pushVlq(0);
  track.push(0xff, 0x51, 0x03, (tempoUs >> 16) & 0xff, (tempoUs >> 8) & 0xff, tempoUs & 0xff);
  pushVlq(0);
  track.push(0xc0, 33);

  let pendingDelta = 0;
  const baseMidi = 24 + (rootQ / 2);
  for (let rep = 0; rep < safeRepeats; rep += 1) {
    for (let i = 0; i < safeDegrees.length; i += 1) {
      const deg = safeDegrees[i];
      if (deg < 0) {
        pendingDelta += stepTicks;
        continue;
      }
      const stepQ = safeSteps[deg % safeSteps.length] || 0;
      const midiFloat = baseMidi + stepQ / 2;
      const note = Math.max(24, Math.min(72, Math.round(midiFloat)));
      const fracSemi = midiFloat - note;
      const bend14 = Math.max(0, Math.min(16383, Math.round(8192 + (fracSemi / 2) * 8192)));
      pushVlq(pendingDelta);
      track.push(0xe0, bend14 & 0x7f, (bend14 >> 7) & 0x7f);
      pushVlq(0);
      track.push(0x90, note, 100);
      pushVlq(Math.round(stepTicks * 0.85));
      track.push(0x80, note, 0);
      pendingDelta = stepTicks - Math.round(stepTicks * 0.85);
    }
  }
  pushVlq(pendingDelta);
  track.push(0xff, 0x2f, 0x00);

  const len = track.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,
    0x00, 0x01,
    (ppq >> 8) & 0xff, ppq & 0xff,
    0x4d, 0x54, 0x72, 0x6b,
    (len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff
  ];
  return new Uint8Array([...header, ...track]);
}
