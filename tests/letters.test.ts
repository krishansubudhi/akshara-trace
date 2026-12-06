import assert from 'node:assert/strict'
import { SCRIPTS, lettersOf } from '../src/letters.ts'
import { dilate, scoreTrace } from '../src/score.ts'

// Every script gets a real beginner set, with no duplicate letters.
for (const s of SCRIPTS) {
  const ls = lettersOf(s)
  assert.ok(ls.length >= 30, `${s.id} has only ${ls.length} letters`)
  assert.equal(new Set(ls.map((l) => l.char)).size, ls.length, `${s.id} repeats a letter`)
  for (const l of ls) {
    const cp = l.char.codePointAt(0)!
    assert.ok(cp >= s.base && cp < s.base + 0x80, `${s.id}: ${cp.toString(16)} outside its block`)
  }
}
assert.equal(lettersOf(SCRIPTS.find((s) => s.id === 'deva')!)[0].char, 'अ')
assert.equal(lettersOf(SCRIPTS.find((s) => s.id === 'orya')!)[12].char, 'ଗ')

// Scoring: a perfect trace earns 3 stars, a scribble far away earns 0,
// half a letter earns less than a full one.
const n = 20
const letter = new Uint8Array(n * n)
for (let y = 4; y < 16; y++) letter[y * n + 10] = 1 // a vertical bar
assert.equal(scoreTrace(letter, letter, n).stars, 3)
const far = new Uint8Array(n * n)
for (let y = 4; y < 16; y++) far[y * n + 1] = 1
assert.equal(scoreTrace(letter, far, n, 2).stars, 0)
const half = new Uint8Array(n * n)
for (let y = 4; y < 10; y++) half[y * n + 10] = 1
assert.ok(scoreTrace(letter, half, n).coverage < 0.7)
assert.equal(scoreTrace(letter, new Uint8Array(n * n), n).stars, 0)
assert.equal(dilate(letter, n, 1).reduce((a, b) => a + b, 0) > 12, true)
console.log('letters + score: ok')
