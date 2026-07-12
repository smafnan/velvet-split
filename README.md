# Velvet Split

**A concept site for a bowling venue that does not exist.**

Velvet Split is a fictional eight-lane bowling basement in Berlin-Kreuzberg — 1974 maple
under an old printing works, fourteen metres of bar in front of it. It was invented as a
public showcase for a scroll-driven 3D website: the venue is made up, but the way it talks
about itself is not. Its pricing model, its house rules, its opening-hours edge cases and
its section structure were all drawn from how real bowling venues around the world actually
present themselves.

**Live:** https://velvet-split.netlify.app

---

## The hero

The site's own title is what the ball destroys.

`VELVET SPLIT` sits bottom-left where a hero headline belongs — except it is not HTML, it is
fourteen 3D letters standing on the lane, drawn in the same typeface at the same size as the
heading they replaced. Scroll, and the title slides right into the ball's path while the ball
sweeps back to the far end of the lane. Then it rolls straight at you, smashes through the
word, and the letters burst apart and tumble out over your head as the ball swallows the
camera whole and the page emerges from inside it.

Scroll back up and it runs exactly in reverse: the letters reassemble, the ball retreats.
Every frame is a pure function of scroll position, so it scrubs perfectly in both directions.

## Everything else

Each section has its own scroll behaviour, and no two are alike:

| | | |
|---|---|---|
| **01** | The Basement | odometer stats, a pin-scatter motif, a velocity-reactive marquee |
| **02** | Prices | scoreboard digit rolls, 3D card tilt, dotted leader lines |
| **03** | After Dark | the page shifts to violet and a neon headline flickers on |
| **04** | Bar & Kitchen | a cocktail menu that draws its own rules |
| **05** | House League | a ten-frame scoresheet that writes itself, frame by frame, and resolves on a perfect 300 |
| **06** | Hours | cascading rules, a big typographic table |
| — | Contact | a giant outlined word on a parallax pass |

Plus: a bowling-ball cursor that actually rolls, a glass nav with a sliding scrollspy, a
fullscreen menu, an EN/DE language switch, and a preloader that bowls a strike at 100%.

## Stack

- [Vite](https://vitejs.dev) — build
- [Three.js](https://threejs.org) — the hero (lane, ball, the shattering title)
- [GSAP + ScrollTrigger](https://gsap.com) — scroll choreography
- [Lenis](https://lenis.darkroom.engineering) — smooth scrolling

Type is [Archivo Black](https://fonts.google.com/specimen/Archivo+Black) and
[Barlow](https://fonts.google.com/specimen/Barlow). Archivo Black is a single static cut,
which matters: the 3D title is rasterised to a canvas from the same font the HTML heading
uses, and a variable width axis would have made the two disagree.

## Develop

```sh
npm install
npm run dev      # dev server
npm run build    # production build → dist/
npm run preview  # serve the build
```

## Accessibility & performance

- Every scroll animation reverses, and all of them degrade to a visible, static final state
  under `prefers-reduced-motion` — including the hero, which becomes a single still frame.
- The hero renders only while it is on screen, caps its drawing buffer so it holds 60fps on
  integrated GPUs, and falls back to plain HTML if WebGL is unavailable.
- No horizontal overflow at any width; verified at 390 / 844 / 1440 / 2560.

## A note on the fiction

Velvet Split is not a real business. The address, phone number, prices, cocktails and the
fifty-year-old house league are all invented for this demo. Any resemblance to a real venue
is coincidental — and if you do open a bowling bar in a Kreuzberg basement, the name is
yours.

MIT licensed.
