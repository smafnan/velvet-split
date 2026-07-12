/**
 * hero/HeroScene.js — the Velvet Split signature sequence.
 *
 * The ball comes at YOU, and the hero title is what stands in its way.
 *
 * The title you see at rest is ALREADY the 3D one: once the rack is built it
 * takes the DOM <h1>'s place (see .hero.has-3d-title in base.css), sitting in
 * exactly the same spot. There is no crossfade and no second title — the very
 * letters you land on are the ones that get destroyed.
 *
 *   rest        the title sits bottom-LEFT; the ball hovers top-right
 *   0.00–0.30   the ball sweeps back down the lane and touches down at the far end
 *   0.02–0.36   the title slides right, along the bottom, into the ball's path
 *   0.30–0.95   the ball rolls straight at the lens, growing
 *   ~0.83       STRIKE — it smashes through the title at close range; the letters
 *               burst apart and tumble out past your head
 *   0.83–0.95   the ball is already on top of you: it swallows the camera whole,
 *               and the page emerges from inside it
 *
 * Everything on screen is a pure function of scrubbed progress t, so scrolling
 * back up runs the strike in reverse — letters reassemble, ball retreats.
 *
 * Owns: #hero-canvas, the ScrollTrigger pin on #hero (+=420%, scrub 0.8),
 * the .hero-ui fade-out and the .takeover crossfade layer.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createLane } from './Lane.js'
import { BALL_RADIUS, createBall } from './Ball.js'
import { buildTitleRack } from './TitleRack.js'
import { createShadowTexture, createDustTexture } from './textures.js'

/* ---- choreography constants (hero progress t in 0..1) ---- */
const DROP_T = 0.3 // ball touches down at the FAR end of the lane
const BALL_END_T = 0.95 // ball has swallowed the lens
const FLY_T = 0.36 // letters have settled into the rack

const CAM_Z = 2 // the camera never moves down the lane — the ball comes to it
const CAM_Y0 = 1.22
const CAM_Y1 = 0.3 // crouches to meet the incoming ball head-on

// The title stands CLOSE — so the ball is already big when it smashes through,
// and swallows the lens a beat later instead of trundling on for half the scroll.
// It is also near enough that the lane's surface projects BELOW the title, so
// the letters stand clear of the floor instead of being clipped into it.
const LETTERS_Z = -1.6
const ROW_DEPTH = 0.12 // lower row a touch further out, so it is struck first
const RACK_FOOT = 0.06 // bottom row's bottom edge, just above the lane
const TITLE_LEFT_NDC = -0.89 // where the title's left edge sits at rest (the gutter)

const FLOAT_P = new THREE.Vector3(1.15, 1.7, -1.05) // hover spot (top-right)
const ARC_C = new THREE.Vector3(1.0, 2.6, -9) // arc that carries it back down the lane
const TOUCH_P = new THREE.Vector3(0.4, BALL_RADIUS, -18) // touchdown, far end
const BALL_END_Z = CAM_Z - 0.1 // ends INSIDE the camera — this is the takeover
const LOOK_FAR = new THREE.Vector3(0, 1, -18)

const DROP_ROT_X = -1.2 // ball's tilt at touchdown; the roll continues from here

const SCATTER_TAU = 1.3 // pseudo-seconds the scatter integrates over
const GRAVITY = -7.5

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth01 = (v) => {
  const u = clamp01(v)
  return u * u * (3 - 2 * u)
}
const lerp = (a, b, u) => a + (b - a) * u

/* Rolled ball: eases in, then cruises. */
const P0 = 0.35
const F_END = P0 * P0 + 2 * P0 * (1 - P0)
const speedProfile = (p) => (p < P0 ? p * p : P0 * P0 + 2 * P0 * (p - P0)) / F_END
/* ...and its exact inverse, so we can ask "when does the ball reach the word?" */
const speedProfileInv = (f) => {
  const n = clamp01(f) * F_END
  return n <= P0 * P0 ? Math.sqrt(n) : P0 + (n - P0 * P0) / (2 * P0)
}

