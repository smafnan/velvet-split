/**
 * COTTBUS BOWLING — main.js (integrator-owned)
 * Boot order and the shared context object passed to every module.
 *
 * Module contracts (each module owns exactly its listed files):
 *   scroll.js       → initScroll(ctx): Lenis            (integrator)
 *   preloader.js    → initPreloader(ctx): Promise<void> (overlays agent)
 *   nav.js          → initNav(ctx): void                (overlays agent)
 *   cursor.js       → initCursor(ctx): void             (overlays agent)
 *   hero/HeroScene.js → initHero(ctx): void             (hero agent)
 *   sections.js     → initSections(ctx): void           (sections agent)
 *
 * ctx = {
 *   gsap, ScrollTrigger,   — already registered, import from here-side only
 *   lenis,                 — Lenis instance (null if reduceMotion)
 *   reduceMotion: boolean, — prefers-reduced-motion
 *   isTouch: boolean,      — coarse pointer / no hover
 *   isMobile: boolean,     — viewport < 768px at boot
 * }
 */

import 'lenis/dist/lenis.css'
import './styles/base.css'
import './styles/overlays.css'
import './styles/sections.css'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { initI18n } from './i18n.js'
import { initScroll } from './scroll.js'
import { initPreloader } from './preloader.js'
import { initNav } from './nav.js'
import { initCursor } from './cursor.js'
import { initHero } from './hero/HeroScene.js'
import { initSections } from './sections.js'

gsap.registerPlugin(ScrollTrigger)
// mobile URL-bar show/hide fires resize — don't re-layout the pinned hero mid-scrub
ScrollTrigger.config({ ignoreMobileResize: true })

const ctx = {
  gsap,
  ScrollTrigger,
  lenis: null,
  // i18n swaps text BEFORE any module splits or measures it
  lang: initI18n(),
  reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  isTouch: window.matchMedia('(hover: none), (pointer: coarse)').matches,
  isMobile: window.innerWidth < 768,
}

ctx.lenis = initScroll(ctx)

initHero(ctx)
initSections(ctx)
initNav(ctx)
if (!ctx.isTouch) initCursor(ctx)

initPreloader(ctx).then(() => {
  document.body.classList.remove('is-loading')
  document.body.classList.add('is-ready')
  ScrollTrigger.refresh()
})

window.addEventListener('load', () => ScrollTrigger.refresh())
