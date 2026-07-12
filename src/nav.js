/**
 * COTTBUS BOWLING — nav.js
 * Fixed glass nav bar: hide/reveal on scroll direction, scrollspy
 * ink underline, magnetic CTAs, burger + fullscreen menu overlay.
 * Receives ctx = { gsap, ScrollTrigger, lenis, reduceMotion, isTouch, isMobile }.
 */

const DESKTOP_LINKS_MIN = 1100 // keep in sync with overlays.css breakpoint
const INK_INSET = 13           // px trimmed from each side of the link underline

export function initNav(ctx) {
  const { gsap, ScrollTrigger, reduceMotion, isTouch } = ctx

  const nav = document.querySelector('.nav')
  if (!nav) return

  const linksWrap = nav.querySelector('.nav-links')
  const links = linksWrap ? Array.from(linksWrap.querySelectorAll('a[href^="#"]')) : []
  const cta = nav.querySelector('.nav-cta')
  const burger = nav.querySelector('.nav-burger')
  const overlay = document.querySelector('.menu-overlay')
  const menuLinks = overlay ? Array.from(overlay.querySelectorAll('.menu-links a')) : []
  const menuMetaLinks = overlay ? Array.from(overlay.querySelectorAll('.menu-meta a')) : []

  let menuOpen = false

  /* ---------------------------------------------------------------
     CTA — wrap the text label and add a phone icon so the pill can
     collapse to an icon-only circle ≤480px (see overlays.css).
     --------------------------------------------------------------- */
  if (cta) {
    const labelSpan = document.createElement('span')
    labelSpan.className = 'nav-cta-label'
    while (cta.firstChild) labelSpan.appendChild(cta.firstChild)
    cta.appendChild(labelSpan)
    cta.insertAdjacentHTML(
      'beforeend',
      '<span class="nav-cta-ico" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>' +
        '</svg></span>'
    )
    if (!cta.getAttribute('aria-label')) {
      cta.setAttribute(
        'aria-label',
        ctx.lang === 'de' ? 'Bahn buchen — jetzt anrufen' : 'Book a lane — call now'
      )
    }
  }

  const t = (en, de) => (ctx.lang === 'de' ? de : en)

  /* ---------------------------------------------------------------
     Hide on scroll down / reveal on scroll up
     --------------------------------------------------------------- */
  let navHidden = false
  const setNavHidden = (hide) => {
    if (reduceMotion || navHidden === hide) return
    navHidden = hide
    gsap.to(nav, {
      yPercent: hide ? -104 : 0,
      duration: hide ? 0.45 : 0.7,
      ease: hide ? 'power2.inOut' : 'expo.out',
      overwrite: 'auto',
    })
  }

  // keyboard users can Tab into the hidden bar — slide it back so
  // focus is never on an invisible control
  nav.addEventListener('focusin', () => setNavHidden(false))

  /* ---------------------------------------------------------------
     Glass backdrop past ~80vh + direction watcher (one trigger)
     --------------------------------------------------------------- */
  const glassAt = () => window.innerHeight * 0.8
  nav.classList.toggle('is-scrolled', window.scrollY > glassAt())

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const y = self.scroll()
      nav.classList.toggle('is-scrolled', y > glassAt())
      if (menuOpen) return
      if (y < 140) setNavHidden(false)
      else if (self.direction === 1) setNavHidden(true)
      else if (self.direction === -1) setNavHidden(false)
    },
  })

  /* ---------------------------------------------------------------
     Scrollspy — amber ink underline slides between active links
     --------------------------------------------------------------- */
  let ink = null
  let inkVisible = false
  let activeLink = null

  if (linksWrap && links.length) {
    ink = document.createElement('span')
    ink.className = 'nav-ink'
    ink.setAttribute('aria-hidden', 'true')
    linksWrap.appendChild(ink)
  }

  const inkMetrics = (link) => ({
    x: link.offsetLeft + INK_INSET,
    scaleX: Math.max(link.offsetWidth - INK_INSET * 2, 8),
  })

  const setActive = (link) => {
    activeLink = link
    links.forEach((l) => l.classList.toggle('is-active', l === link))
    if (!ink) return
    if (!link) {
      inkVisible = false
      gsap.to(ink, { opacity: 0, duration: 0.25, ease: 'power2.out', overwrite: 'auto' })
      return
    }
    const m = inkMetrics(link)
    if (!inkVisible || reduceMotion) {
      inkVisible = true
      gsap.set(ink, m)
      gsap.to(ink, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
    } else {
      gsap.to(ink, { ...m, opacity: 1, duration: 0.5, ease: 'power2.inOut', overwrite: 'auto' })
    }
  }

  links.forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'))
    if (!section) return
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (self.isActive) setActive(link)
      },
    })
  })

  const hero = document.querySelector('#hero')
  if (hero) {
    ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (self.isActive) setActive(null)
      },
    })
  }

  /* ---------------------------------------------------------------
     Fullscreen menu overlay
     --------------------------------------------------------------- */
  let menuTl = null

  if (overlay && !reduceMotion) {
    menuTl = gsap.timeline({
      paused: true,
      onReverseComplete: () => {
        overlay.classList.remove('is-open')
        overlay.setAttribute('aria-hidden', 'true')
      },
    })
    menuTl
      .fromTo(
        overlay,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.inOut' },
        0
      )
      .fromTo(
        menuLinks,
        { y: 90, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.07 },
        0.3
      )
      .fromTo(
        menuMetaLinks,
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06 },
        0.55
      )
  }

  const mainEl = document.querySelector('main')

  const openMenu = () => {
    if (menuOpen || !overlay || !burger) return
    menuOpen = true
    overlay.classList.add('is-open')
    overlay.setAttribute('aria-hidden', 'false')
    burger.classList.add('is-open')
    burger.setAttribute('aria-expanded', 'true')
    burger.setAttribute('aria-label', t('Close menu', 'Menü schließen'))
    document.body.classList.add('menu-open')
    if (mainEl) mainEl.inert = true // page behind the dialog is inert
    ctx.lenis?.stop()
    setNavHidden(false)
    if (menuTl) menuTl.timeScale(1).play()
    if (menuLinks[0]) menuLinks[0].focus({ preventScroll: true })
  }

  const closeMenu = () => {
    if (!menuOpen || !overlay || !burger) return
    menuOpen = false
    burger.classList.remove('is-open')
    burger.setAttribute('aria-expanded', 'false')
    burger.setAttribute('aria-label', t('Open menu', 'Menü öffnen'))
    document.body.classList.remove('menu-open')
    if (mainEl) mainEl.inert = false
    ctx.lenis?.start()
    if (document.activeElement && overlay.contains(document.activeElement)) {
      burger.focus({ preventScroll: true })
    }
    if (menuTl) {
      menuTl.timeScale(1.7).reverse() // close ≈60% of open duration
    } else {
      overlay.classList.remove('is-open')
      overlay.setAttribute('aria-hidden', 'true')
    }
  }

  if (burger && overlay) {
    burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()))

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) closeMenu()
      // focus trap: while the menu is open, Tab cycles overlay links + burger
      if (e.key === 'Tab' && menuOpen) {
        const cycle = [...overlay.querySelectorAll('a[href]'), burger]
        if (!cycle.length) return
        const i = cycle.indexOf(document.activeElement)
        const next = e.shiftKey
          ? cycle[(i - 1 + cycle.length) % cycle.length]
          : cycle[(i + 1) % cycle.length]
        e.preventDefault()
        next.focus({ preventScroll: true })
      }
    })

    // Capture phase: restart Lenis BEFORE scroll.js's bubble-phase
    // anchor handler runs, so lenis.scrollTo() isn't ignored while stopped.
    overlay.addEventListener(
      'click',
      (e) => {
        const a = e.target instanceof Element ? e.target.closest('a') : null
        if (a && menuOpen) closeMenu()
      },
      true
    )
  }

  /* ---------------------------------------------------------------
     Magnetic pull for [data-magnetic] (desktop, motion allowed)
     --------------------------------------------------------------- */
  if (!isTouch && !reduceMotion) {
    const magnets = Array.from(document.querySelectorAll('[data-magnetic]'))
    if (magnets.length) {
      const engaged = new Map(magnets.map((m) => [m, false]))
      window.addEventListener(
        'pointermove',
        (e) => {
          for (const m of magnets) {
            if (menuOpen && !nav.contains(m)) continue
            const r = m.getBoundingClientRect()
            if (!r.width) continue
            const dx = e.clientX - (r.left + r.width / 2)
            const dy = e.clientY - (r.top + r.height / 2)
            const dist = Math.hypot(dx, dy)
            const radius = Math.max(r.width, r.height) / 2 + 80
            if (dist < radius) {
              engaged.set(m, true)
              const pull = 1 - dist / radius
              gsap.to(m, {
                x: dx * 0.4 * pull,
                y: dy * 0.4 * pull,
                duration: 0.4,
                ease: 'power3.out',
                overwrite: 'auto',
              })
            } else if (engaged.get(m)) {
              engaged.set(m, false)
              gsap.to(m, {
                x: 0,
                y: 0,
                duration: 0.9,
                ease: 'elastic.out(1, 0.45)',
                overwrite: 'auto',
              })
            }
          }
        },
        { passive: true }
      )
    }
  }

  /* ---------------------------------------------------------------
     Resize — reseat the ink, close menu if links row returns
     --------------------------------------------------------------- */
  let resizeT
  window.addEventListener('resize', () => {
    clearTimeout(resizeT)
    resizeT = setTimeout(() => {
      if (ink && activeLink && inkVisible) gsap.set(ink, inkMetrics(activeLink))
      if (menuOpen && window.innerWidth >= DESKTOP_LINKS_MIN) closeMenu()
    }, 150)
  })

  /* ---------------------------------------------------------------
     Boot entrance — nav drops in once body is ready (preloader gone)
     --------------------------------------------------------------- */
  if (!reduceMotion) {
    gsap.set(nav, { y: -16, autoAlpha: 0 })
    const reveal = () => {
      gsap.to(nav, {
        y: 0,
        autoAlpha: 1,
        duration: 0.9,
        ease: 'expo.out',
        clearProps: 'visibility',
      })
    }
    if (document.body.classList.contains('is-ready')) {
      reveal()
    } else {
      const mo = new MutationObserver(() => {
        if (document.body.classList.contains('is-ready')) {
          mo.disconnect()
          reveal()
        }
      })
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    }
  }
}
