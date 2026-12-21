export const width = 800
export const height = 640

type Point = readonly [number, number]
type Context = CanvasRenderingContext2D

// Orthographic Blender renders share a 2× atlas. Each entry holds the source
// rectangle and its position on the assembled machine, in design units.
const parts = {
  console: [0, 0, 646, 190, 87, 388],
  manifold: [0, 194, 487, 423, 175, 38],
  gauge: [650, 0, 195, 285, 429, 41],
  motor: [491, 289, 284, 244, 258, 212],
  tap: [650, 537, 235, 147, 460, 204],
  coil: [0, 621, 183, 204, 68, 238],
  rotor: [187, 621, 190, 189, 285, 239],
  bell: [381, 621, 164, 183, 65, 86],
  lever: [650, 688, 115, 136, 26, 362],
  receiver: [769, 688, 114, 116, 612, 399],
  badge: [549, 537, 56, 56, 352, 306],
  needle: [549, 597, 53, 48, 466, 120],
  drop: [609, 537, 32, 41, 653, 347],
} as const

function ease(t: number) {
  const s = Math.min(1, Math.max(0, t))
  return s * s * (3 - 2 * s)
}

function offset([x, y]: Point, dx: number, dy: number): Point {
  return [x + dx, y + dy]
}

function light(ctx: Context, x: number, y: number, radius: number, colour: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, colour)
  gradient.addColorStop(1, colour.slice(0, 7) + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// Draw the harness underneath the displaced housings. Both ends stay on
// their sockets, even when a scroll reverses partway through the changeover.
function harness(
  ctx: Context,
  from: Point,
  to: Point,
  bend: Point,
  diameter: number,
  insulated = false,
) {
  const [x, y] = from
  const [u, v] = to
  const [dx, dy] = bend
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.bezierCurveTo(x + dx, y + dy, u + dx, v + dy, u, v)
  ctx.lineCap = 'round'
  function stroke(size: number, colour: string) {
    ctx.lineWidth = size
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  stroke(diameter + 2, '#0d0d0f')
  stroke(diameter, insulated ? '#292a2b' : '#bd4000')
  stroke(diameter * 0.76, insulated ? '#5e6064' : '#ff8007')
  stroke(diameter * 0.34, insulated ? '#98999a' : '#ffac43')
  if (insulated) {
    ctx.lineCap = 'butt'
    ctx.setLineDash([1.6, 4.2])
    stroke(diameter - 1, '#090a0db5')
  }
  ctx.restore()
}

function scope(ctx: Context, panel: Point, step: number, rewired: number) {
  ctx.save()
  ctx.translate(...offset(panel, 438, 479))
  ctx.beginPath()
  for (let i = -35; i <= 35; i++) {
    const signal = i * 0.16 - step * 4
    const noise = Math.sin(2.6 * signal) * Math.cos(i * 0.4)
    ctx.lineTo(i, Math.sin(signal) * 7 + noise * (1 - rewired) * 6)
  }
  ctx.lineWidth = 4
  ctx.strokeStyle = '#41acfe55'
  ctx.stroke()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = '#9ae1ff'
  ctx.stroke()
  ctx.restore()
}

function callout(ctx: Context, index: number, pin: Point, label: Point) {
  const [x, y] = label
  const direction = x < pin[0] ? 1 : -1
  ctx.strokeStyle = '#ff931c'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(x + 20 * direction, y)
  const elbow = Math.max(0, Math.min(Math.abs(pin[1] - y), Math.abs(x - pin[0]) - 28))
  ctx.lineTo(pin[0] - direction * elbow, y)
  ctx.lineTo(...pin)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(...pin, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#141416'
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#ff991f'
  ctx.font = 'bold 23px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('0' + (index + 1), x, y + 7)
}

export function makeRenderer(ctx: Context, atlas: HTMLImageElement) {
  function part(name: keyof typeof parts, shift: Point, angle = 0, pivot?: Point) {
    const [left, top, w, h, x, y] = parts[name]
    ctx.save()
    ctx.translate(...shift)
    if (pivot) {
      ctx.translate(...pivot)
      ctx.rotate(angle)
      ctx.translate(-pivot[0], -pivot[1])
    }
    ctx.drawImage(atlas, left * 2, top * 2, w * 2, h * 2, x, y, w, h)
    ctx.restore()
  }

  return function draw(step: number) {
    // Services opens the case, the six house rules identify individual parts,
    // the case study reroutes the leads and contact closes the mechanism.
    const open = ease(step / 1.52) * (1 - ease(step - 8))
    const rewired = ease(step - 7)
    const release = ease((step - 8.6) / 0.4)
    const scale = 1 - open * 0.232
    const focus = Math.round(step) - 2
    const emphasis = 1 - ease(Math.abs(step - focus - 2) * 2)
    const spread = (x: number, y: number): Point => [x * open, y * open]
    const lift = (rule: number) => 1 - ease(Math.abs(step - rule - 1))
    const dial = spread(78 + 20 * lift(1), -86)
    const bell = spread(-95 - 20 * lift(2), -85 - 12 * lift(2))
    const coil = spread(-104 - 25 * lift(3), 17)
    const motor = spread(-9, 8 + 21 * lift(4))
    const tap = spread(115 + 20 * lift(5), -15 - 13 * lift(5))
    const flask = spread(115 + 20 * lift(5), 41)
    const panel = spread(-5, 106 + 17 * lift(6))
    const tubing = spread(-5, -33)
    const slack = 1 - rewired

    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(scale, scale)
    ctx.translate(-383, -309)

    // Soft contact shadow under the two feet.
    ctx.save()
    ctx.translate(...offset(panel, 401, 573))
    ctx.scale(1, 0.103)
    light(ctx, 0, 0, 374, '#000000ec')
    light(ctx, -235, 0, 100, '#000000e5')
    light(ctx, 242, 0, 100, '#000000e5')
    ctx.restore()

    if (open > 0) {
      ctx.save()
      ctx.globalAlpha = ease(open * 4)
      harness(ctx, offset(bell, 196, 242), offset(coil, 196, 268), [-18, 28], 16, true)
      harness(ctx, offset(coil, 213, 266), offset(tubing, 196, 276), [-12, -36], 17, true)
      harness(ctx, offset(tubing, 405, 231), offset(motor, 404, 255), [0, 0], 20, true)
      harness(ctx, offset(tubing, 554, 448), offset(panel, 557, 495), [-19, 23], 13, true)
      harness(ctx, offset(coil, 196, 407), offset(panel, 196, 426), [-4, 5], 19, true)
      harness(ctx, offset(motor, 339, 423), offset(panel, 348, 451), [-11, 27], 17, true)
      harness(ctx, offset(motor, 423, 423), offset(panel, 408, 455), [11, 27], 17, true)
      harness(ctx, offset(tap, 500, 315), offset(dial, 504, 275), [-18, -14], 15, true)
      harness(ctx, offset(motor, 468, 328), offset(tap, 503, 315), [0, 34], 13, true)
      harness(ctx, offset(flask, 650, 495), offset(panel, 658, 517), [-27, 17], 13, true)
      // As the long return loop retracts, the feed runs straight to the valve.
      harness(ctx, offset(bell, 196, 228), offset(tubing, 204, 214), [4, -41 * slack], 12)
      harness(ctx, offset(coil, 218, 391), offset(tubing, 226, 386), [2, 85 * slack - 34], 12)
      harness(ctx, offset(coil, 216, 271), offset(motor, 290, 337), [7, 112 * slack - 58], 8)
      harness(ctx, offset(dial, 508, 242), offset(tap, 590, 270), [120 * slack, 29], 8)
      harness(ctx, offset(panel, 286, 449), offset(motor, 445, 397), [102 * slack, 102 * slack], 8)
      harness(ctx, offset(motor, 475, 351), offset(tap, 587, 280), [35, 184 * slack], 9)
      ctx.restore()
    }

    part('manifold', tubing)
    part('console', panel)
    part('lever', panel, -0.46 * ease(step / 1.1) * (1 - release), [124, 482])
    scope(ctx, panel, step, rewired)
    part('coil', coil)
    part('bell', bell)
    part('tap', tap)
    part('gauge', dial)
    part('needle', dial, 0.36 + 2.58 * (step / 9) + 0.2 * Math.sin(step * 2.4), [504, 154])
    part('motor', motor)
    part('rotor', motor, step * 1.4, [380, 333.8])
    part('badge', motor)
    part('drop', offset(tap, 0, release * release * 77))
    part('receiver', flask)

    ctx.globalCompositeOperation = 'lighter'
    light(ctx, ...offset(coil, 196, 337), 68, '#ff650037')
    light(ctx, ...offset(motor, 380, 333), 122, '#ff78001a')
    ctx.globalAlpha = 0.45 + 0.55 * ease((release - 0.8) * 5)
    light(ctx, ...offset(flask, 669, 455), 59, '#ff750080')
    ctx.restore()

    // The leaders use screen coordinates so their type stays legible as the
    // machine zooms out. Each number corresponds to the matching house rule.
    const markers: [Point, Point][] = [
      [offset(dial, 567, 159), [736, 93]],
      [offset(bell, 97, 174), [44, 109]],
      [offset(coil, 143, 386), [34, 331]],
      [offset(motor, 456, 425), [570, 477]],
      [offset(tap, 634, 274), [760, 237]],
      [offset(panel, 136, 532), [41, 555]],
    ]
    if (markers[focus]) {
      const [[x, y], label] = markers[focus]
      const pin: Point = [width / 2 + (x - 383) * scale, height / 2 + (y - 309) * scale]
      ctx.save()
      ctx.globalAlpha = emphasis
      light(ctx, ...pin, 65, '#ff770050')
      callout(ctx, focus, pin, label)
      ctx.restore()
    }
  }
}
