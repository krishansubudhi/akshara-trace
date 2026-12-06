// Scoring a trace: two binary masks on a small square grid, no model.
// coverage  = how much of the letter the child's strokes went over
// precision = how much of the child's ink stayed on (or near) the letter

export type Score = { coverage: number; precision: number; stars: 0 | 1 | 2 | 3 }

export function dilate(mask: Uint8Array, n: number, r: number): Uint8Array {
  if (r <= 0) return mask.slice()
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!mask[y * n + x]) continue
      for (let dy = -r; dy <= r; dy++) {
        const yy = y + dy
        if (yy < 0 || yy >= n) continue
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx
          if (xx < 0 || xx >= n || dx * dx + dy * dy > r * r) continue
          out[yy * n + xx] = 1
        }
      }
    }
  }
  return out
}

function overlap(a: Uint8Array, b: Uint8Array): number {
  let k = 0
  for (let i = 0; i < a.length; i++) if (a[i] && b[i]) k++
  return k
}

function count(a: Uint8Array): number {
  let k = 0
  for (let i = 0; i < a.length; i++) if (a[i]) k++
  return k
}

export function scoreTrace(letter: Uint8Array, ink: Uint8Array, n: number, tolerance = 3): Score {
  const letterCells = count(letter)
  const inkCells = count(ink)
  if (!letterCells || !inkCells) return { coverage: 0, precision: 0, stars: 0 }
  const coverage = overlap(letter, dilate(ink, n, 1)) / letterCells
  const precision = overlap(ink, dilate(letter, n, tolerance)) / inkCells
  let stars: Score['stars'] = 0
  if (coverage >= 0.82 && precision >= 0.88) stars = 3
  else if (coverage >= 0.7 && precision >= 0.8) stars = 2
  else if (coverage >= 0.55 && precision >= 0.7) stars = 1
  return { coverage, precision, stars }
}