/* The strike is not a hand-tuned number: it is the t at which the ball's own
   roll carries it into the word. Derived, so moving the word or the lane can
   never desynchronise the impact from the scatter. */
const HIT_T =
  DROP_T +
  speedProfileInv((LETTERS_Z - TOUCH_P.z) / (BALL_END_Z - TOUCH_P.z)) *
    (BALL_END_T - DROP_T)

export function initHero(ctx) {
  const { gsap, isMobile, reduceMotion } = ctx
  const hero = document.getElementById('hero')
  const canvas = document.getElementById('hero-canvas')
  if (!hero || !canvas || !gsap) return
  const heroUI = hero.querySelector('.hero-ui')
  const takeover = hero.querySelector('.takeover')

  /* ---- renderer (graceful no-WebGL fallback) ---- */
  // Fragment budget. Resolution is never traded below native (see refit); on the
  // few viewports big enough to blow the budget we drop MSAA instead, which is
  // far cheaper to lose than a global upscale of the whole hero.
  const PIXEL_BUDGET = isMobile ? 1.9e6 : 2.8e6
  const overBudget = window.innerWidth * window.innerHeight > PIXEL_BUDGET

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile && !overBudget,
      powerPreference: 'high-performance',
    })
  } catch (err) {
    document.body.classList.add('no-webgl')
    return
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x08080c, 1)

  /* ---- scene, fog, environment sheen ---- */
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x08080c, 0.035)

  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.35
  pmrem.dispose()
  if (typeof room.dispose === 'function') room.dispose()

  // 47° base FOV: tighter than the classic 55 so off-axis spheres stay round
  const camera = new THREE.PerspectiveCamera(47, 1, 0.05, 70)
  camera.position.set(0, CAM_Y0, CAM_Z)

  /* ---- lane ---- */
  const maxAniso = renderer.capabilities.getMaxAnisotropy()
  const lane = createLane({ isMobile, anisotropy: Math.min(8, maxAniso) })
  scene.add(lane.group)

  /* ---- ball: double-sided, because the camera ends up INSIDE it ---- */
  const ball = createBall(isMobile)
  ball.material.side = THREE.DoubleSide
  scene.add(ball)

  /* ---- atmosphere: hemisphere base + warm spots down the lane ---- */
  scene.add(new THREE.HemisphereLight(0x2b2a45, 0x08080c, 0.75))
  const spotDefs = [
    [0, 4.5, -2, 0, -2, 55],
    [0, 4.6, -5.2, 0, -5.2, 85], // washes the word standing mid-lane
    [-0.7, 4.5, -10, 0, -10, 70],
    [0.7, 4.5, -15.5, 0.2, -15.5, 80],
  ]
  for (const [x, y, z, tx, tz, intensity] of spotDefs) {
    const spot = new THREE.SpotLight(0xdfe6f5, intensity, 20, 0.6, 0.85, 1.6)
    spot.position.set(x, y, z)
    spot.target.position.set(tx, 0, tz)
    scene.add(spot, spot.target)
  }
  const glint = new THREE.PointLight(0xa98bff, 3.4, 5, 2)
  glint.position.set(0, 1.1, 1.4)
  scene.add(glint)

  /* ---- contact shadow under the ball (no shadow maps) ---- */
  const shadowTex = createShadowTexture(128)
  const shadowGeo = new THREE.PlaneGeometry(0.62, 0.62)
  shadowGeo.rotateX(-Math.PI / 2)
  const ballShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })
  const ballShadow = new THREE.Mesh(shadowGeo, ballShadowMat)
  ballShadow.renderOrder = 1
  scene.add(ballShadow)

  /* ---- floating dust, low over the lane (air in the spotlights) ---- */
  const DUST_N = isMobile ? 50 : 120
  const dustBase = new Float32Array(DUST_N * 3)
  const dustPhase = new Float32Array(DUST_N)
  const dustSpeed = new Float32Array(DUST_N)
  for (let i = 0; i < DUST_N; i++) {
    dustBase[i * 3] = (Math.random() * 2 - 1) * 1.4
    dustBase[i * 3 + 1] = Math.random() * 1.5
    dustBase[i * 3 + 2] = -17 + Math.random() * 18
    dustPhase[i] = Math.random() * Math.PI * 2
    dustSpeed[i] = 0.02 + Math.random() * 0.04
  }
  const dustGeo = new THREE.BufferGeometry()
  const dustPos = new THREE.BufferAttribute(dustBase.slice(), 3)
  dustPos.setUsage(THREE.DynamicDrawUsage)
  dustGeo.setAttribute('position', dustPos)
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: createDustTexture(64),
      color: 0xc9d2e4,
      size: 0.028,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  )
  dust.frustumCulled = false
  scene.add(dust)

  function updateDust(time) {
    const pos = dustPos.array
    for (let i = 0; i < DUST_N; i++) {
      const i3 = i * 3
      pos[i3] = dustBase[i3] + Math.sin(time * 0.12 + dustPhase[i]) * 0.16
      pos[i3 + 1] = 0.05 + ((dustBase[i3 + 1] + time * dustSpeed[i]) % 1.5)
      pos[i3 + 2] = dustBase[i3 + 2]
    }
    dustPos.needsUpdate = true
  }

  /* ================================================================
     THE WORD — built once the display face is ready, then re-fitted to
     the viewport (letter height L) on every resize.
     ================================================================ */
  let rack = null
  let L = 0.5 // world height of one letter
  let homeDX = -1 // x offset of the title's RESTING pose (bottom-left)

  const rackPos = new THREE.Vector3()
  const titleEl = hero.querySelector('.hero-title')
  const tagEl = hero.querySelector('.hero-tag')

  /** The camera exactly as it sits at rest — what the title is composed against. */
  const restLook = new THREE.Vector3()
  function restCamera() {
    const c = camera.clone()
    c.updateProjectionMatrix()
    c.position.set(0, CAM_Y0, CAM_Z)
    c.lookAt(restLook.copy(LOOK_FAR).lerp(FLOAT_P, 0.16)) // matches updateAll at t=0
    c.updateMatrixWorld(true)
    return c
  }

  /** Where an on-screen NDC point lands on the plane the title stands on. */
  function unprojectToTitlePlane(cam, ndcX, ndcY, out) {
    out.set(ndcX, ndcY, 0.5).unproject(cam).sub(cam.position).normalize()
    return out
      .multiplyScalar((LETTERS_Z - cam.position.z) / out.z)
      .add(cam.position)
  }

  const projTmp = new THREE.Vector3()

  function fitRack() {
    if (!rack) return
    // The camera holds still, so the title is only ever seen from one distance.
    const dist = CAM_Z - LETTERS_Z
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const visH = 2 * dist * tanHalf
    const visW = visH * camera.aspect
    const halfW = visW / 2
    const widest = Math.max(...rack.rowWidths)

    // Size the 3D title off the DOM headline it is standing in for — its own
    // font-size, converted through the frustum — so it is the same type at the
    // same size on every viewport, not merely something that fits the frame.
    const fontPx = titleEl ? parseFloat(getComputedStyle(titleEl).fontSize) : 0
    const wantCap = ((rack.capPerPx * fontPx) / vh) * visH
    L = wantCap > 0.001 ? wantCap / rack.capFrac : (visH * 0.115) / rack.capFrac
    // ...but never let it run off the sides of a narrow phone
    L = Math.min(L, (visW * 0.9) / widest)
    rack.letters.forEach(({ mesh }) => mesh.scale.setScalar(L))

    // At rest the title is left-aligned exactly where the DOM headline sat; its
    // whole journey is a slide right, into the ball's path. The clamp keeps it
    // travelling leftwards on a narrow phone, where it nearly fills the frame.
    const cam = restCamera()
    const leftPx = titleEl ? titleEl.getBoundingClientRect().left : 0
    const leftNdc = titleEl ? (2 * leftPx) / vw - 1 : TITLE_LEFT_NDC
    const worldLeft = unprojectToTitlePlane(cam, leftNdc, 0, projTmp).x
    homeDX = Math.min(worldLeft + (widest * L) / 2, -0.02 * halfW)

    syncTitleBox(cam)
  }

  /**
   * The 3D title stands on the lane, which is not quite where the DOM headline's
   * box is — on a phone the headline sits below where the lane surface even
   * appears. So rather than bend the 3D title to the DOM, give the (invisible)
   * <h1> the 3D title's screen box: the flex column then flows the kicker above
   * it and the tagline below it, exactly as the design intends, at any viewport.
   */
  function syncTitleBox(cam) {
    if (!titleEl || !tagEl || !rack) return
    const capHalf = (rack.capFrac * L) / 2
    const topY = bottomRowY() + rack.rowGap * L + capHalf
    const screenY = (worldY) =>
      ((1 - projTmp.set(homeDX, worldY, LETTERS_Z).project(cam).y) / 2) * vh

    const top = screenY(topY)
    const bottom = screenY(RACK_FOOT)
    if (!(bottom > top)) return

    const ui = getComputedStyle(heroUI)
    const tagCs = getComputedStyle(tagEl)
    const naturalBottom =
      vh -
      parseFloat(ui.paddingBottom) -
      tagEl.getBoundingClientRect().height -
      parseFloat(tagCs.marginTop)

    titleEl.style.height = `${bottom - top}px`
    titleEl.style.marginBottom = `${Math.max(0, naturalBottom - bottom)}px`
  }

  /** Y of the bottom row's centre — the ball strikes here. */
  function bottomRowY() {
    return RACK_FOOT + (rack.capFrac * L) / 2
  }

  /** World position of a letter's slot in the standing rack. */
  function rackSlot(letter, out) {
    out.set(
      letter.baseX * L,
      bottomRowY() + rack.rowGap * L * (1 - letter.row),
      LETTERS_Z - letter.row * ROW_DEPTH
    )
    return out
  }

  function buildRack() {
    rack = buildTitleRack()
    scene.add(rack.group)
    fitRack()
    // The 3D title now IS the title: stand the DOM <h1> down. It keeps its box
    // and stays in the a11y tree (opacity, not visibility) — it just stops
    // painting, so there is no swap for the eye to catch. This happens while
    // the preloader is still up.
    hero.classList.add('has-3d-title')
  }

  // The glyphs are drawn to canvas, so the face must be loaded first.
  const fontReady = document.fonts
    ? document.fonts
        .load("400 180px 'Archivo Black'")
        .catch(() => {})
        .then(() => document.fonts.ready)
        .catch(() => {})
    : Promise.resolve()

  /* ---- viewport fit ---- */
  let vw = 1
  let vh = 1

  function refit() {
    vw = canvas.clientWidth || window.innerWidth
    vh = canvas.clientHeight || window.innerHeight
    const aspect = vw / Math.max(1, vh)
    // pixel budget: cap the drawing buffer so weak GPUs keep 60fps — but never
    // below 1 CSS pixel, or big desktops get the whole hero bilinearly upscaled
    renderer.setPixelRatio(
      Math.max(
        1,
        Math.min(
          window.devicePixelRatio || 1,
          isMobile ? 1.5 : 2,
          Math.sqrt(PIXEL_BUDGET / Math.max(1, vw * vh))
        )
      )
    )
    renderer.setSize(vw, vh, false)
    camera.aspect = aspect
    // portrait: widen the FOV so the lane + hovering ball still compose at 375px
    camera.fov = 47 + Math.min(Math.max(1 - aspect, 0), 0.8) * 26
    camera.updateProjectionMatrix()

    // The hover spot is a WORLD point, but three's fov is VERTICAL: in portrait
    // the horizontal frustum collapses and a fixed x swings clean out of frame.
    // Park the ball a constant fraction of the way to the right edge instead.
    // The clamp keeps every landscape aspect on the original 1.15 exactly.
    const hoverDepth = CAM_Z - FLOAT_P.z
    const halfW =
      hoverDepth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect
    FLOAT_P.x = Math.min(1.15, halfW * 0.55)
    ARC_C.x = FLOAT_P.x * 0.87

    fitRack()
  }

  /* ================================================================
     BALL — hovers, sweeps back to the far end, then rolls straight at
     the lens until it swallows it.
     ================================================================ */
  const ballPos = new THREE.Vector3()
  const lookTmp = new THREE.Vector3()

  function poseBall(t, w, time) {
    if (t < DROP_T) {
      // pullback: quadratic bezier from the hover spot back down to the far end
      const u = smooth01(t / DROP_T)
      const iu = 1 - u
      ballPos.x = iu * iu * FLOAT_P.x + 2 * iu * u * ARC_C.x + u * u * TOUCH_P.x
      ballPos.y = iu * iu * FLOAT_P.y + 2 * iu * u * ARC_C.y + u * u * TOUCH_P.y
      ballPos.z = iu * iu * FLOAT_P.z + 2 * iu * u * ARC_C.z + u * u * TOUCH_P.z
      ballPos.y += w * 0.07 * Math.sin(time * 0.9) // idle bob, fades as you scroll
      ball.rotation.set(DROP_ROT_X * u, -0.9, 0)
      return
    }

    // the roll: one continuous run from the foul line into the lens
    const p = clamp01((t - DROP_T) / (BALL_END_T - DROP_T))
    const d = speedProfile(p)
    const rollZ = TOUCH_P.z + (BALL_END_Z - TOUCH_P.z) * d
    ballPos.set(
      TOUCH_P.x * (1 - Math.pow(d, 2.1)), // hooks to dead centre before impact
      BALL_RADIUS,
      rollZ
    )
    // rolling toward the lens (+z): rotation.x = Δz / R. True roll, and it
    // carries the drop's terminal tilt so the seam at DROP_T is continuous.
    ball.rotation.set(DROP_ROT_X + (rollZ - TOUCH_P.z) / BALL_RADIUS, -0.9, 0)
  }

  /* ================================================================
     THE TITLE — sits bottom-left at rest, slides right along the bottom
     into the ball's path, and bursts when the ball comes through it.
     ================================================================ */
  function poseLetters(t) {
    if (!rack) return

    for (const letter of rack.letters) {
      const { mesh, mat } = letter
      rackSlot(letter, rackPos)

      // the strike ripples outward from the ball's contact point (lane centre, low)
      const dx = rackPos.x
      const dy = rackPos.y - bottomRowY()
      const delay = Math.sqrt(dx * dx + dy * dy) * 0.02 + letter.delayRnd * 0.012
      const s = clamp01((t - HIT_T - delay) / (1 - HIT_T))

      if (s > 0) {
        // BURST — ballistic tumble out past the lens, clearing the way for the ball
        const tau = s * SCATTER_TAU
        mesh.position.set(
          rackPos.x + letter.vel.x * tau,
          rackPos.y + letter.vel.y * tau + 0.5 * GRAVITY * tau * tau,
          rackPos.z + letter.vel.z * tau
        )
        mesh.rotation.set(letter.spin.x * tau, letter.spin.y * tau, letter.spin.z * tau)
        mat.opacity = 1 - smooth01((s - 0.72) / 0.28)
        mesh.visible = mat.opacity > 0.01
        continue
      }

      // THE SLIDE — the resting title, travelling right. It never fades in: at
      // t = 0 it is simply sitting where the hero title has always sat.
      const u = smooth01((t - letter.dep) / (FLY_T - letter.dep))
      mesh.position.set(rackPos.x + homeDX * (1 - u), rackPos.y, rackPos.z)
      mesh.rotation.set(0, 0, 0)
      mat.opacity = 1
      mesh.visible = true
    }
  }

  /* ================================================================
     TAKEOVER — the page emerges from inside the ball.
     ================================================================ */
  let tkOpacity = -1
  if (takeover) {
    takeover.style.background = 'var(--bg-1, #0b0b11)'
    takeover.style.opacity = '0'
    takeover.style.visibility = 'hidden'
  }

  function updateFade(t) {
    if (!takeover) return
    const o = smooth01((t - 0.92) / 0.07)
    if (Math.abs(o - tkOpacity) < 0.004) return
    tkOpacity = o
    takeover.style.opacity = o.toFixed(3)
    takeover.style.visibility = o > 0 ? 'visible' : 'hidden'
  }

  /* ---- hero UI fade-out over t 0..0.07 ---- */
  let lastUiP = -1
  function updateUI(t) {
    if (!heroUI) return
    const p = smooth01(t / 0.07)
    if (Math.abs(p - lastUiP) < 0.002) return
    lastUiP = p
    gsap.set(heroUI, { opacity: 1 - p, y: -vh * 0.07 * p, force3D: true })
  }

  /* ================================================================
     REDUCED MOTION — one static frame: ball hovering over the lane,
     no pin, no scrub, DOM title left alone.
     ================================================================ */
  if (reduceMotion) {
    ball.rotation.set(0.2, -0.9, 0)
    const staticRender = () => {
      refit() // recomputes FLOAT_P.x for this aspect — must run first
      ball.position.copy(FLOAT_P)
      camera.position.set(0, CAM_Y0, CAM_Z)
      lookTmp.lerpVectors(LOOK_FAR, FLOAT_P, 0.15)
      camera.lookAt(lookTmp)
      renderer.render(scene, camera)
    }
    staticRender()
    let raf = 0
    window.addEventListener('resize', () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        staticRender()
      })
    })
    return
  }

  /* ================================================================
     FRAME UPDATE — everything derives from progress t.
     ================================================================ */
  let prevT = 0
  let lastT = 0
  let lastTime = 0
  let shakeE = 0

  function updateAll(t, time, dtSec) {
    lastT = t
    lastTime = time

    // camera impulses at touchdown and — hard — at the strike
    if ((prevT - DROP_T) * (t - DROP_T) < 0) shakeE = Math.max(shakeE, 0.4)
    if ((prevT - HIT_T) * (t - HIT_T) < 0) shakeE = Math.max(shakeE, 1)
    prevT = t
    if (dtSec > 0) {
      shakeE *= Math.exp(-5.5 * dtSec)
      if (shakeE < 0.001) shakeE = 0
    }
    // damp the shake to nothing as the ball swallows the lens — the camera has
    // to sit dead still inside the sphere or the takeover judders
    const sh = shakeE * (1 - smooth01((t - 0.86) / 0.06))

    // idle life fades out as the scrub begins
    const w = 1 - Math.min(1, t * 12)

    poseBall(t, w, time)
    ball.position.copy(ballPos)
    poseLetters(t)

    // contact shadow (fades while the ball is airborne)
    const height = Math.max(0, ballPos.y - BALL_RADIUS)
    ballShadow.position.set(ballPos.x, 0.012, ballPos.z)
    ballShadowMat.opacity = 0.55 * clamp01(1 - height * 2)
    const ss = 1 + height * 0.6
    ballShadow.scale.set(ss, 1, ss)

    updateDust(time)

    // Camera: holds its ground, and stays HIGH through the strike so the title
    // reads low in frame — where the hero title has always sat — and the ball
    // comes through it down there. Only once it has hit does the camera drop to
    // the ball's own height, which is what lets the ball swallow the lens.
    const cu = smooth01((t - (HIT_T - 0.05)) / 0.16)
    const shX = sh * 0.04 * Math.sin(time * 43.7)
    const shY = sh * 0.03 * Math.sin(time * 51.3 + 1.7)
    camera.position.set(
      w * 0.05 * Math.sin(time * 0.23) + shX,
      lerp(CAM_Y0, CAM_Y1, cu) + w * 0.03 * Math.sin(time * 0.17 + 1) + shY,
      CAM_Z
    )

    // gaze: down the lane, then locking onto the ball as it bears down on us
    lookTmp.copy(LOOK_FAR)
    lookTmp.lerp(ballPos, Math.max(cu, 0.16 * w))
    lookTmp.x += w * 0.1 * Math.sin(time * 0.19 + 0.7)
    lookTmp.y += w * 0.05 * Math.sin(time * 0.13)
    camera.lookAt(lookTmp)
    camera.rotation.z += sh * 0.008 * Math.sin(time * 37.1) + w * 0.008 * Math.sin(time * 0.21)

    updateUI(t)
    updateFade(t)

    renderer.render(scene, camera)
  }

  /* ================================================================
     SCROLL DRIVE — pin #hero, scrub. The loop runs while the hero is on
     screen: through the pin, and at rest at the top of the page.
     ================================================================ */
  const drive = { p: 0 }
  let running = false

  const tick = (time, deltaTime) => {
    updateAll(drive.p, time, Math.min(deltaTime / 1000, 0.05))
  }

  function setRunning(on) {
    if (on === running) return
    running = on
    if (on) gsap.ticker.add(tick)
    else gsap.ticker.remove(tick)
  }

  // ScrollTrigger's isActive is `progress > 0 && progress < 1`, so it is FALSE
  // at rest at the top — where the idle bob, the dust and the breathing camera
  // still have to run. Anything but "parked past the end" means keep rendering.
  const wantsFrames = (self) => !!self && (self.isActive || self.progress < 0.5)

  const tween = gsap.to(drive, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: '+=420%',
      pin: true,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        setRunning(wantsFrames(self))
        // settle exactly on the boundary state when the pin releases
        if (!self.isActive) updateAll(self.progress > 0.5 ? 1 : 0, lastTime, 0)
      },
      // While pinned, ScrollTrigger freezes #hero's box at hard inline px, so a
      // resize is only really applied at the next refresh — after our own resize
      // listener has already run against the stale box. Re-fit off the refresh.
      onRefresh: () => {
        refit()
        if (!running) updateAll(lastT, lastTime, 0)
      },
    },
  })
  const st = tween.scrollTrigger

  refit()
  updateAll(0, 0, 0) // first frame (idle scene behind the preloader)

  fontReady.then(() => {
    buildRack()
    updateAll(lastT, lastTime, 0) // draw the letters into the current frame
  })

  // ScrollTrigger never fires onToggle at progress 0 (its update block is
  // skipped when progress hasn't changed), so the loop has to be primed here.
  if (st) {
    setRunning(wantsFrames(st))
    if (!running) updateAll(st.progress > 0.5 ? 1 : 0, 0, 0)
  }

  /* ---- resize (incl. iOS URL-bar): full refit, redraw if paused ---- */
  let resizeRaf = 0
  window.addEventListener('resize', () => {
    if (resizeRaf) return
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0
      refit()
      if (!running) updateAll(lastT, lastTime, 0)
    })
  })

  /* ---- WebGL context loss ---- */
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    setRunning(false)
  })
  canvas.addEventListener('webglcontextrestored', () => {
    refit()
    if (wantsFrames(st)) setRunning(true)
    else updateAll(lastT, lastTime, 0)
  })
}
