import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { scoreTrace, type Score } from './score'

type Pt = [number, number] // 0..1 in board units
const GRID = 96 // scoring grid, cells per side
const INK = 0.075 // stroke width as a share of the board: a child's finger

export type TraceHandle = { clear: () => void; check: () => Score }

type Props = { char: string; font: string; fontReady: boolean; onInk: (has: boolean) => void }

// Where the glyph goes so it fills ~70% of a square of side `size`, centred.
function placeGlyph(ctx: CanvasRenderingContext2D, char: string, font: string, size: number) {
  ctx.font = `500 100px "${font}"`
  const m = ctx.measureText(char)
  const L = m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight
  const A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent
  const w = Math.max(1, L + R), h = Math.max(1, A + D)
  const s = Math.min((0.7 * size) / w, (0.7 * size) / h)
  ctx.font = `500 ${100 * s}px "${font}"`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  return { x: size / 2 - ((R - L) * s) / 2, y: size / 2 - ((D - A) * s) / 2 }
}

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Pt[][], size: number, color: string) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = INK * size
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const st of strokes) {
    if (st.length === 1) {
      ctx.beginPath()
      ctx.arc(st[0][0] * size, st[0][1] * size, (INK * size) / 2, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    ctx.beginPath()
    st.forEach(([x, y], i) => (i ? ctx.lineTo(x * size, y * size) : ctx.moveTo(x * size, y * size)))
    ctx.stroke()
  }
}

function mask(draw: (ctx: CanvasRenderingContext2D) => void): Uint8Array {
  const c = document.createElement('canvas')
  c.width = c.height = GRID
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  draw(ctx)
  const px = ctx.getImageData(0, 0, GRID, GRID).data
  const out = new Uint8Array(GRID * GRID)
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4 + 3] > 110 ? 1 : 0
  return out
}

export const TraceBoard = forwardRef<TraceHandle, Props>(function TraceBoard({ char, font, fontReady, onInk }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Pt[][]>([])
  const drawing = useRef(false)

  const paint = () => {
    const c = canvas.current
    if (!c) return
    const css = c.clientWidth
    const dpr = window.devicePixelRatio || 1
    if (c.width !== Math.round(css * dpr)) c.width = c.height = Math.round(css * dpr)
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, css, css)
    // guide lines, like a school copybook
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 1
    ctx.setLineDash([6, 6])
    for (const f of [0.15, 0.5, 0.85]) {
      ctx.beginPath()
      ctx.moveTo(0, css * f)
      ctx.lineTo(css, css * f)
      ctx.stroke()
    }
    ctx.setLineDash([])
    if (fontReady) {
      const p = placeGlyph(ctx, char, font, css)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(char, p.x, p.y)
    }
    drawStrokes(ctx, strokes.current, css, 'rgba(234, 88, 12, 0.85)')
  }

  useEffect(() => {
    strokes.current = []
    onInk(false)
    paint()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, font, fontReady])

  useEffect(() => {
    const ro = new ResizeObserver(() => paint())
    if (canvas.current) ro.observe(canvas.current)
    return () => ro.disconnect()
  })

  useImperativeHandle(ref, () => ({
    clear() {
      strokes.current = []
      onInk(false)
      paint()
    },
    check() {
      const letter = mask((ctx) => {
        const p = placeGlyph(ctx, char, font, GRID)
        ctx.fillStyle = '#000'
        ctx.fillText(char, p.x, p.y)
      })
      const ink = mask((ctx) => drawStrokes(ctx, strokes.current, GRID, '#000'))
      return scoreTrace(letter, ink, GRID)
    },
  }))

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }

  return (
    <canvas
      ref={canvas}
      aria-label={`Trace the letter ${char}`}
      className="block aspect-square w-full touch-none rounded-3xl bg-white shadow-inner ring-4 ring-amber-200"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drawing.current = true
        strokes.current.push([at(e)])
        onInk(true)
        paint()
      }}
      onPointerMove={(e) => {
        if (!drawing.current) return
        strokes.current[strokes.current.length - 1].push(at(e))
        paint()
      }}
      onPointerUp={() => (drawing.current = false)}
      onPointerCancel={() => (drawing.current = false)}
    />
  )
})
