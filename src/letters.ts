// The nine Brahmic scripts share one Unicode layout (from ISCII): the same
// offset inside each block is the same sound. So one table of offsets plus a
// per-script skip list gives every script's beginner letter set.

export type Letter = { char: string; sound: string; kind: 'vowel' | 'consonant' }

export type Script = {
  id: string
  name: string // English name shown to parents
  native: string // the script's name in itself
  base: number // start of its Unicode block
  font: string // Google Fonts family
  lang: string // BCP-47 code for speech
  dravidian: boolean // has short e / short o
  skip: number[] // offsets this script lacks or a beginner never needs
  extra?: Array<[number, string]> // offsets kept anyway, with their sound
  rename?: Record<number, string> // offset -> sound when it differs
  append?: Letter[] // letters outside the shared layout
}

const NORTH_VOWELS: Array<[number, string]> = [
  [0x05, 'a'], [0x06, 'aa'], [0x07, 'i'], [0x08, 'ee'], [0x09, 'u'], [0x0a, 'oo'],
  [0x0f, 'e'], [0x10, 'ai'], [0x13, 'o'], [0x14, 'au'],
]
const SOUTH_VOWELS: Array<[number, string]> = [
  [0x05, 'a'], [0x06, 'aa'], [0x07, 'i'], [0x08, 'ee'], [0x09, 'u'], [0x0a, 'oo'],
  [0x0e, 'e'], [0x0f, 'ee'], [0x10, 'ai'], [0x12, 'o'], [0x13, 'oo'], [0x14, 'au'],
]
const CONSONANTS: Array<[number, string]> = [
  [0x15, 'ka'], [0x16, 'kha'], [0x17, 'ga'], [0x18, 'gha'], [0x19, 'nga'],
  [0x1a, 'cha'], [0x1b, 'chha'], [0x1c, 'ja'], [0x1d, 'jha'], [0x1e, 'nya'],
  [0x1f, 'Ta'], [0x20, 'Tha'], [0x21, 'Da'], [0x22, 'Dha'], [0x23, 'Na'],
  [0x24, 'ta'], [0x25, 'tha'], [0x26, 'da'], [0x27, 'dha'], [0x28, 'na'],
  [0x2a, 'pa'], [0x2b, 'pha'], [0x2c, 'ba'], [0x2d, 'bha'], [0x2e, 'ma'],
  [0x2f, 'ya'], [0x30, 'ra'], [0x32, 'la'], [0x33, 'La'], [0x35, 'va'],
  [0x36, 'sha'], [0x37, 'Sha'], [0x38, 'sa'], [0x39, 'ha'],
]

export const SCRIPTS: Script[] = [
  { id: 'deva', name: 'Hindi / Marathi', native: 'देवनागरी', base: 0x0900, font: 'Noto Sans Devanagari', lang: 'hi-IN', dravidian: false, skip: [0x33] },
  {
    id: 'orya', name: 'Odia', native: 'ଓଡ଼ିଆ', base: 0x0b00, font: 'Noto Sans Oriya', lang: 'or-IN', dravidian: false,
    skip: [0x35], rename: { 0x2f: 'ja (ya)' }, append: [{ char: 'ୟ', sound: 'ya', kind: 'consonant' }, { char: 'ୱ', sound: 'wa', kind: 'consonant' }],
  },
  {
    id: 'beng', name: 'Bengali / Assamese', native: 'বাংলা', base: 0x0980, font: 'Noto Sans Bengali', lang: 'bn-IN', dravidian: false,
    skip: [0x33, 0x35], rename: { 0x2f: 'ja (ya)' }, append: [{ char: 'য়', sound: 'ya', kind: 'consonant' }],
  },
  { id: 'gujr', name: 'Gujarati', native: 'ગુજરાતી', base: 0x0a80, font: 'Noto Sans Gujarati', lang: 'gu-IN', dravidian: false, skip: [] },
  { id: 'guru', name: 'Punjabi', native: 'ਗੁਰਮੁਖੀ', base: 0x0a00, font: 'Noto Sans Gurmukhi', lang: 'pa-IN', dravidian: false, skip: [0x33, 0x36, 0x37] },
  {
    id: 'taml', name: 'Tamil', native: 'தமிழ்', base: 0x0b80, font: 'Noto Sans Tamil', lang: 'ta-IN', dravidian: true,
    skip: [0x16, 0x17, 0x18, 0x1b, 0x1d, 0x20, 0x21, 0x22, 0x25, 0x26, 0x27, 0x2b, 0x2c, 0x2d, 0x36],
    extra: [[0x34, 'zha'], [0x31, 'Ra'], [0x29, 'nna']],
  },
  { id: 'telu', name: 'Telugu', native: 'తెలుగు', base: 0x0c00, font: 'Noto Sans Telugu', lang: 'te-IN', dravidian: true, skip: [] },
  { id: 'knda', name: 'Kannada', native: 'ಕನ್ನಡ', base: 0x0c80, font: 'Noto Sans Kannada', lang: 'kn-IN', dravidian: true, skip: [] },
  { id: 'mlym', name: 'Malayalam', native: 'മലയാളം', base: 0x0d00, font: 'Noto Sans Malayalam', lang: 'ml-IN', dravidian: true, skip: [], extra: [[0x34, 'zha'], [0x31, 'Ra']] },
]

export function lettersOf(s: Script): Letter[] {
  const skip = new Set(s.skip)
  const pick = (rows: Array<[number, string]>, kind: Letter['kind']): Letter[] =>
    rows.filter(([o]) => !skip.has(o)).map(([o, sound]) => ({ char: String.fromCodePoint(s.base + o), sound: s.rename?.[o] ?? sound, kind }))
  return [
    ...pick(s.dravidian ? SOUTH_VOWELS : NORTH_VOWELS, 'vowel'),
    ...pick(CONSONANTS, 'consonant'),
    ...pick(s.extra ?? [], 'consonant'),
    ...(s.append ?? []),
  ]
}

export function scriptById(id: string): Script {
  return SCRIPTS.find((s) => s.id === id) ?? SCRIPTS[0]
}
