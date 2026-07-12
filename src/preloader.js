/**
 * COTTBUS BOWLING — preloader.js
 * Line-art bowling ball rolls along a baseline toward three pins,
 * the counter tracks real readiness (fonts + window load, 3.5s cap,
 * min 1.4s on screen), the strike lands on "100", the pins scatter,
 * and the overlay wipes away upward. Resolves AFTER the wipe.
 */

const READY_TIMEOUT = 3500
// After a language-switch reload the user already sat through the loader —
// take a fast path instead of replaying the full strike.
const fastReload = (() => {
  try {
    const v = sessionStorage.getItem('vs-fast-preloader')
    if (v) sessionStorage.removeItem('vs-fast-preloader')
    return Boolean(v)
  } catch {
    return false
  }
})()
const MIN_TIME = fastReload ? 350 : 1400

/* Scene geometry (viewBox 320 × 140, baseline at y = 112) */
const BALL_R = 13
const BALL_Y = 98.5
const START_X = 26
const LOOP_END_X = 192
const STRIKE_X = 232
const DEG_PER_PX = 360 / (2 * Math.PI * BALL_R)

const PIN_MARKUP =
  '<path class="pl-pin-body" d="M -4 0 C -7 -4.5 -7.4 -11 -4.2 -16.5 C -2 -20.2 -1.8 -24 -3 -27.5 C -4 -30.8 -2.3 -33.5 0 -33.5 C 2.3 -33.5 4 -30.8 3 -27.5 C 1.8 -24 2 -20.2 4.2 -16.5 C 7.4 -11 7 -4.5 4 0 Z"/>' +
  '<path class="pl-pin-stripe" d="M -2.6 -26 H 2.6"/>' +
  '<path class="pl-pin-stripe" d="M -3 -23.5 H 3"/>'

function buildScene(stage) {
  stage.innerHTML =
    '<svg class="pl-svg" viewBox="0 0 320 140" aria-hidden="true">' +
    '<line class="pl-lane" x1="12" y1="112.75" x2="308" y2="112.75"/>' +
    '<g class="pl-pins">' +
    `<g class="pl-pin" transform="translate(252 112)">${PIN_MARKUP}</g>` +
    `<g class="pl-pin" transform="translate(270 112)">${PIN_MARKUP}</g>` +
    `<g class="pl-pin" transform="translate(288 112)">${PIN_MARKUP}</g>` +
    '</g>' +
    '<g class="pl-ball">' +
    '<g class="pl-ball-rotor">' +
    '<circle class="pl-ball-rim" cx="0" cy="0" r="13"/>' +
    '<g class="pl-holes">' +
    '<circle cx="-3.5" cy="-4" r="1.2"/>' +
    '<circle cx="1.2" cy="-5.2" r="1.2"/>' +
    '<circle cx="0.2" cy="-1" r="1.2"/>' +
    '</g></g></g>' +
    '</svg>'

  return {
    ball: stage.querySelector('.pl-ball'),
    rotor: stage.querySelector('.pl-ball-rotor'),
    pins: Array.from(stage.querySelectorAll('.pl-pin')),
  }
}

