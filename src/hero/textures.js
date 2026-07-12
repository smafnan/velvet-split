/**
 * hero/textures.js — procedural CanvasTextures for the hero scene.
 * Maple lane, marble ball, glow sprites, contact shadows, dust dots.
 * Everything is generated once at init; no assets are loaded.
 */
import * as THREE from 'three'

function canvas2d(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function toTexture(c) {
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Polished maple lane. The lane plane maps v=0 at the pin end (near camera)
 * and v=1 at the foul line end (bowler). CanvasTexture flips Y, so v=0 is
 * the canvas bottom.
 */
export function createLaneTexture(isMobile) {
  const W = isMobile ? 512 : 1024
  const H = isMobile ? 2048 : 4096
  const [c, ctx] = canvas2d(W, H)

  const BOARDS = 15
  const bw = W / BOARDS

  for (let i = 0; i < BOARDS; i++) {
    const x = i * bw
    // per-board maple tint variation
    const l = 0.84 + Math.random() * 0.3
    const r = Math.round(185 * l)
    const g = Math.round(128 * l)
    const b = Math.round(66 * l)
    ctx.fillStyle = `rgb(${r},${g},${b})`
    ctx.fillRect(x, 0, bw + 1, H)

    // wood grain streaks running along the board
    const grains = isMobile ? 24 : 56
    for (let n = 0; n < grains; n++) {
      const gx = x + 2 + Math.random() * (bw - 4)
      const gy = Math.random() * H
      const glen = 90 + Math.random() * 520
      ctx.strokeStyle = Math.random() < 0.55 ? 'rgba(58,32,12,0.10)' : 'rgba(255,224,176,0.07)'
      ctx.lineWidth = 0.8 + Math.random() * 1.6
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.bezierCurveTo(
        gx + (Math.random() * 4 - 2), gy + glen * 0.33,
        gx + (Math.random() * 4 - 2), gy + glen * 0.66,
        gx + (Math.random() * 3 - 1.5), gy + glen
      )
      ctx.stroke()
    }

    // board seam
    ctx.fillStyle = 'rgba(30,16,6,0.55)'
    ctx.fillRect(x - 0.75, 0, 1.5, H)
  }

  // subtle sheen: brighter center, darker edges toward the gutters
  const sheen = ctx.createLinearGradient(0, 0, W, 0)
  sheen.addColorStop(0, 'rgba(0,0,0,0.30)')
  sheen.addColorStop(0.5, 'rgba(255,236,200,0.07)')
  sheen.addColorStop(1, 'rgba(0,0,0,0.30)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, W, H)

  // v → canvas y (flipY: v=0 at canvas bottom)
  const yOf = (v) => (1 - v) * H

  // 7 lane arrows in a V, tips pointing toward the pins (toward v=0)
  ctx.fillStyle = 'rgba(48,25,10,0.85)'
  for (let i = -3; i <= 3; i++) {
    const ax = W / 2 + i * (W / 10)
    const ay = yOf(0.66 - Math.abs(i) * 0.013)
    const s = W * 0.016
    ctx.beginPath()
    ctx.moveTo(ax, ay + s * 2.6)
    ctx.lineTo(ax - s, ay)
    ctx.lineTo(ax + s, ay)
    ctx.closePath()
    ctx.fill()
  }

  // rangefinder dots nearer the foul line
  for (let i = -2; i <= 2; i++) {
    const dx = W / 2 + i * (W / 12)
    const dy = yOf(0.8125)
    ctx.beginPath()
    ctx.arc(dx, dy, W * 0.008, 0, Math.PI * 2)
    ctx.fill()
  }

  // foul line
  ctx.fillStyle = 'rgba(22,11,6,0.9)'
  ctx.fillRect(0, yOf(0.9167) - H * 0.0014, W, H * 0.0028)

  return toTexture(c)
}

/**
 * Deep-red marble swirl for the ball (equirect mapping), with 3 finger holes.
 */
export function createBallTexture(isMobile) {
  const W = isMobile ? 512 : 1024
  const H = W / 2
  const [c, ctx] = canvas2d(W, H)

  ctx.fillStyle = '#0a0a10'
  ctx.fillRect(0, 0, W, H)

  // black dominates; the violet is a vein through it, not a marbling
  const tones = ['#08080c', '#6e3bff', '#0b0b10', '#1c0f42', '#08080c', '#3a1f8f']
  const strokes = isMobile ? 64 : 120
  ctx.lineCap = 'round'
  for (let i = 0; i < strokes; i++) {
    const x0 = Math.random() * W
    const y0 = Math.random() * H
    const amp = 30 + Math.random() * 120
    // precompute the curve once so the wrapped copies match at the seam
    const c1y = y0 - amp * (0.4 + Math.random() * 0.8)
    const c2y = y0 + amp * (0.4 + Math.random() * 0.8)
    const eY = y0 + amp * (Math.random() * 0.8 - 0.4)
    ctx.strokeStyle = tones[i % tones.length]
    ctx.globalAlpha = 0.07 + Math.random() * 0.16
    ctx.lineWidth = 6 + Math.random() * (W * 0.05)
    for (const dx of [-W, 0, W]) {
      ctx.beginPath()
      ctx.moveTo(x0 + dx, y0)
      ctx.bezierCurveTo(x0 + dx + amp, c1y, x0 + dx + amp * 2, c2y, x0 + dx + amp * 3, eY)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1

  // finger holes — two above, thumb below
  const hx = W * 0.30
  const hy = H * 0.42
  const hr = W * 0.016
  const holes = [
    [hx - hr * 2.2, hy - hr * 2.6, hr],
    [hx + hr * 2.2, hy - hr * 2.6, hr],
    [hx, hy + hr * 2.4, hr * 1.25],
  ]
  for (const [x, y, r] of holes) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, '#000000')
    grad.addColorStop(0.75, '#050509')
    grad.addColorStop(1, '#0a0a10')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    // faint rim catch-light
    ctx.strokeStyle = 'rgba(255,235,220,0.10)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(x, y, r, Math.PI * 0.9, Math.PI * 1.7)
    ctx.stroke()
  }

  return toTexture(c)
}

/** Soft warm radial glow (back-light behind the bowler). */
export function createGlowTexture(size = 256) {
  const [c, ctx] = canvas2d(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,208,142,1)')
  g.addColorStop(0.28, 'rgba(240,172,84,0.5)')
  g.addColorStop(0.6, 'rgba(160,86,30,0.14)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return toTexture(c)
}

/** Soft dark disc for fake contact shadows. */
export function createShadowTexture(size = 128) {
  const [c, ctx] = canvas2d(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.4)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return toTexture(c)
}

/** Tiny soft dot for the dust particles. */
export function createDustTexture(size = 64) {
  const [c, ctx] = canvas2d(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,244,224,1)')
  g.addColorStop(0.4, 'rgba(255,244,224,0.45)')
  g.addColorStop(1, 'rgba(255,244,224,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return toTexture(c)
}

/** Cyan gradient strip for the lane edge lighting (soft across its width). */
export function createStripTexture() {
  const [c, ctx] = canvas2d(64, 8)
  const g = ctx.createLinearGradient(0, 0, 64, 0)
  g.addColorStop(0, 'rgba(34,245,255,0)')
  g.addColorStop(0.35, 'rgba(80,240,255,0.8)')
  g.addColorStop(0.5, 'rgba(200,252,255,1)')
  g.addColorStop(0.65, 'rgba(80,240,255,0.8)')
  g.addColorStop(1, 'rgba(34,245,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 8)
  return toTexture(c)
}
