/**
 * i18n.js — EN (default, authored in index.html) / DE toggle.
 *
 * The venue is in Berlin, so the site is written in English with a German
 * translation behind the switch. English lives in the markup; German lives here
 * and is swapped in at boot, BEFORE any module splits or measures text.
 * Switching stores the choice and reloads (a one-pager reload is cheaper and
 * safer than re-splitting every animated text node live); the preloader takes a
 * fast path on that reload via sessionStorage.
 *
 * Exports initI18n() → 'en' | 'de' (also wires the .lang-switch buttons).
 */

const DE = {
  'nav.logoAria': 'Velvet Split — zurück nach oben',
  'nav.burgerAria': 'Menü öffnen',
  'nav.lanes': 'Bahnen',
  'nav.prices': 'Preise',
  'nav.afterdark': 'After Dark',
  'nav.bar': 'Bar & Küche',
  'nav.league': 'Liga',
  'nav.hours': 'Zeiten',
  'nav.cta': 'Bahn buchen',

  'hero.aria': 'Intro — die Kugel rollt die Bahn hinunter und zertrümmert den Schriftzug',
  'hero.kicker': 'Berlin · Kreuzberg · Acht Bahnen im Keller · Seit 1974',
  'hero.tag': 'Spiel hart. Trink langsam. Bleib lang.',
  'hero.hint': 'Anlauf nehmen — scrollen',

  'lanes.kicker': 'Der Keller',
  'lanes.h1': 'Das hier ist keine',
  'lanes.h2': 'Bowlingbahn.',
  'lanes.h3': 'Das ist eine Bar mit acht Bahnen dahinter.',
  'lanes.copy':
    'Acht Bahnen kanadischer Ahorn kamen 1974 in diesen Keller, unter eine Druckerei, die ' +
    'längst nichts mehr druckt. Wir haben die Bahnen behalten, die Freifall-Pinsetter ' +
    'behalten, die ächzende Kugelrückgabe behalten — und alles andere rausgeworfen. Bowling ' +
    'ist das, was deine Hände hier tun. Der Abend ist der Punkt.',
  'lanes.f1': 'Freifall-Pinsetter — keine Schnüre',
  'lanes.f2': 'Originaler Ahorn von 1974',
  'lanes.f3': 'Vierzehn Meter Bar',
  'lanes.f4': 'Bumper & Rampen',
  'lanes.f5': 'Resident-DJ',
  'lanes.f6': 'Stufenlos vom Hinterhof',
  'lanes.s1': 'Bahnen',
  'lanes.s2': 'Ahorn verlegt',
  'lanes.s3': 'Spieler pro Bahn',
  'lanes.s4': 'Gäste, Türen zu',

  'prices.kicker': 'Preise',
  'prices.h1': 'Acht Bahnen. Drei Preise.',
  'prices.h2': 'Keine Überraschungen.',
  'prices.lede':
    'Pro Bahn, pro Stunde. Bis zu sechs Leute auf einer Bahn — teilt es euch, wie ihr wollt.',
  'prices.c1t': 'Früh dran',
  'prices.c1w': 'Di–Do bis 18:00 · Sa & So bis 14:00',
  'prices.c2t': 'Prime',
  'prices.c2w': 'Di–Do ab 18:00 · So nach 14:00',
  'prices.c3t': 'Peak',
  'prices.c3w': 'Fr & Sa ab 18:00 · Tage vor Feiertagen',
  'prices.perLane': 'pro Bahn, pro Stunde',
  'prices.footnote':
    'An Feiertagen gelten Sonntagspreise. Am Tag vor einem Feiertag gelten Samstagspreise.',
  'prices.dealsTitle': 'Das Kleingedruckte, das wirklich gelesen wird',
  'prices.k1': 'Schuhverleih, Größen 28–50',
  'prices.k2': 'Socken vergessen? Paare an der Theke',
  'prices.free': 'gratis',
  'prices.k3': 'Power Hour — Di–Do 15:00–18:00, drei Stunden unbegrenzt, Schuhe inklusive',
  'prices.k4': 'Student Split — mittwochs ab 20:00, gültiger Ausweis',
  'prices.k5': 'Brunch & Bowl — sonntags, 90 Minuten all inclusive, eine Bahn und eine Pizza',

  'dark.kicker': 'After Dark',
  'dark.h1': 'Um 21:00 machen',
  'dark.h2': 'wir das Licht aus.',
  'dark.copy':
    'Schwarzlicht auf dem Pindeck, die Bahnkanten laufen cyan, und ein Resident-DJ in der ' +
    'Ecke, wo früher die Kugelregale standen. Freitag und Samstag geht es bis drei. Eine ' +
    'Sache reicht nie. Ein Drink auch nicht.',
  'dark.e1t': 'Late Lanes',
  'dark.e1p':
    'Fr & Sa, 21:00–03:00. Schwarzlicht-Bowling, Residents im Wechsel, letztes Spiel um 01:30.',
  'dark.e2t': 'Team-Abende',
  'dark.e2p':
    'Ab zehn Leuten verlasst ihr den Stundentarif: Bahnen, ein Tisch, ein Barkeeper, der bleibt.',
  'dark.e3t': 'Geburtstage',
  'dark.e3p':
    'Zwei Bahnen, eine reservierte Nische, eine Flasche auf Eis und eine Rechnung, die da endet, wo ihr sagt.',
  'dark.e4t': 'Ganzer Laden',
  'dark.e4p':
    '220 Gäste, acht Bahnen, die ganze Bar, unser DJ oder eurer. Vierzehn Tage Vorlauf. Fragt nach Mira.',
  'dark.cta': 'Event anfragen',

  'bar.kicker': 'Bar & Küche',
  'bar.h1': 'Vierzehn Meter Bar.',
  'bar.h2': 'Acht Bahnen. In der Reihenfolge.',
  'bar.copy':
    'Pizza aus dem Holzofen, ein Smash Burger, Wings mit zu viel Soße und ein Teller Pommes, ' +
    'gebaut für sechs Leute zum Streiten. Bestellt von der Bahn — der Knopf sitzt an der ' +
    'Kugelrückgabe, und er wurde einundvierzigtausend Mal gedrückt. Die Küche schließt um ' +
    '22:30. Die Bar nicht.',
  'bar.d1': 'Mezcal und Rye, in der Mitte geteilt mit grünem Chartreuse und Limette',
  'bar.d2':
    'Berliner Dry Gin, ein Hauch Wermut, mit Olivenöl gewaschen. Zwölf Strikes in Folge als Drink',
  'bar.d3':
    'Brombeere, roter Wermut, Zitrone, obendrauf etwas Kaltes mit Kohlensäure. Kommt überall rein',
  'bar.d4':
    'Rye, Oloroso, hauseigene Cola-Bitter, ein großer Eiswürfel. Schmeckt nicht wie das Original',
  'bar.d5': 'Grapefruit, Salz, bitteres Tonic. Alkoholfrei — und sonntags meistverkauft',

  'league.kicker': 'Montags gehört das Haus sich selbst',
  'league.h1': 'Einen Abend pro Woche hält die Bar',
  'league.h2': 'den Mund und die Bahnen reden.',
  'league.copy':
    'Die Hausliga läuft seit 1974 an Montagabenden, durch drei Besitzer und einen Brand. ' +
    'Sechzehn Wochen, Viererteams, 19:30 pünktlich, Türen zu für alle anderen. Sie ist der ' +
    'Grund, warum wir immer noch Freifall-Pinsetter statt Schnüren fahren — die Liga würde ' +
    'gehen, und ehrlich gesagt wir auch.',
  'league.f1': 'Drei Spiele und Schuhe',
  'league.f2': 'Namen auf der Messingtafel',
  'league.f3': 'Bowler für ein neues Team',
  'league.note':
    'Handicap-Wertung. Schlecht sein ist also kein Ausschlusskriterium. Zu spät kommen schon.',
  'league.cta': 'Auf die Warteliste',
  'league.sr': 'Ein perfektes Spiel, Frame für Frame: zwölf Strikes, dreihundert Punkte.',

  'hours.kicker': 'Öffnungszeiten',
  'hours.h1': 'Wann rollt',
  'hours.h2': 'die Kugel?',
  'hours.mon': 'Montag',
  'hours.monv': 'Hausliga — geschlossen',
  'hours.tue': 'Dienstag — Donnerstag',
  'hours.fri': 'Freitag',
  'hours.sat': 'Samstag',
  'hours.sun': 'Sonntag',
  'hours.knowTitle': 'Gut zu wissen',
  'hours.n1': 'Die Küche schließt um 22:30, sonntags um 21:00. Die Bar läuft weiter.',
  'hours.n2': 'Die letzte Bahn geht 60 Minuten vor Schluss raus. Letztes Spiel Fr & Sa um 01:30.',
  'hours.n3':
    'Ab 21:00 nur 18+, Ausweis jeden Abend. Wir kontrollieren auch Leute, die wir seit Jahren kennen.',
  'hours.n4': 'Auf den Bahnen nur Bowlingschuhe — der Ahorn ist fünfzig Jahre alt.',
  'hours.n5':
    'Reservierte Bahnen halten wir fünfzehn Minuten, danach gehen sie zurück ins System.',
  'hours.n6': '24. & 25. Dezember geschlossen. 31. Dezember mit Ticket, ab 20:00.',

  'contact.h1': 'Zweiter Hinterhof.',
  'contact.h2': 'Folge dem Licht.',
  'contact.ctaCall': 'Bahn buchen',
  'contact.ctaMail': 'E-Mail schreiben',
  'contact.colAddress': 'Adresse',
  'contact.colContact': 'Kontakt',
  'contact.route': 'Route planen ↗',
  'contact.impressum': 'Impressum',
  'contact.privacy': 'Datenschutz',
  'contact.legal': '© 2026 Velvet Split — ein fiktiver Ort, gebaut als Design-Demo',
}

