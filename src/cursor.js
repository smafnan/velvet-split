/**
 * COTTBUS BOWLING — cursor.js
 * Bowling-ball cursor for fine pointers (only called when !ctx.isTouch).
 * Glossy disc with three finger holes and a fixed specular arc; the
 * hole group rotates with accumulated horizontal travel so the ball
 * visibly ROLLS, with velocity-based y-squash and overshoot decay.
 * Over links it becomes an outlined ring + dot; over [data-magnetic]
 * it snaps into the element center.
 */

const SIZE = 28
const CENTER = SIZE / 2
const LERP = 0.16
const ROLL_FACTOR = 0.6 // fraction of physically-true rotation — calmer
const DEG_PER_PX = (360 / (Math.PI * SIZE)) * ROLL_FACTOR

const CURSOR_MARKUP =
  '<div class="cursor-inner">' +
  `<svg class="cursor-svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" aria-hidden="true">` +
  '<defs>' +
  '<radialGradient id="cbCursorSheen" cx="0.35" cy="0.28" r="0.95">' +
  '<stop offset="0" stop-color="#3a4152"/>' +
  '<stop offset="0.55" stop-color="#181c26"/>' +
  '<stop offset="1" stop-color="#0a0c11"/>' +
  '</radialGradient>' +
  '</defs>' +
  `<circle class="c-disc" cx="${CENTER}" cy="${CENTER}" r="12.5" fill="url(#cbCursorSheen)" stroke="rgba(242,239,230,0.5)" stroke-width="1"/>` +
  '<g class="c-rotor" fill="rgba(242,239,230,0.85)">' +
  '<circle cx="11.2" cy="10.6" r="1.25"/>' +
  '<circle cx="16.2" cy="9.5" r="1.25"/>' +
  '<circle cx="15.3" cy="13.7" r="1.25"/>' +
  '</g>' +
  '<path class="c-spec" d="M 7.2 9.4 A 8.8 8.8 0 0 1 12.8 5.4" fill="none" stroke="rgba(242,239,230,0.6)" stroke-width="1.4" stroke-linecap="round"/>' +
  `<circle class="c-dot" cx="${CENTER}" cy="${CENTER}" r="2.2" fill="#e8a33d"/>` +
  '</svg>' +
  '</div>'

export function initCursor(ctx) {
  const { gsap, reduceMotion } = ctx

  const root = document.querySelector('.cursor')
  if (!root) return

  document.body.classList.add('has-cursor')
  root.innerHTML = CURSOR_MARKUP

  const inner = root.querySelector('.cursor-inner')
  const svg = root.querySelector('.cursor-svg')
  const rotor = root.querySelector('.c-rotor')

  const setX = gsap.quickSetter(root, 'x', 'px')
  const setY = gsap.quickSetter(root, 'y', 'px')

  const pos = { x: 0, y: 0 }
  const target = { x: 0, y: 0 }
  let started = false
  let hoverEl = null
  let stickEl = null
  let pressed = false
  let spin = 0
  let angVel = 0
  let squash = 0

  const applyState = () => {
    root.classList.toggle('is-link', !!hoverEl)
    const scale = (hoverEl ? 1.6 : 1) * (pressed ? 0.85 : 1)
    if (reduceMotion) {
      gsap.set(inner, { scale })
    } else {
      gsap.to(inner, { scale, duration: 0.25, ease: 'power3.out', overwrite: 'auto' })
    }
  }

  /* ---- Position: first pointermove initializes (no jump from 0,0) ---- */
  window.addEventListener(
    'pointermove',
    (e) => {
      target.x = e.clientX
      target.y = e.clientY
      if (!started) {
        started = true
        pos.x = target.x
        pos.y = target.y
        setX(pos.x)
        setY(pos.y)
        gsap.to(root, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' })
      }
      if (reduceMotion) {
        setX(target.x)
        setY(target.y)
      }
    },
    { passive: true }
  )

  /* ---- Hover states (delegated) ---- */
  document.addEventListener('pointerover', (e) => {
    const t = e.target instanceof Element ? e.target.closest('a, button, [data-hover]') : null
    hoverEl = t
    stickEl = t && t.matches('[data-magnetic], .nav-cta') ? t : null
    applyState()
  })

  window.addEventListener('pointerdown', () => {
    pressed = true
    applyState()
  })
  window.addEventListener('pointerup', () => {
    pressed = false
    applyState()
  })
  window.addEventListener('blur', () => {
    pressed = false
    applyState()
  })

  /* ---- Fade out when the pointer leaves the window ---- */
  document.documentElement.addEventListener('pointerleave', () => {
    if (started) gsap.to(root, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' })
  })
  document.documentElement.addEventListener('pointerenter', () => {
    if (started) gsap.to(root, { autoAlpha: 1, duration: 0.25, ease: 'power2.out' })
  })

  /* ---- Reduced motion: direct dot-follow, no rolling/squash ---- */
  if (reduceMotion) return

  /* ---- Ticker: lerp follow + rolling + squash ---- */
  gsap.ticker.add(() => {
    if (!started) return

    let tx = target.x
    let ty = target.y
    if (stickEl && stickEl.isConnected) {
      const r = stickEl.getBoundingClientRect()
      if (r.width) {
        tx = r.left + r.width / 2
        ty = r.top + r.height / 2
      }
    }

    const dt = gsap.ticker.deltaRatio(60)
    const k = 1 - Math.pow(1 - LERP, dt)
    const px = pos.x
    const py = pos.y
    pos.x += (tx - pos.x) * k
    pos.y += (ty - pos.y) * k
    setX(pos.x)
    setY(pos.y)

    const dx = pos.x - px
    const dy = pos.y - py

    /* Roll: angular velocity chases per-frame travel, so the ball keeps
       turning briefly after the pointer stops (overshoot decay). */
    angVel += (dx * DEG_PER_PX - angVel) * Math.min(1, 0.16 * dt)
    spin += angVel
    gsap.set(rotor, { rotation: spin, svgOrigin: `${CENTER} ${CENTER}` })

    /* Weight: tiny y-squash at speed */
    const speed = Math.hypot(dx, dy)
    const targetSquash = Math.min(speed * 0.028, 0.22)
    squash += (targetSquash - squash) * 0.18
    gsap.set(svg, {
      scaleY: 1 - squash,
      scaleX: 1 + squash * 0.55,
      transformOrigin: '50% 50%',
    })
  })
}
