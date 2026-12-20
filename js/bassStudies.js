// @ts-check
/**
 * bassStudies.js — Trilhas Praticas Modais & Microtonais para Sayr BassLab Web (v1.2.0)
 * 6 estudos guiados cobrindo Maqamat 24-TET, fretless neutro, Simandl acustico e groove modal.
 */

export const BASS_GUIDED_STUDIES = Object.freeze([
  {
    id: 'study_rast_fretless',
    level: 'Base 24-TET',
    titlePt: '1. Rast Fretless · Terça Neutra (E½♭)',
    titleEn: '1. Fretless Rast · Neutral Third (E½♭)',
    focusPt: 'Ancore o C grave (corda solta/casa 3) e deslize até o E½♭ sem vibrato excessivo até estabilizar os batimentos com o Drone 3:2.',
    focusEn: 'Anchor low C and slide into E½♭ with minimal vibrato until beats stabilize against the 3:2 drone.',
    modelId: 'fretless_24tet',
    tuningId: 'std_4',
    scaleId: 'rast',
    rootQ: 0,
    bpm: 84,
    grooveId: 'pedal_ostinato',
    articulation: 'fretless_mwah',
    showMicroGuides: true
  },
  {
    id: 'study_bayati_ostinato',
    level: 'Base 24-TET',
    titlePt: '2. Bayati em Ré · Ostinato D–E½♭–F–G',
    titleEn: '2. Bayati on D · D–E½♭–F–G Ostinato',
    focusPt: 'Explore a segunda neutra (E½♭) como nota de passagem apoiada na corda Ré solta e resolva no Ghammaz (Sol).',
    focusEn: 'Use the neutral second (E½♭) as a passing tone anchored on open D and resolve to the Ghammaz (G).',
    modelId: 'fretless_24tet',
    tuningId: 'std_4',
    scaleId: 'bayati',
    rootQ: 4,
    bpm: 92,
    grooveId: 'pedal_ostinato',
    articulation: 'fingerstyle',
    showMicroGuides: true
  },
  {
    id: 'study_hijaz_5string',
    level: 'Intermediário',
    titlePt: '3. Hijaz 5 Cordas · Segunda Aumentada',
    titleEn: '3. 5-String Hijaz · Augmented Second',
    focusPt: 'Use a corda Si grave (B0) para dar peso ao salto característico de 3 semitons entre o 2º grau bemol e a 3ª maior.',
    focusEn: 'Use the low B string to ground the characteristic 3-semitone leap between flat-2 and major-3.',
    modelId: 'electric_5',
    tuningId: 'std_5',
    scaleId: 'hijaz',
    rootQ: 4,
    bpm: 98,
    grooveId: 'maqsum',
    articulation: 'pick',
    showMicroGuides: false
  },
  {
    id: 'study_kurd_walking',
    level: 'Intermediário',
    titlePt: '4. Kurd & Frígio · Walking Modal',
    titleEn: '4. Kurd & Phrygian · Modal Walking',
    focusPt: 'Conecte tônica, 2ª menor e 5ª justa em semínimas contínuas mantendo articulação uniforme entre cordas soltas e presas.',
    focusEn: 'Connect tonic, minor second, and fifth in steady quarter notes with even tone across open and fretted strings.',
    modelId: 'electric_4',
    tuningId: 'std_4',
    scaleId: 'kurd',
    rootQ: 4,
    bpm: 108,
    grooveId: 'walking',
    articulation: 'fingerstyle',
    showMicroGuides: false
  },
  {
    id: 'study_nahawand_upright',
    level: 'Acústico',
    titlePt: '5. Nahawand Acústico 3/4 · Simandl 1-2-4',
    titleEn: '5. Upright 3/4 Nahawand · Simandl 1-2-4',
    focusPt: 'Pratique digitação Simandl (1-2-4) em primeira e meia posição enfatizando a sensível melódica e o arco sustentado.',
    focusEn: 'Practice Simandl (1-2-4) fingering in half and first position emphasizing melodic pull and sustained arco.',
    modelId: 'upright_3_4',
    tuningId: 'std_4',
    scaleId: 'nahawand',
    rootQ: 0,
    bpm: 78,
    grooveId: 'walking',
    articulation: 'arco',
    showMicroGuides: false
  },
  {
    id: 'study_saba_micro',
    level: 'Avançado 24-TET',
    titlePt: '6. Saba Microtonal · Quarta Diminuta (G♭)',
    titleEn: '6. Microtonal Saba · Diminished Fourth (G♭)',
    focusPt: 'Controle a tensão íntima do tricorde D–E½♭–F–G♭ no fretless mantendo o polegar de pivô estável no braço.',
    focusEn: 'Control the intimate tension of D–E½♭–F–G♭ on fretless with a steady thumb pivot along the neck.',
    modelId: 'fretless_24tet',
    tuningId: 'std_4',
    scaleId: 'saba',
    rootQ: 4,
    bpm: 72,
    grooveId: 'pedal_ostinato',
    articulation: 'fretless_mwah',
    showMicroGuides: true
  }
]);
