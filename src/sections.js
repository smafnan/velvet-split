/**
 * COTTBUS BOWLING — sections.js
 * Owned by: sections agent.
 * Scroll-driven animation + runtime decoration for everything below the hero:
 * intro (line masks, odometer stats, chip cascade, pin scatter, marquee),
 * preise (card rise, digit roll, 3D tilt, kids rows), events (disco air,
 * neon flicker, blur-in cards), gastro (word stagger, menu rows),
 * zeiten (drawing rules), kontakt (giant reveal + footer-giant parallax).
 *
 * Contract: initSections(ctx) — uses ctx.gsap / ctx.ScrollTrigger only,
 * never imports gsap. ctx.lenis is null when reduceMotion. All DOM
 * decoration happens before any ScrollTrigger is created.
 */

const EASE = 'expo.out'

export function initSections(ctx) {
  const { gsap, ScrollTrigger, reduceMotion, isTouch, isMobile } = ctx

  const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel))

  /* ---------------------------------------------------------- helpers -- */

  /**
   * Screen-reader text: aria-label is unreliable on generic elements
   * (span/p/h2), so give split-up content a real, visually-hidden copy.
   */
  function srText(el, text) {
    const s = document.createElement('span')
    s.className = 'u-visually-hidden'
    s.textContent = text
    el.prepend(s)
  }

  /** Wrap each .headline-line's content in a masked inner span. */
  function maskLines(container) {
    if (!container) return []
    const lines = $$('.headline-line', container)
    if (!lines.length) return []
    const label = container.textContent.trim().replace(/\s+/g, ' ')
    const inners = lines.map((line) => {
      const inner = document.createElement('span')
      inner.className = 'line-inner'
      while (line.firstChild) inner.appendChild(line.firstChild)
      line.appendChild(inner)
      line.classList.add('line-mask')
      line.setAttribute('aria-hidden', 'true')
      return inner
    })
    srText(container, label)
    return inners
  }

  /** Signature masked line-by-line rise (optionally with a skew settle). */
  function lineReveal(container, { skew = 0, start = 'top 78%' } = {}) {
    if (reduceMotion || !container) return
    const inners = maskLines(container)
    if (!inners.length) return
    gsap.fromTo(
      inners,
      { yPercent: 112, skewY: skew },
      {
        yPercent: 0,
        skewY: 0,
        duration: 1.1,
        ease: EASE,
        stagger: 0.09,
        clearProps: 'transform',
        scrollTrigger: { trigger: container, start, toggleActions: 'play none none reverse' },
      }
    )
  }

  /** Split an element's plain text into word spans (aria-safe). */
  function splitWords(el) {
    const label = el.textContent.trim().replace(/\s+/g, ' ')
    const words = label.split(' ')
    el.textContent = ''
    srText(el, label)
    return words.map((w, i) => {
      const s = document.createElement('span')
      s.className = 'word'
      s.textContent = w
      s.setAttribute('aria-hidden', 'true')
      el.appendChild(s)
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '))
      return s
    })
  }

  /**
   * Elements whose CSS declares `transition: transform` (e.g. .btn,
   * .event-card) would fight GSAP's per-frame writes. Suspend the CSS
   * transition while GSAP owns the element, restore it afterwards.
   */
  const suspendTransition = (els) => els.forEach((el) => (el.style.transition = 'none'))
  const restoreTransition = (els) => els.forEach((el) => (el.style.transition = ''))

  /** Shared entrance for solitary section buttons (transition-safe). */
  function animateButton(btn) {
    if (!btn || reduceMotion) return
    suspendTransition([btn])
    gsap.fromTo(
      btn,
      { autoAlpha: 0, y: 20 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.8,
        ease: EASE,
        clearProps: 'transform',
        onComplete: () => restoreTransition([btn]),
        scrollTrigger: {
          trigger: btn,
          start: 'top 92%',
          toggleActions: 'play none none reverse',
          // GSAP re-owns the transform while reversing — silence the CSS transition
          onLeaveBack: () => suspendTransition([btn]),
        },
      }
    )
  }

  /** Gentle fade-up for kickers — the connective tissue between sections. */
  function initKickers() {
    if (reduceMotion) return
    $$('.section .kicker').forEach((k) => {
      gsap.fromTo(
        k,
        { autoAlpha: 0, y: 16 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: EASE,
          scrollTrigger: { trigger: k, start: 'top 88%', toggleActions: 'play none none reverse' },
        }
      )
    })
  }

  /* ------------------------------------------------------- 01 · intro -- */

  const PIN_SVG =
    '<svg viewBox="0 0 24 60" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M12 2c3.2 0 5.4 2.6 5.4 6 0 2.9-1.5 5.3-2.4 8-.7 2.2-.6 4.6.5 7 1.7 3.7 4 6.9 4 12 0 8-3.3 13-7.5 13S4.5 43 4.5 35c0-5.1 2.3-8.3 4-12 1.1-2.4 1.2-4.8.5-7-.9-2.7-2.4-5.1-2.4-8 0-3.4 2.2-6 5.4-6Z" stroke="currentColor" stroke-width="1.3"/>' +
    '<path d="M7.9 20.5h8.2M7.5 24h9" stroke="#e8a33d" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>' +
    '</svg>'

  const PIN_LAYOUT = [
    { x: 82, y: 3 }, { x: 76, y: 11 }, { x: 88, y: 11 },
    { x: 70, y: 19 }, { x: 82, y: 19 }, { x: 94, y: 19 },
    { x: 88, y: 27 },
  ]

  const PIN_SCATTER = [
    { x: -130, y: 50, r: -150 }, { x: -60, y: 120, r: 95 },
    { x: 150, y: 70, r: 210 }, { x: -190, y: 180, r: -250 },
    { x: 70, y: 160, r: 165 }, { x: 220, y: 140, r: -120 },
    { x: 20, y: 240, r: 305 },
  ]

  function buildPins(mount) {
    if (!mount) return
    const pins = PIN_LAYOUT.map((pos) => {
      const el = document.createElement('div')
      el.className = 'fx-pin'
      el.setAttribute('aria-hidden', 'true')
      el.innerHTML = PIN_SVG
      el.style.left = pos.x + '%'
      el.style.top = pos.y + '%'
      mount.appendChild(el)
      return el
    })

    if (reduceMotion) {
      // Static final state: already scattered, quieter.
      pins.forEach((p, i) => {
        const s = PIN_SCATTER[i]
        gsap.set(p, { x: s.x * 0.5, y: s.y * 0.5, rotation: s.r * 0.35, opacity: 0.4 })
      })
      return
    }

    gsap.set(pins, { opacity: 0.55 })
    // The payoff of the hero's ball: an offscreen impact scatters the rack.
    // One paused timeline, so scrolling back up sweeps the pins back into
    // their rack — the effect works in both directions.
    const scatter = gsap.timeline({ paused: true })
    pins.forEach((p, i) => {
      const s = PIN_SCATTER[i]
      scatter.to(
        p,
        { x: s.x, y: s.y, rotation: s.r, duration: 1.1 + (i % 3) * 0.28, ease: EASE },
        i * 0.035
      )
    })
    scatter.to(pins, { opacity: 0.35, duration: 1.6, ease: 'power2.out' }, 0.25)
    ScrollTrigger.create({
      trigger: mount.closest('.section'),
      start: 'top 55%',
      onEnter: () => scatter.play(),
      onLeaveBack: () => scatter.reverse(),
    })
  }

  /** Scoreboard odometer: one reel of digits per character. */
  function buildOdometer(valueEl) {
    const target = String(valueEl.dataset.count || valueEl.textContent.trim())
    valueEl.textContent = ''
    srText(valueEl, target)
    return target.split('').map((ch) => {
      const digit = document.createElement('span')
      digit.className = 'stat-digit'
      digit.setAttribute('aria-hidden', 'true')
      const reel = document.createElement('span')
      reel.className = 'stat-digit-reel'
      const n = Number(ch)
      const seq = n === 0
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
        : Array.from({ length: n + 1 }, (_, i) => i)
      seq.forEach((d) => {
        const s = document.createElement('span')
        s.textContent = String(d)
        reel.appendChild(s)
      })
      digit.appendChild(reel)
      valueEl.appendChild(digit)
      return { reel, steps: seq.length - 1 }
    })
  }

  function initIntro() {
    const section = $('.section-intro')
    if (!section) return

    lineReveal($('.headline-intro', section))
    buildPins($('[data-fx="pins"]', section))

    const stats = $$('.stat', section)
    const chips = $$('.intro-features li', section)
    const copyP = $('.intro-copy > p', section)

    if (reduceMotion) {
      // Static scoreboard: final numbers, nothing hidden.
      $$('.stat-value', section).forEach((v) => {
        v.textContent = v.dataset.count || v.textContent
      })
      return
    }

    if (copyP) {
      gsap.fromTo(
        copyP,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: copyP, start: 'top 85%', toggleActions: 'play none none reverse' },
        }
      )
    }

    // Feature chips cascade with a tiny rotation settle.
    if (chips.length) {
      chips.forEach((c, i) => gsap.set(c, { autoAlpha: 0, y: 18, rotation: i % 2 ? 2.5 : -2.5 }))
      gsap.to(chips, {
        autoAlpha: 1,
        y: 0,
        rotation: 0,
        duration: 0.7,
        ease: EASE,
        stagger: 0.06,
        clearProps: 'transform',
        scrollTrigger: { trigger: $('.intro-features', section), start: 'top 86%', toggleActions: 'play none none reverse' },
      })
    }

    // Scoreboard moment.
    if (stats.length) {
      // color-only flash: a text-shadow here would be clipped into boxes by
      // the odometer reels' overflow clip
      const flash = (el) =>
        gsap.fromTo(
          el,
          { color: '#e8a33d' },
          { color: '#f2efe6', duration: 0.7, ease: 'power2.out', clearProps: 'color' }
        )

      gsap.set(stats, { autoAlpha: 0, y: 32 })
      const statData = stats.map((stat) => ({
        stat,
        value: $('.stat-value', stat),
        reels: buildOdometer($('.stat-value', stat)),
      }))

      // One paused timeline: reels roll up on enter and unroll again when
      // scrolling back above the stats — a fully reversible scoreboard.
      const roll = gsap.timeline({ paused: true })
      statData.forEach(({ stat, value, reels }, i) => {
        const at = i * 0.12
        roll.to(stat, { autoAlpha: 1, y: 0, duration: 0.8, ease: EASE }, at)
        const rollDur = 0.9 + Math.max(...reels.map((r) => r.steps)) * 0.06
        reels.forEach((r, d) => {
          roll.to(
            r.reel,
            { y: -r.steps + 'em', duration: rollDur, ease: EASE },
            at + 0.15 + d * 0.08
          )
        })
        roll.call(() => flash(value), null, at + 0.15 + rollDur * 0.82)
      })
      ScrollTrigger.create({
        trigger: $('.stats', section),
        start: 'top 82%',
        onEnter: () => roll.play(),
        onLeaveBack: () => roll.reverse(),
      })
    }
  }

  /* ------------------------------------------------------ marquee ------ */

  function initMarquee() {
    const marquee = $('.marquee')
    const track = marquee && $('.marquee-track', marquee)
    const base = track && track.firstElementChild
    if (!base) return

    // Duplicate content until one seamless unit covers the viewport, then
    // double it so the wrap point is invisible.
    const w0 = Math.max(base.getBoundingClientRect().width, 1)
    const copies = Math.max(2, Math.ceil((window.innerWidth * 1.2) / w0) + 1)
    for (let i = 0; i < copies * 2 - 1; i++) track.appendChild(base.cloneNode(true))

    let unitWidth = 0
    const measure = () => {
      unitWidth = track.scrollWidth / 2
    }
    measure()
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure)
    window.addEventListener('resize', measure)

    if (reduceMotion) return // static strip

    let x = 0
    let vel = 0
    let lastY = window.scrollY
    let active = true

    ScrollTrigger.create({
      trigger: marquee.closest('.section') || marquee,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        active = self.isActive
      },
    })

    const BASE_SPEED = isMobile ? 55 : 75 // px/s drift

    gsap.ticker.add((time, deltaTime) => {
      const dt = Math.min(deltaTime / 1000, 0.05)
      // Scroll-velocity reactivity: fast scrolling whips the strip along.
      let raw = 0
      if (ctx.lenis) {
        raw = ctx.lenis.velocity || 0
      } else {
        const yNow = window.scrollY
        raw = yNow - lastY
        lastY = yNow
      }
      vel += (Math.min(Math.abs(raw), 120) - vel) * 0.07 // smooth attack + decay
      if (!active) return
      x -= (BASE_SPEED + Math.min(vel * 16, 1100)) * dt
      if (unitWidth > 0 && -x >= unitWidth) x += unitWidth
      track.style.transform = 'translate3d(' + x + 'px,0,0)'
    })
  }

  /* ------------------------------------------------------ 02 · preise -- */

  function initPreise() {
    const section = $('.section-preise')
    if (!section) return

    lineReveal($('.headline', section))

    const cards = $$('.price-card', section)
    const featured = $('.price-card-featured', section)

    // Wrap price digits for the scoreboard roll (also done for reduceMotion?
    // no — keep the plain text there, nothing to animate).
    if (!reduceMotion) {
      const digitsByCard = new Map()
      cards.forEach((card) => {
        const num = $('.price-num', card)
        if (!num) return
        const text = num.textContent
        num.textContent = ''
        srText(num, text)
        const digits = text.split('').map((chr) => {
          const s = document.createElement('span')
          s.className = 'digit'
          s.textContent = chr
          s.setAttribute('aria-hidden', 'true')
          num.appendChild(s)
          return s
        })
        digitsByCard.set(card, digits)
        gsap.set(digits, { yPercent: 112 })
      })

      const others = cards.filter((c) => c !== featured)
      others.forEach((c, i) => gsap.set(c, { autoAlpha: 0, y: 64, rotation: i % 2 ? 1.6 : -1.6 }))
      if (featured) gsap.set(featured, { autoAlpha: 0, y: 72, rotation: 1.2 })

      const tl = gsap.timeline({
        scrollTrigger: { trigger: $('.price-grid', section), start: 'top 78%', toggleActions: 'play none none reverse' },
      })
      tl.to(others, { autoAlpha: 1, y: 0, rotation: 0, duration: 1, ease: EASE, stagger: 0.12 }, 0)
      if (featured) {
        // The featured card lands last, with a little extra pop.
        tl.to(featured, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.05, ease: EASE }, 0.3)
        tl.fromTo(featured, { scale: 0.96 }, { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 0.6)
      }
      cards.forEach((card) => {
        const digits = digitsByCard.get(card)
        if (!digits) return
        const at = card === featured ? 0.55 : 0.25 + others.indexOf(card) * 0.12
        tl.to(digits, { yPercent: 0, duration: 0.8, ease: EASE, stagger: 0.05 }, at)
      })

      // Desktop-only gentle 3D tilt following the pointer.
      if (!isTouch) {
        cards.forEach((card) => {
          gsap.set(card, { transformPerspective: 900 })
          const qx = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power2.out' })
          const qy = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power2.out' })
          card.addEventListener('mousemove', (e) => {
            const r = card.getBoundingClientRect()
            qx(((e.clientY - r.top) / r.height - 0.5) * -6)
            qy(((e.clientX - r.left) / r.width - 0.5) * 6)
          })
          card.addEventListener('mouseleave', () => {
            qx(0)
            qy(0)
          })
        })
      }
    }

    const footnote = $('.price-footnote', section)
    if (!reduceMotion && footnote) {
      gsap.fromTo(
        footnote,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.8,
          ease: EASE,
          scrollTrigger: { trigger: footnote, start: 'top 92%', toggleActions: 'play none none reverse' },
        }
      )
    }

    // Kids specials: alternating slide-in, leader dots draw, prices pop.
    const kids = $('.kids', section)
    if (!reduceMotion && kids) {
      const title = $('.kids-title', kids)
      const items = $$('.kids-item', kids)
      const dots = $$('.kids-dots', kids)
      const prices = $$('.kids-price', kids)
      if (title) gsap.set(title, { autoAlpha: 0, y: 24 })
      items.forEach((it, i) => gsap.set(it, { autoAlpha: 0, x: i % 2 ? 48 : -48 }))
      gsap.set(dots, { scaleX: 0 })
      prices.forEach((p) => gsap.set(p, { autoAlpha: 0, scale: 0.6, transformOrigin: 'right center' }))

      const ktl = gsap.timeline({
        scrollTrigger: { trigger: kids, start: 'top 82%', toggleActions: 'play none none reverse' },
      })
      if (title) ktl.to(title, { autoAlpha: 1, y: 0, duration: 0.7, ease: EASE }, 0)
      ktl.to(items, { autoAlpha: 1, x: 0, duration: 0.9, ease: EASE, stagger: 0.1 }, 0.1)
      ktl.to(dots, { scaleX: 1, duration: 0.8, ease: 'power2.inOut', stagger: 0.1 }, 0.28)
      ktl.to(prices, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.1 }, 0.55)
    }
  }

  /* ------------------------------------------------------ 03 · events -- */

  function buildDisco(mount) {
    if (!mount) return
    const mk = (cls) => {
      const d = document.createElement('div')
      d.className = cls
      d.setAttribute('aria-hidden', 'true')
      mount.appendChild(d)
      return d
    }
    const b1 = mk('fx-blob fx-blob-violet')
    const b2 = mk('fx-blob fx-blob-cyan')
    const b3 = mk('fx-blob fx-blob-violet fx-blob-small')
    const beam = mk('fx-beam')

    if (reduceMotion) return // static glow, no drift, no sweep

    const tweens = [
      gsap.to(b1, { xPercent: 22, yPercent: 14, scale: 1.15, duration: 16, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }),
      gsap.to(b2, { xPercent: -18, yPercent: -12, scale: 1.1, duration: 20, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }),
      gsap.to(b3, { xPercent: -14, yPercent: 18, scale: 1.2, duration: 13, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }),
      gsap.to(beam, { rotation: 360, duration: 48, ease: 'none', repeat: -1, paused: true }),
    ]

    // Only spend frames on the atmosphere while the section is on screen.
    ScrollTrigger.create({
      trigger: mount.closest('.section'),
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => tweens.forEach((t) => (self.isActive ? t.play() : t.pause())),
    })
  }

  function initEvents() {
    const section = $('.section-events')
    if (!section) return

    const headline = $('.headline-neon', section)
    buildDisco($('[data-fx="disco"]', section))

    if (reduceMotion) {
      // Final state: the room is already violet, the sign already lit.
      section.classList.add('is-disco')
      if (headline) headline.classList.add('is-lit')
      return
    }

    // The air changes: deep violet while the section is in view.
    ScrollTrigger.create({
      trigger: section,
      start: 'top 70%',
      end: 'bottom 25%',
      toggleClass: { targets: section, className: 'is-disco' },
    })

    // Neon sign powers on with a flicker — and powers OFF again when you
    // scroll back up, so every re-entry gets a fresh power-on.
    if (headline) {
      gsap.set(headline, { opacity: 0 })
      ScrollTrigger.create({
        trigger: headline,
        start: 'top 80%',
        onEnter: () => {
          headline.classList.add('is-lit')
          gsap.fromTo(
            headline,
            { opacity: 0.1 },
            {
              keyframes: [
                { opacity: 0.9, duration: 0.09 },
                { opacity: 0.25, duration: 0.07 },
                { opacity: 1, duration: 0.1 },
                { opacity: 0.5, duration: 0.08 },
                { opacity: 1, duration: 0.55, ease: 'power2.out' },
              ],
              overwrite: 'auto',
            }
          )
        },
        onLeaveBack: () => {
          headline.classList.remove('is-lit')
          gsap.to(headline, { opacity: 0, duration: 0.35, ease: 'power2.in', overwrite: 'auto' })
        },
      })
    }

    const copy = $('.events-copy', section)
    if (copy) {
      gsap.fromTo(
        copy,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: copy, start: 'top 85%', toggleActions: 'play none none reverse' },
        }
      )
    }

    // Cards materialize: blur-to-sharp with a scale settle.
    const cards = $$('.event-card', section)
    if (cards.length) {
      suspendTransition(cards)
      gsap.set(cards, { autoAlpha: 0, scale: 0.94, filter: 'blur(8px)' })
      gsap.to(cards, {
        autoAlpha: 1,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.9,
        ease: EASE,
        stagger: 0.08,
        clearProps: 'transform,filter', // hand transforms back to the CSS hover
        onComplete: () => restoreTransition(cards),
        scrollTrigger: {
          trigger: $('.events-grid', section),
          start: 'top 80%',
          toggleActions: 'play none none reverse',
          onLeaveBack: () => suspendTransition(cards),
        },
      })
    }

    animateButton($('.btn-events', section))
  }

  /* ------------------------------------------------------ 04 · gastro -- */

  function initGastro() {
    const section = $('.section-gastro')
    if (!section) return

    lineReveal($('.headline', section))

    // Decoration first: bottom rules on every cocktail row.
    const rows = $$('.cocktail', section)
    rows.forEach((row) => {
      const line = document.createElement('span')
      line.className = 'cocktail-line'
      line.setAttribute('aria-hidden', 'true')
      row.appendChild(line)
    })

    if (reduceMotion) return

    const copy = $('.gastro-copy', section)
    if (copy) {
      const words = splitWords(copy)
      gsap.set(words, { autoAlpha: 0, y: 14 })
      gsap.to(words, {
        autoAlpha: 1,
        y: 0,
        duration: 0.6,
        ease: EASE,
        stagger: 0.018,
        scrollTrigger: { trigger: copy, start: 'top 85%', toggleActions: 'play none none reverse' },
      })
    }

    if (rows.length) {
      const lines = $$('.cocktail-line', section)
      gsap.set(rows, { autoAlpha: 0, y: 32 })
      gsap.set(lines, { scaleX: 0 })
      const tl = gsap.timeline({
        scrollTrigger: { trigger: $('.cocktail-list', section), start: 'top 82%', toggleActions: 'play none none reverse' },
      })
      tl.to(rows, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08 }, 0)
      tl.to(lines, { scaleX: 1, duration: 0.9, ease: 'power2.inOut', stagger: 0.08 }, 0.2)
    }

    animateButton($('.btn-gastro', section))
  }

  /* ------------------------------------------------------ 05 · zeiten -- */

  function initZeiten() {
    const section = $('.section-zeiten')
    if (!section) return

    lineReveal($('.headline', section))

    const rows = $$('.hours-row', section)
    rows.forEach((row) => {
      const line = document.createElement('span')
      line.className = 'hours-line'
      line.setAttribute('aria-hidden', 'true')
      row.appendChild(line)
    })

    if (reduceMotion || !rows.length) return

    const lines = $$('.hours-line', section)
    const dts = $$('.hours-row dt', section)
    const dds = $$('.hours-row dd', section)
    gsap.set(lines, { scaleX: 0 })
    gsap.set(dts, { autoAlpha: 0, x: -24 })
    gsap.set(dds, { autoAlpha: 0, x: 24 })

    const tl = gsap.timeline({
      scrollTrigger: { trigger: $('.hours', section), start: 'top 80%', toggleActions: 'play none none reverse' },
    })
    tl.to(lines, { scaleX: 1, duration: 0.9, ease: 'power2.inOut', stagger: 0.12 }, 0)
    tl.to(dts, { autoAlpha: 1, x: 0, duration: 0.8, ease: EASE, stagger: 0.12 }, 0.12)
    tl.to(dds, { autoAlpha: 1, x: 0, duration: 0.8, ease: EASE, stagger: 0.12 }, 0.2)
  }

  /* ----------------------------------------------------- 06 · kontakt -- */

  function initKontakt() {
    const section = $('.section-kontakt')
    if (!section) return

    // Biggest type moment after the hero: full mask + skew settle.
    lineReveal($('.kontakt-headline', section), { skew: 6, start: 'top 75%' })

    if (reduceMotion) return

    const ctas = $$('.kontakt-cta .btn', section)
    if (ctas.length) {
      suspendTransition(ctas)
      ctas.forEach((b) => gsap.set(b, { autoAlpha: 0, y: 22, scale: 0.96 }))
      gsap.to(ctas, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        ease: 'back.out(1.6)',
        stagger: 0.08,
        delay: 0.35,
        clearProps: 'transform', // let .btn:active scale work again
        onComplete: () => restoreTransition(ctas),
        scrollTrigger: {
          trigger: $('.kontakt-cta', section),
          start: 'top 88%',
          toggleActions: 'play none none reverse',
          onLeaveBack: () => suspendTransition(ctas),
        },
      })
    }

    const cols = $$('.kontakt-col', section)
    if (cols.length) {
      gsap.set(cols, { autoAlpha: 0, y: 28 })
      gsap.to(cols, {
        autoAlpha: 1,
        y: 0,
        duration: 0.9,
        ease: EASE,
        stagger: 0.1,
        scrollTrigger: { trigger: $('.kontakt-grid', section), start: 'top 85%', toggleActions: 'play none none reverse' },
      })
    }

    // The slow train: giant outlined word drifts sideways with the scroll.
    const giant = $('.footer-giant', section)
    if (giant) {
      gsap.fromTo(
        giant,
        { xPercent: 6 },
        {
          xPercent: -18,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      )
    }

    const legal = $('.footer-legal', section)
    if (legal) {
      gsap.fromTo(
        legal,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 1,
          ease: EASE,
          scrollTrigger: { trigger: legal, start: 'top 96%', toggleActions: 'play none none reverse' },
        }
      )
    }
  }

  /* ----------------------------------------------------- 05 · league ---- */

  /**
   * The scoresheet writes itself.
   *
   * The one section with no spectacle in it: a flat ten-frame score grid that
   * fills in, frame by frame, as a pure function of how far you have scrolled
   * through it. Scrub it backwards and it un-writes. It resolves on a perfect
   * game — twelve strikes, 300 — which is the only large number in the section.
   *
   * The game is real: strikes score 10 + the next two balls, so the running
   * total climbs in 30s. That arithmetic is done here rather than hard-coded,
   * because a bowling scoresheet that doesn't add up is the one thing a bowler
   * would notice.
   */
  function initLeague() {
    const section = $('.section-league')
    if (!section) return

    lineReveal($('.headline', section))

    const mount = $('[data-fx="scoresheet"]', section)
    if (!mount) return

    const FRAMES = 10
    const running = []
    for (let i = 0; i < FRAMES; i++) running.push(30 * (i + 1)) // all strikes

    // ---- build the grid ----
    const frames = []
    for (let i = 0; i < FRAMES; i++) {
      const frame = document.createElement('div')
      frame.className = 'frame'

      const num = document.createElement('span')
      num.className = 'frame-num'
      num.textContent = String(i + 1)

      const rolls = document.createElement('div')
      rolls.className = 'frame-rolls'
      // the tenth frame earns a third ball
      const marks = []
      const rollCount = i === FRAMES - 1 ? 3 : 2
      for (let r = 0; r < rollCount; r++) {
        const box = document.createElement('span')
        box.className = 'roll'
        // a strike is scored in the LAST box of a normal frame
        const isStrike = i === FRAMES - 1 || r === rollCount - 1
        if (isStrike) {
          const mark = document.createElement('span')
          mark.className = 'mark'
          mark.textContent = 'X'
          box.appendChild(mark)
          marks.push(mark)
        }
        rolls.appendChild(box)
      }

      const total = document.createElement('span')
      total.className = 'frame-total'
      total.textContent = '0'

      frame.append(num, rolls, total)
      mount.appendChild(frame)
      frames.push({ frame, marks, total, score: running[i] })
    }

    const finale = document.createElement('div')
    finale.className = 'scoresheet-finale'
    finale.innerHTML =
      '<span class="finale-label">Perfect game</span><span class="finale-score">300</span>'
    mount.appendChild(finale)

    if (reduceMotion) {
      // Static final state: the whole sheet, already written.
      frames.forEach(({ total, score }) => (total.textContent = String(score)))
      return
    }

    // ---- write it, scrubbed ----
    frames.forEach(({ frame, marks, total }) => {
      gsap.set(frame, { autoAlpha: 0.25 })
      gsap.set(marks, { autoAlpha: 0, scale: 2.2 })
      gsap.set(total, { autoAlpha: 0 })
    })
    gsap.set(finale, { autoAlpha: 0, y: 24 })

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: mount,
        start: 'top 78%',
        end: 'bottom 45%',
        scrub: 0.6,
      },
    })

    frames.forEach(({ frame, marks, total, score }, i) => {
      const at = i * 0.85
      tl.to(frame, { autoAlpha: 1, duration: 0.35, ease: 'none' }, at)
      // the X lands like a struck pin: overshoot, then snap
      tl.to(marks, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, at + 0.05)
      // ...and the running total ticks up to meet it
      const counter = { v: i === 0 ? 0 : running[i - 1] }
      tl.to(
        counter,
        {
          v: score,
          duration: 0.5,
          ease: 'power2.out',
          onUpdate: () => (total.textContent = String(Math.round(counter.v))),
        },
        at + 0.15
      )
      tl.to(total, { autoAlpha: 1, duration: 0.3, ease: 'none' }, at + 0.15)
    })

    tl.to(finale, { autoAlpha: 1, y: 0, duration: 0.7, ease: EASE }, FRAMES * 0.85)

    // the facts and the note ride in behind it
    const facts = $$('.league-facts > div', section)
    if (facts.length) {
      gsap.set(facts, { autoAlpha: 0, y: 22 })
      gsap.to(facts, {
        autoAlpha: 1,
        y: 0,
        duration: 0.8,
        ease: EASE,
        stagger: 0.09,
        scrollTrigger: {
          trigger: $('.league-facts', section),
          start: 'top 86%',
          toggleActions: 'play none none reverse',
        },
      })
    }

    const copy = $('.league-copy > p', section)
    if (copy) {
      gsap.fromTo(
        copy,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: copy, start: 'top 85%', toggleActions: 'play none none reverse' },
        }
      )
    }

    const note = $('.league-note', section)
    if (note) {
      gsap.fromTo(
        note,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.8,
          ease: EASE,
          scrollTrigger: { trigger: note, start: 'top 92%', toggleActions: 'play none none reverse' },
        }
      )
    }

    animateButton($('.btn-league', section))
  }

  /* -------------------------------------------------------------- boot -- */

  initIntro()
  initMarquee()
  initPreise()
  initEvents()
  initGastro()
  initLeague()
  initZeiten()
  initKontakt()
  initKickers()

  /* Keyboard safety net: Tab can reach links/buttons whose entrance hasn't
     fired yet (still autoAlpha 0). Focusing one completes every pending
     entrance around it instantly so focus is never invisible. */
  if (!reduceMotion) {
    document.addEventListener('focusin', (e) => {
      const el = e.target
      if (!(el instanceof Element) || el.closest('.hero, .nav, .menu-overlay')) return
      const cs = getComputedStyle(el)
      if (cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.2) return
      ScrollTrigger.getAll().forEach((st) => {
        if (
          st.animation &&
          !st.vars.scrub &&
          !st.vars.pin &&
          st.trigger &&
          st.trigger.closest('.section') === el.closest('.section')
        ) {
          st.animation.progress(1)
        }
      })
    })
  }
}
