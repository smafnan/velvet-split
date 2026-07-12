/**
 * hero/TitleRack.js — the hero title, rebuilt in 3D so it can be destroyed.
 *
 * This is not "a word that looks like the title": once it is built, it REPLACES
 * the DOM <h1> (HeroScene hides it), so it has to be typographically identical
 * to it — otherwise the swap is visible. That means:
 *   - the same face at its true width and weight (no stretching, no fake bold);
 *     'Kessel 205' is a single static cut declared across the full weight and
 *     stretch range in base.css, so the browser synthesises nothing and Canvas2D
 *     hands back the very same outlines the DOM headline is set in
 *   - the same tracking (.headline is letter-spacing: -0.015em)
 *   - the same two-tone treatment: VELVET solid, SPLIT outlined
 *     (.hero-title-line:last-child is -webkit-text-stroke on transparent)
 *
 * Each letter is an alpha-masked plane of UNIT HEIGHT — geometry is
 * (glyphAspect × 1) — so HeroScene picks the world letter height `L` at refit
 * and just scales/places each mesh. The rack re-fits any viewport without
 * rebuilding a single texture.
 *
 * Layout uses each glyph's TRUE advance, while the plane it is drawn on is
 * padded (so ink and stroke are never clipped). The planes therefore overlap a
 * little — harmless, the overlap is transparent — and the spacing comes out
 * exactly as the browser sets it.
 *
 * Every letter carries the impulse that tumbles it past the lens on the strike.
 * All randomness is rolled ONCE from a fixed seed, so the sequence is a pure
 * function of scroll progress and scrubs backwards perfectly.
 */
import * as THREE from 'three'

const ROWS = [
  { word: 'VELVET', outline: false },
  { word: 'SPLIT', outline: true }, // matches .hero-title-line:last-child
]

const SIZE = 200 // px the glyphs are rasterised at
const TRACKING_EM = -0.015 // == .headline's letter-spacing
const OUTLINE_PX = 2.6 // stroke for the outlined row, at SIZE
const ROW_LEADING = 1.32 // baseline-to-baseline, in CAP heights

const FONT = `400 ${SIZE}px 'Kessel 205', 'Archivo Black', 'Arial Black', sans-serif`

/* deterministic PRNG — the scatter art direction must not change per reload */
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Rasterise one glyph, tight to the shared cap height so every letter sits on
 * the same baseline. White on black: the green channel becomes a correctly
 * antialiased coverage mask (an alphaMap reads green, so a transparent canvas
 * would hand back hard, aliased edges instead).
 */
function glyphTexture(ch, capH, padY, outline) {
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = FONT
  const m = probe.measureText(ch)
  const advance = m.width
  // caps can overhang their advance (and the outline adds half a stroke)
  const inkHalf = Math.max(
    advance / 2,
    m.actualBoundingBoxLeft || 0,
    m.actualBoundingBoxRight || 0
  )
  const padX = padY + (outline ? OUTLINE_PX : 0)

  const W = Math.max(8, Math.ceil(inkHalf * 2 + padX * 2))
  const H = Math.ceil(capH + padY * 2)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, H)

  g.font = FONT
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.translate(W / 2, padY + capH) // sit the glyph on the shared baseline

  if (outline) {
    g.strokeStyle = '#fff'
    g.lineWidth = OUTLINE_PX
    g.lineJoin = 'round'
    g.strokeText(ch, 0, 0)
  } else {
    g.fillStyle = '#fff'
    g.fillText(ch, 0, 0)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 8
  tex.colorSpace = THREE.NoColorSpace // a coverage mask, not colour
  return { tex, aspect: W / H, advance }
}

/**
 * Build the title. Call only AFTER the display face has loaded, or the glyphs
 * get rasterised in the fallback font.
 * Returns { group, letters, rowWidths, rowGap, capFrac } — widths, gap and cap
 * fraction are all in plane-height units.
 */
export function buildTitleRack() {
  const rnd = mulberry32(0x57217e)

  // one shared cap height for the whole title, measured off a flat-topped glyph
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = FONT
  const capH = Math.max(
    1,
    Math.round(probe.measureText('H').actualBoundingBoxAscent || SIZE * 0.72)
  )
  const padY = Math.max(2, Math.round(capH * 0.09)) // room for O/S overshoot
  const planeH = capH + padY * 2
  const capFrac = capH / planeH
  const tracking = (TRACKING_EM * SIZE) / planeH // plane-height units

  const group = new THREE.Group()
  const letters = []
  const rowWidths = []
  let index = 0

  ROWS.forEach(({ word, outline }, row) => {
    const glyphs = [...word].map((ch) => glyphTexture(ch, capH, padY, outline))
    const advances = glyphs.map((gl) => gl.advance / planeH)
    const total = advances.reduce((a, b) => a + b, 0) + tracking * (word.length - 1)
    rowWidths.push(total)

    let cursor = -total / 2
    glyphs.forEach((glyph, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xede7da,
        emissive: 0xede7da,
        emissiveIntensity: 0.5,
        roughness: 0.6,
        metalness: 0,
        alphaMap: glyph.tex,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false, // a lit sign — it must not wash out in the hall fog
        opacity: 0,
      })
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(glyph.aspect, 1), mat)
      mesh.visible = false
      group.add(mesh)

      letters.push({
        mesh,
        mat,
        baseX: cursor + advances[i] / 2, // slot in the word (plane-height units)
        row,
        dep: 0.02 + index * 0.006, // a hair of drag, left to right
        // Strike impulse: hurled at the lens and out to the sides, so the letters
        // clear the frame before the ball behind them swallows it.
        vel: new THREE.Vector3((rnd() - 0.5) * 15, 1.5 + rnd() * 4.5, 7 + rnd() * 12),
        spin: new THREE.Vector3((rnd() - 0.5) * 12, (rnd() - 0.5) * 9, (rnd() - 0.5) * 14),
        delayRnd: rnd(),
      })

      cursor += advances[i] + tracking
      index++
    })
  })

  return {
    group,
    letters,
    rowWidths,
    capFrac,
    rowGap: ROW_LEADING * capFrac, // plane-height units
    // cap height per 1px of font-size — lets HeroScene size the 3D title from
    // the DOM headline's own font-size, so it is a true stand-in at any viewport
    capPerPx: capH / SIZE,
  }
}
