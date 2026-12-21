import { finish, makeGrain } from './finish'

type Point = [number, number]
type Position = { x: number; y: number; z: number }
type Bounds = { left: number; right: number; back: number; front: number }
type Axis = 'x' | 'z'

const tiers = [
  { end: 89, gap: 0, shift: 0 },
  { end: 146, gap: 8, shift: -58 },
  { end: 203, gap: 9, shift: 36, split: 'x', seam: -22 },
  { end: 263, gap: 11, shift: -28, split: 'z', seam: 32 },
  { end: 310, gap: 8, shift: 35, split: 'x', seam: 55 },
  { end: 360, gap: 10, shift: 0 },
] as const

const ramp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function ease(t: number) {
  const v = ramp(t)
  return v * v * (3 - 2 * v)
}

function bounds(r: number, split?: Axis, seam = 0, half = 0): Bounds {
  const edges = { left: -r, right: r, front: r, back: -r }
  if (split === 'x') {
    if (half === 1) edges.left = seam + 0.95
    else edges.right = seam - 0.95
  } else if (split === 'z') {
    if (half === 1) edges.back = seam + 0.95
    else edges.front = seam - 0.95
  }
  return edges
}

export const width = 700
export const height = 560
const slope = 0.59

// Orthographic projection lets the milled finish follow each physical face
// with a single affine transform. Levels are drawn from the base upwards,
// with each pair of blocks ordered from the far side to the near side.
export function makeRenderer(ctx: CanvasRenderingContext2D) {
  const grain = makeGrain(ctx)

  function draw(step: number) {
    const open = ease(step / 1.65) * (1 - ease(step - 8))
    const rewire = ease(step - 7)
    const orbit = Math.sin((Math.PI * step) / 4.5)
    const yaw = 0.61 + 0.21 * orbit + 0.14 * rewire
    const elevation = 0.31 - 0.09 * open
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const tilt = Math.sin(elevation)
    const up = Math.cos(elevation)
    const scale = 1 / (1 + open * 0.46)
    const spacing = open * 47 - rewire * (1 - open) * 4
    const origin = (level: number) => ({
      x: tiers[level].shift * open * (1 - rewire * 0.6),
      y: level * spacing,
      z: -tiers[level].shift * open * (1 - rewire) * 0.35,
    })
    const component = (level: number, side: number) => {
      const tier = tiers[level]
      const p = origin(level)
      if ('split' in tier) {
        p[tier.split] += side * open * (50 + 22 * focus(level) - 28 * rewire)
      }
      return p
    }
    const focus = (level: number) => 1 - ease(Math.abs(step - level - 2))
    const project = (p: Position, x: number, y: number, z: number): Point => [
      (p.x + x) * cos - (p.z + z) * sin,
      (p.y + y) * up + ((p.x + x) * sin + (p.z + z) * cos) * tilt,
    ]

    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.translate(width / 2, 46)
    ctx.scale(scale, scale)

    function plane(p: Position, top: number, right: boolean, depth: number, incline: number) {
      const [x, y] = project(p, right ? depth : 0, top, right ? 0 : depth)
      const u = right ? sin : cos
      const v = right ? -cos : sin
      ctx.transform(u, v * tilt, -v * incline, up + u * tilt * incline, x, y)
    }

    function block(
      p: Position,
      level: number,
      top: number,
      bottom: number,
      a: Bounds,
      b: Bounds,
      insert = false,
    ) {
      const h = bottom - top
      const highlight = focus(level)
      const r = bottom * slope
      if (top > 0 && !insert) {
        // Upper face, with a recessed seat for the next component.
        ctx.save()
        ctx.transform(cos, sin * tilt, -sin, cos * tilt, ...project(p, 0, top, 0))
        const bevel = ctx.createLinearGradient(a.left, a.back, a.right, a.front)
        bevel.addColorStop(0, '#454748')
        bevel.addColorStop(0.52, '#18191b')
        bevel.addColorStop(1, '#aaacae')
        ctx.fillStyle = bevel
        const w = a.right - a.left
        const d = a.front - a.back
        ctx.fillRect(a.left, a.back, w, d)
        ctx.fillStyle = '#090a0c'
        ctx.fillRect(a.left + 6, a.back + 6, w - 12, d - 12)
        ctx.lineWidth = 1.5
        ctx.strokeStyle = highlight > 0 ? `rgba(255,136,14,${highlight})` : '#ffffff45'
        ctx.strokeRect(a.left + 11, a.back + 11, w - 22, d - 22)
        ctx.fillStyle = '#252627'
        ctx.fillRect(a.left + 15, a.back + 15, w - 30, d - 30)
        ctx.restore()
      }

      for (const right of [true, false]) {
        const from = right ? -a.front : a.left
        const to = right ? -a.back : a.right
        const lowerFrom = right ? -b.front : b.left
        const lowerTo = right ? -b.back : b.right
        const depth = right ? a.right : a.front
        const incline = ((right ? b.right : b.front) - depth) / h
        ctx.save()
        plane(p, top, right, depth, incline)
        ctx.beginPath()
        ctx.moveTo(from, 0)
        ctx.lineTo(to, 0)
        ctx.lineTo(lowerTo, h)
        ctx.lineTo(lowerFrom, h)
        ctx.closePath()
        if (insert) {
          ctx.fillStyle = '#07080a'
          ctx.fill()
          ctx.save()
          ctx.clip()
          ctx.fillStyle = '#ffffff21'
          ctx.fillRect(lowerFrom, h - 2.2, lowerTo - lowerFrom, 0.85)
          if ((level === 2 || level === 5) && !right) {
            ctx.fillStyle = '#fc8006'
            ctx.fillRect(-r * 0.68, h - 3.6, r * (0.45 + rewire), 2.2)
          }
          ctx.restore()
        } else {
          finish(ctx, grain, {
            level,
            right,
            radius: r,
            height: h,
            highlight,
            cut: incline === 0,
            light: orbit * 0.19,
          })
        }
        ctx.restore()
      }
    }

    function wire(start: Point, end: Point, bend: number, colour: string, size: number) {
      const [x1, y1] = start
      const [x2, y2] = end
      const mid = (y2 - y1) * 0.65
      ctx.save()
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.bezierCurveTo(x1 + bend, y1 + mid, x2 + bend, y2 - mid, x2, y2)
      ctx.lineWidth = size + 2
      ctx.strokeStyle = '#070809'
      ctx.stroke()
      ctx.strokeStyle = colour
      ctx.lineWidth = size
      ctx.stroke()
      // Highlight the upper edge of the round cable.
      ctx.beginPath()
      ctx.moveTo(x1 - 0.7, y1 - 0.5)
      ctx.bezierCurveTo(x1 + bend - 0.7, y1 + mid, x2 + bend - 0.7, y2 - mid, x2 - 0.7, y2 - 0.5)
      ctx.strokeStyle = '#ffffff85'
      ctx.lineWidth = 0.75
      ctx.stroke()
      ctx.restore()
    }

    const base = project(origin(5), 0, 360, 0)[1]
    ctx.save()
    ctx.translate(0, base + 18)
    ctx.scale(1, 0.31)
    const shadow = ctx.createRadialGradient(0, 0, 4, 0, 0, 349)
    shadow.addColorStop(0, '#000000')
    shadow.addColorStop(0.49, '#000000cb')
    shadow.addColorStop(1, '#00000000')
    ctx.fillStyle = shadow
    ctx.fillRect(-350, -350, 700, 700)
    ctx.restore()

    for (let level = tiers.length - 1; level >= 0; level--) {
      const tier = tiers[level]
      const top = level ? tiers[level - 1].end + tier.gap : 0
      const bottom = tier.end
      const split = 'split' in tier ? tier.split : undefined
      const seam = 'seam' in tier ? mix(tier.seam, 0, rewire) : 0
      for (const half of split ? [-1, 1] : [0]) {
        const position = component(level, half)
        if (level < tiers.length - 1) {
          const inset = bounds(bottom * slope - 9, split, seam, half)
          block(position, level + 1, bottom - 2, bottom + 11, inset, inset, true)
        }
        block(
          position,
          level,
          top,
          bottom,
          bounds(top * slope, split, seam, half),
          bounds(bottom * slope, split, seam, half),
        )
      }

      if (level && open > 0.01) {
        const previous = tiers[level - 1]
        const r = top * slope - 16
        ctx.save()
        ctx.globalAlpha = ease(open * 3)
        for (const side of [-1, 1]) {
          const from = component(level, side)
          const above = component(level - 1, side)
          const x = side * r * 0.64
          const z = split === 'z' ? x : r
          const toZ = 'split' in previous && previous.split === 'z' ? x * 0.8 : r * 0.86
          const socket = (offset: number) => project(from, x + offset, top, z)
          const plug = (offset: number) =>
            project(above, mix(x * 0.8, x * 0.5, rewire) + offset, top - tier.gap, toZ)
          const slack = side * (1 - rewire)
          if (rewire < 1) {
            ctx.save()
            ctx.globalAlpha *= 1 - rewire
            wire(socket(-9), plug(9), 34 * slack, '#626367', 3.5)
            wire(socket(9), plug(-9), 48 * slack, '#222325', 5)
            ctx.restore()
          }
          wire(socket(0), plug(0), 14 * slack, '#ff8000', 3.6)
        }
        ctx.restore()
      }
    }

    // A leader follows the front-left edge of the part in focus. Its index
    // matches the rule in the editorial column.
    ctx.restore()
    for (let level = 0; level < tiers.length; level++) {
      if (!focus(level)) continue
      const y = tiers[level].end - 17
      const [px, py] = project(component(level, -1), -y * slope + 10, y, y * slope)
      const x = width / 2 + px * scale
      const screenY = 46 + py * scale
      ctx.save()
      ctx.globalAlpha = focus(level)
      ctx.strokeStyle = '#ff932e'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(75, screenY - 24)
      ctx.lineTo(x - 24, screenY - 24)
      ctx.lineTo(x, screenY)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, screenY, 5, 0, 2 * Math.PI)
      ctx.fillStyle = '#ff8917'
      ctx.fill()
      ctx.font = '18px monospace'
      ctx.fillText('0' + (level + 1), 44, screenY - 18)
      ctx.restore()
    }
  }
  return draw
}
