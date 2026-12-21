// Surface coordinates are in model units. One pass of grain follows the mill
// direction, the other catches the light independently in both axes.
type Context = CanvasRenderingContext2D

export function makeGrain(ctx: Context) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const target = tile.getContext('2d')!
  const image = target.createImageData(tile.width, tile.height)
  let seed = 91
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const value = seed > 2147483647 ? 255 : 0
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value
    image.data[i + 3] = (seed >> 16) & 127
  }
  target.putImageData(image, 0, 0)
  return ctx.createPattern(tile, 'repeat')!
}

function screw(ctx: Context, x: number, y: number, size = 1.6) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  for (const [radius, offset, colour] of [
    [1.12, 0.17, '#ffffff70'],
    [1.1, 0, '#060709'],
    [0.85, 0.12, '#424346'],
    [0.52, 0.08, '#060607'],
  ] as const) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.arc(0, offset, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function grooves(ctx: Context, from: number, to: number, height: number, lit: boolean) {
  for (let x = from; x < to; x += 3.6) {
    ctx.fillStyle = '#030305c9'
    ctx.fillRect(x, 0, 2.1, height)
    ctx.fillStyle = lit ? '#ffffff90' : '#ffffff45'
    ctx.fillRect(x + 2, 0, 0.65, height)
  }
}

function details(ctx: Context, level: number, right: boolean, radius: number, height: number) {
  switch (level) {
    case 1:
      if (!right) {
        for (let i = -4; i <= 4; i++) {
          ctx.fillStyle = i === 0 ? '#ff8614' : '#201f20'
          ctx.fillRect(i * 3.3, height - (i === 0 ? 12 : 8), 1, 10)
        }
      } else {
        screw(ctx, radius - 14, height - 10)
        screw(ctx, 14 - radius, height - 10)
      }
      break
    case 2:
      if (right) {
        grooves(ctx, -radius - 1, radius, height, false)
      } else {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#ffffff44'
          ctx.fillRect(-radius + 21 + i * 5, height - 16, 2.8, 9)
          ctx.fillStyle = i === 0 ? '#ff8218' : '#131415'
          ctx.fillRect(-radius + 21 + i * 5, height - 17, 2.8, 9)
        }
      }
      break
    case 3:
      if (right) {
        ctx.fillStyle = '#090a0b'
        ctx.fillRect(-radius + 34, height - 17, 55, 5)
        ctx.fillStyle = '#ff8214'
        ctx.fillRect(-radius + 36, height - 16, 26, 2.6)
      } else {
        screw(ctx, -radius + 15, height - 11, 2)
        screw(ctx, radius - 15, height - 11, 2)
      }
      break
    case 4:
      if (!right) {
        grooves(ctx, -radius - 1, radius, height, true)
      } else {
        for (let i = 0; i <= 30; i++) {
          ctx.fillStyle = '#ece8df95'
          ctx.fillRect(i * 3.5 - 53, 0, 0.8, i % 5 === 0 ? 10 : 5)
        }
      }
      break
    case 5:
      if (right) {
        screw(ctx, -radius + 18, height - 13, 2)
        screw(ctx, radius - 18, height - 13, 2)
      } else {
        // The river from the original Tisacode mark, etched into the foot.
        ctx.save()
        ctx.translate(-radius + 27, height - 29)
        ctx.scale(0.35, 0.35)
        ctx.beginPath()
        ctx.moveTo(2, 24)
        ctx.bezierCurveTo(-9, -3, 34, 15, 51, 1)
        ctx.bezierCurveTo(55, -2, 58, 2, 54, 5)
        ctx.bezierCurveTo(35, 17, -5, 9, 9, 27)
        ctx.quadraticCurveTo(17, 37, 22, 47)
        ctx.quadraticCurveTo(16, 56, 15, 49)
        ctx.closePath()
        ctx.fillStyle = '#ffffff80'
        ctx.fill()
        ctx.translate(0, -2.5)
        ctx.fillStyle = '#131417'
        ctx.fill()
        ctx.restore()
      }
  }
}

