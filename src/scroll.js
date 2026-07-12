/**
 * scroll.js (integrator-owned)
 * Lenis smooth scrolling wired into the GSAP ticker + anchor handling.
 * Returns the Lenis instance (or null when reduced motion is preferred).
 */

import Lenis from 'lenis'

export function initScroll({ gsap, ScrollTrigger, reduceMotion }) {
  if (reduceMotion) return null

  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
  })

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)

  // Smooth anchor navigation (nav, overlay menu, in-page links)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href')
      if (!id || id === '#') return
      const target = document.querySelector(id)
      if (!target) return
      e.preventDefault()
      const done = () => {
        // keep keyboard/screen-reader position in sync with the visual scroll
        history.replaceState(null, '', id)
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
        target.focus({ preventScroll: true })
      }
      // #hero is pinned for 380% — element-based scrollTo is a no-op mid-pin,
      // so go to the absolute top instead
      if (id === '#hero') lenis.scrollTo(0, { duration: 1.4, onComplete: done })
      else lenis.scrollTo(target, { offset: 0, duration: 1.4, onComplete: done })
    })
  })

  return lenis
}
