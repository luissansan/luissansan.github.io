const COLORS = { a: '#f1a9c5', b: '#9dc9ff' }
const LEFT = 55
const TOP = 30
const WIDTH = 492
const HEIGHT = 392

function pixel({ x, y }) {
  return [LEFT + (x + 240) * WIDTH / 480, TOP + (180 - y) * HEIGHT / 360]
}

export function drawScene(canvas, level, state, sprites = state.actors) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.font = '18px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 1

  function line(x1, y1, x2, y2, color) {
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }

  for (let x = -240; x <= 240; x += 60) {
    const [px] = pixel({ x, y: 0 })
    line(px, TOP, px, TOP + HEIGHT, x === 0 ? '#8596b2' : '#2b3953')
    ctx.fillStyle = '#c9d6ed'
    ctx.fillText(x, px, TOP + HEIGHT + 16)
  }
  ctx.textAlign = 'right'
  for (let y = -180; y <= 180; y += 60) {
    const [, py] = pixel({ x: 0, y })
    line(LEFT, py, LEFT + WIDTH, py, y === 0 ? '#8596b2' : '#2b3953')
    ctx.fillStyle = '#c9d6ed'
    ctx.fillText(y, LEFT - 7, py)
  }
  ctx.fillText('x', LEFT + WIDTH + 31, TOP + HEIGHT + 16)
  ctx.fillText('y', LEFT - 7, TOP - 17)
  ctx.textAlign = 'center'

  for (const actor of Object.values(state.actors)) {
    ctx.lineWidth = 2
    for (let index = 1; index < actor.trail.length; index++) {
      const current = actor.trail[index]
      ctx.setLineDash(current.jump ? [5, 6] : [])
      line(...pixel(actor.trail[index - 1]), ...pixel(current), COLORS[actor.id] + 'aa')
    }
    ctx.setLineDash([])
  }

  function box(object, fill, border, mark) {
    const [x, y] = pixel(object)
    ctx.beginPath()
    ctx.roundRect(x - 15, y - 15, 30, 30, 5)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = border
    ctx.stroke()
    ctx.fillStyle = border
    ctx.fillText(mark, x, y + 1)
  }

  ctx.lineWidth = 2
  for (const goal of level.goals) {
    const [x, y] = pixel(goal)
    ctx.beginPath()
    ctx.arc(x, y, 19, 0, Math.PI * 2)
    ctx.fillStyle = '#163d37'
    ctx.fill()
    ctx.strokeStyle = '#8ee2bd'
    ctx.stroke()
    ctx.fillStyle = '#b7f5d9'
    ctx.fillText(goal.actor.toUpperCase(), x, y + 1)
  }

  for (const wall of level.walls) box(wall, '#443651', '#d2bddf', '▧')
  for (const trap of level.traps) box(trap, '#5d223c', '#ffc0cb', '×')
  if (level.gate) box(level.gate, state.gateOpen ? '#173a34' : '#4a3626', state.gateOpen ? '#8ee2bd' : '#f7cb84', state.gateOpen ? '✓' : '▥')
  if (level.switch) box(level.switch, '#202d49', state.switchOn ? '#8ee2bd' : '#a9bdff', state.switchOn ? '✓' : '◇')
  for (const [index, coin] of level.coins.entries()) {
    if (state.collected.has(index)) continue
    const [x, base] = pixel(coin)
    const y = level.switch && coin.x === level.switch.x && coin.y === level.switch.y ? base + 19 : base
    ctx.fillStyle = '#f6cc69'
    ctx.beginPath()
    ctx.arc(x, y, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#4f341c'
    ctx.fillText('·', x, y)
  }

  for (const actor of Object.values(sprites)) {
    const [x, y] = pixel(actor)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(actor.direction * Math.PI / 180)
    ctx.fillStyle = COLORS[actor.id]
    ctx.strokeStyle = '#090a10'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -18)
    ctx.lineTo(13, 12)
    ctx.lineTo(0, 8)
    ctx.lineTo(-13, 12)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    ctx.fillStyle = '#dce6f7'
    ctx.fillText(actor.id.toUpperCase(), x + 17, y - 14)
  }
}