const metals = [
  // lit & shaded faces, from the outer edge to the fold
  [
    ['#fff', '#fff'],
    ['#fff', '#fff'],
  ],
  [
    ['#c1c2c3', '#68696b', '#292a2c'],
    ['#444547', '#1c1c1e', '#525355'],
  ],
  [
    ['#5c5f61', '#383a3c', '#1f2021'],
    ['#77797a', '#404245', '#292b2e'],
  ],
  [
    ['#dadada', '#808082', '#37383a'],
    ['#313337', '#111214', '#242529'],
  ],
  [
    ['#76787a', '#494b4c', '#343536'],
    ['#646467', '#373739', '#1e2022'],
  ],
  [
    ['#838586', '#38383b', '#19191b'],
    ['#2c2c2e', '#101113', '#343537'],
  ],
]

type Surface = {
  level: number
  right: boolean
  radius: number
  height: number
  highlight: number
  light: number
  cut: boolean
}

export function finish(ctx: Context, grain: CanvasPattern, surface: Surface) {
  const { level, right, radius: r, height: h, light, highlight, cut } = surface
  const cap = level === 0
  let colour: CanvasGradient
  if (cut) {
    colour = ctx.createLinearGradient(0, 0, 0, h)
    colour.addColorStop(0, '#383a3b')
    colour.addColorStop(0.4, '#191a1c')
    colour.addColorStop(1, '#08090a')
  } else if (cap) {
    colour = ctx.createLinearGradient(-r, 0, r * 0.7, h * 1.1)
    colour.addColorStop(0, right ? '#ff7600' : '#ffcc64')
    colour.addColorStop(0.6, right ? '#e95500' : '#ff9108')
    colour.addColorStop(1, right ? '#942600' : '#ff6900')
  } else {
    colour = ctx.createLinearGradient(right ? r : -r, -h * 0.5, right ? -r : r, h)
    metals[level][Number(right)].forEach((c, i) => colour.addColorStop(i / 2, c))
  }
  ctx.fillStyle = colour
  ctx.fill()
  ctx.save()
  ctx.clip()
  if (!cap && !cut) {
    const sheen = ctx.createLinearGradient(-r, h, r, 0)
    sheen.addColorStop(0, '#ffffff00')
    sheen.addColorStop(0.24 + light, right ? '#e0e8ff04' : '#fffffc04')
    sheen.addColorStop(0.4 + light, right ? '#e0e8ff0c' : '#fffffc35')
    sheen.addColorStop(0.76 + light, '#ffffff00')
    ctx.fillStyle = sheen
    ctx.fillRect(-r, 0, 2 * r, h)
    if (highlight) {
      ctx.fillStyle = `rgba(255,185,99,${highlight * 0.44})`
      ctx.fillRect(-r, 0, 2 * r, h)
    }
  }
  for (const [u, v, opacity] of [
    [0.55, 0.55, 0.16],
    [11, 0.42, cap ? 0.018 : 0.135],
  ]) {
    ctx.save()
    ctx.scale(u, v)
    ctx.globalAlpha = opacity
    ctx.fillStyle = grain
    ctx.fillRect(-r / u, 0, (2 * r) / u, h / v)
    ctx.restore()
  }
  const bevel = ctx.createLinearGradient(0, 0, 0, h)
  bevel.addColorStop(0, '#ffffff8c')
  bevel.addColorStop(0.035, '#ffffff00')
  bevel.addColorStop(0.935, '#00000000')
  bevel.addColorStop(0.976, '#00000034')
  bevel.addColorStop(1, '#000000bf')
  ctx.fillStyle = bevel
  ctx.fillRect(-r, 0, r * 2, h)
  ctx.lineWidth = 1.4
  ctx.strokeStyle = cut ? '#ffffff25' : cap ? '#ffcc7999' : '#ffffff6b'
  ctx.stroke()
  if (highlight > 0 && !cap) {
    ctx.fillStyle = `rgba(255,125,0,${highlight})`
    ctx.fillRect(-r, 0, r * 2, 2.5)
  }
  if (!cut) details(ctx, level, right, r, h)
  ctx.restore()
}