export function initPreloader(ctx) {
  const { gsap, reduceMotion } = ctx

  const el = document.querySelector('.preloader')
  if (!el) return Promise.resolve()

  const stage = el.querySelector('[data-fx="preloader"]')
  const countWrap = el.querySelector('.preloader-count')
  const numEl = el.querySelector('.preloader-count-num')
  const label = el.querySelector('.preloader-label')

  /* ---- Real readiness: fonts + window load, capped at 3.5s ---- */
  const winLoad =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((r) => window.addEventListener('load', r, { once: true }))
  const fonts =
    document.fonts && document.fonts.ready
      ? document.fonts.ready.catch(() => {})
      : Promise.resolve()
  const ready = Promise.race([
    Promise.all([winLoad, fonts]),
    new Promise((r) => setTimeout(r, READY_TIMEOUT)),
  ])

  /* ---- Reduced motion: static final state, quick fade, resolve ---- */
  if (reduceMotion) {
    if (numEl) numEl.textContent = '100'
    if (stage) {
      const scene = buildScene(stage)
      if (scene.ball) gsap.set(scene.ball, { x: STRIKE_X, y: BALL_Y })
    }
    return new Promise((resolve) => {
      gsap.to(el, {
        autoAlpha: 0,
        duration: 0.4,
        delay: 0.15,
        ease: 'power2.inOut',
        onComplete: () => {
          el.remove()
          resolve()
        },
      })
    })
  }

  /* ---- Full sequence ---- */
  const scene = stage ? buildScene(stage) : { ball: null, rotor: null, pins: [] }
  const { ball, rotor, pins } = scene

  gsap.set(el, { clipPath: 'inset(0% 0% 0% 0%)' })
  if (ball) gsap.set(ball, { x: START_X, y: BALL_Y })

  /* Rolling loop while loading: ball rolls toward the pins, fades,
     resets, rolls again. Rotation matches travelled distance. */
  let rollTl = null
  if (ball && rotor) {
    rollTl = gsap.timeline({ repeat: -1 })
    rollTl
      .to(ball, { x: LOOP_END_X, duration: 2.1, ease: 'none' }, 0)
      .to(rotor, { rotation: `+=${(LOOP_END_X - START_X) * DEG_PER_PX}`, duration: 2.1, ease: 'none' }, 0)
      .to(ball, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 1.88)
      .set(ball, { x: START_X })
      .to(ball, { opacity: 1, duration: 0.25, ease: 'power1.out' })
  }

  /* Counter drifts toward 92 while waiting; the final ramp to 100
     only happens once the page is actually ready. */
  const cnt = { v: 0 }
  const renderCnt = () => {
    if (numEl) numEl.textContent = String(Math.round(cnt.v))
  }
  const cntTween = gsap.to(cnt, {
    v: 92,
    duration: 3.4,
    ease: 'power2.out',
    onUpdate: renderCnt,
  })

  const minTime = new Promise((r) => setTimeout(r, MIN_TIME))

  return new Promise((resolve) => {
    Promise.all([ready, minTime]).then(() => {
      cntTween.kill()
      if (rollTl) rollTl.kill()

      const finish = gsap.timeline({
        onComplete: () => {
          el.remove()
          resolve()
        },
      })

      /* Final approach: roll from wherever the loop left off into the pins */
      let approach = 0.45
      if (ball && rotor) {
        gsap.set(ball, { opacity: 1 })
        const fromX = Number(gsap.getProperty(ball, 'x')) || START_X
        const dist = Math.max(STRIKE_X - fromX, 12)
        approach = Math.max(0.35, Math.min(0.7, dist / 350))
        finish
          .to(ball, { x: STRIKE_X, duration: approach, ease: 'power2.in' }, 0)
          .to(rotor, { rotation: `+=${dist * DEG_PER_PX}`, duration: approach, ease: 'power2.in' }, 0)
      }

      finish.to(cnt, { v: 100, duration: approach, ease: 'power1.in', onUpdate: renderCnt }, 0)
      finish.add('hit', approach)

      /* Strike: pins scatter, ball rolls through with a tiny squash */
      const scatter = [
        { x: 26, y: -52, r: -110 },
        { x: 46, y: -38, r: 150 },
        { x: 60, y: -20, r: 95 },
      ]
      pins.forEach((pin, i) => {
        const s = scatter[i] || scatter[2]
        finish.to(
          pin,
          {
            x: `+=${s.x}`,
            y: `+=${s.y}`,
            rotation: s.r,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
          },
          'hit'
        )
      })
      if (ball && rotor) {
        finish
          .to(ball, { x: '+=46', duration: 0.7, ease: 'power2.out' }, 'hit')
          .to(rotor, { rotation: `+=${46 * DEG_PER_PX}`, duration: 0.7, ease: 'power2.out' }, 'hit')
          .to(ball, { scaleX: 0.9, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.out' }, 'hit')
      }
      if (countWrap) {
        finish.to(
          countWrap,
          { scale: 1.05, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' },
          'hit'
        )
      }

      /* Exit: content drifts up while the overlay wipes away upward */
      const lift = [stage, countWrap, label].filter(Boolean)
      if (lift.length) {
        finish.to(lift, { y: -36, duration: 0.8, ease: 'expo.inOut' }, 'hit+=0.55')
      }
      finish.to(
        el,
        { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' },
        'hit+=0.55'
      )
    })
  })
}