const DE_TITLE = 'Velvet Split — Spiel hart. Trink langsam. Bleib lang.'
const DE_DESCRIPTION =
  'Acht Bahnen Ahorn von 1974 in einem Kreuzberger Keller, mit vierzehn Metern Bar davor. ' +
  'Bowling, Cocktails und Late Lanes in Berlin.'

export function initI18n() {
  let lang = 'en'
  try {
    if (localStorage.getItem('vs-lang') === 'de') lang = 'de'
  } catch {
    /* storage blocked — stay English */
  }

  document.documentElement.lang = lang

  if (lang === 'de') {
    document.title = DE_TITLE
    document.querySelector('meta[name="description"]')?.setAttribute('content', DE_DESCRIPTION)
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const t = DE[el.dataset.i18n]
      if (t != null) el.textContent = t
    })
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const t = DE[el.dataset.i18nAria]
      if (t != null) el.setAttribute('aria-label', t)
    })
  }

  document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
    const target = btn.dataset.langSwitch
    const active = target === lang
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', String(active))
    btn.addEventListener('click', () => {
      if (target === lang) return
      try {
        localStorage.setItem('vs-lang', target)
        sessionStorage.setItem('vs-fast-preloader', '1')
      } catch {
        /* if storage fails the reload simply keeps the old language */
      }
      location.reload()
    })
  })

  return lang
}
