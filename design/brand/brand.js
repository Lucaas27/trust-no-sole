// The name and the icon. Every letter is drawn for Trust No Sole: no font is used.
const GLYPH = {
  T: [84, 'M0 0H84V31H58V100H26V31H0Z'],
  R: [88, 'M0 0H50C74 0 85 14 85 34C85 47 79 56 69 62L88 100H53L38 68H32V100H0ZM32 26V44H46C51 44 53 40 53 35S51 26 46 26Z'],
  U: [86, 'M0 0H32V58C32 68 36 72 43 72S54 68 54 58V0H86V60C86 88 70 101 43 101S0 88 0 60Z'],
  S: [86, 'M84 33H52C51 27 47 24 41 24C35 24 32 26 32 30C32 35 37 36 50 39C74 44 86 52 86 69C86 91 68 101 43 101C17 101 0 90 0 67H33C34 74 38 77 45 77C51 77 54 75 54 71C54 66 48 65 36 62C14 57 1 49 1 31C1 11 18 -1 42 -1C67 -1 83 11 84 33Z'],
  N: [88, 'M0 0H34L56 46V0H88V100H54L32 54V100H0Z'], L: [76, 'M0 0H32V72H76V100H0Z'], E: [78, 'M0 0H76V27H32V38H70V62H32V73H78V100H0Z'],
};
// The two O's are a pair of eyes, looking at whoever is next to you.
const oEye = (x, ink, bg) => `<circle cx="${x + 51}" cy="50" r="52" fill="${ink}"/><circle cx="${x + 51}" cy="52" r="33" fill="#fff"/><circle cx="${x + 65}" cy="55" r="17" fill="${INK}"/><path d="M${x + 14} 44H${x + 88}A38 38 0 0 0 ${x + 14} 44Z" fill="${ink}"/>`;
const word = (t, x, ink, gap = 5) => { let o = ''; for (const c of t) { if (c === 'O') { o += oEye(x, ink); x += 102 + gap; } else if (c === ' ') x += 30; else { o += `<path d="${GLYPH[c][1]}" transform="translate(${x} 0)" fill="${ink}" fill-rule="evenodd"/>`; x += GLYPH[c][0] + gap; } } return [o, x - gap]; };
// The words stand on a shoe's sole.
function logo({ ink = INK, sole = ORANGE, cls = '' } = {}) {
  const [a, wa] = word('TRUST', 0, ink), [b, wb] = word('NO SOLE', 0, ink), k = wb / wa, h = 100 * k, y2 = h + 12, y3 = y2 + 106, n = 11, w = wb + 24, s = w / n;
  let d = `M-12 ${y3}H${wb + 12}V${y3 + 30}Q${wb + 12} ${y3 + 42} ${wb} ${y3 + 42}`; for (let i = n - 1; i > 0; i--) { const x = -12 + i * s; d += `H${f1(x + 8)}L${f1(x + 5)} ${y3 + 24}H${f1(x - 5)}L${f1(x - 8)} ${y3 + 42}`; } d += `H0Q-12 ${y3 + 42} -12 ${y3 + 30}Z`;
  return `<svg viewBox="-14 -4 ${f1(wb + 28)} ${f1(y3 + 50)}" class="${cls}" role="img" aria-label="Trust No Sole"><g transform="scale(${k})">${a}</g><g transform="translate(0 ${y2})">${b}</g><path d="${d}" fill="${sole}"/></svg>`;
}
// The icon: a footprint that is looking at somebody. Layers are separate, as both phone makers want.
const ICON = { light: [ORANGE, '#fff', INK], dark: ['#1C0B27', ORANGE, '#1C0B27'], tint: ['#1b1b1d', '#e9e9ee', '#1b1b1d'], mono: ['none', '#000', 'none'] };
function iconMark(bg, fg, ink, hole = bg) {
  const k = ink === 'none' ? hole : ink, g = (d, w) => `<path d="${d}" stroke="${hole}" stroke-width="${w}" fill="none"/>`;
  return `<g transform="translate(256 258) rotate(9) scale(1.160) translate(-110 -220)"><path d="M108 0C178 -6 222 48 222 124C222 190 192 216 188 262C185 300 200 328 196 374C192 418 156 440 111 440S30 418 26 374C22 328 37 300 34 262C30 216 -2 190 -2 122C-2 50 42 4 108 0Z" fill="${fg}"/>${g('M80 -12L92 50M148 -14L134 50M16 30L58 70M210 32L170 70', 15)}${g('M0 284Q110 262 220 284', 24)}
${[62, 156].map(x => `<path d="M${x - 14} 116H${x + 38}A26 26 0 0 1 ${x - 14} 116Z" fill="${k}"/><path d="M${x - 36} 112H${x + 38}" stroke="${k}" stroke-width="20" stroke-linecap="round"/>`).join('')}<path d="M92 200Q130 204 162 180" fill="none" stroke="${k}" stroke-width="19" stroke-linecap="round"/></g>`;
}
function icon(v = 'light', { cls = '', round = false } = {}) {
  const [bg, fg, ink] = ICON[v];
  if (v === 'mono') return `<svg viewBox="0 0 512 512" class="${cls}" role="img" aria-label="App icon, single colour"><mask id="mm">${iconMark('#000', '#fff', 'none', '#000')}</mask><rect width="512" height="512" fill="currentColor" mask="url(#mm)"/></svg>`;
  return `<svg viewBox="0 0 512 512" class="${cls}" role="img" aria-label="App icon"><rect width="512" height="512" fill="${bg}"/>${iconMark(bg, fg, ink)}</svg>`;
}
// The other idea for the icon: the mole in your shoe.
// Colours per version: ground, fur, skin, nose, shoe, shoe edge, whites.
const MOLE_ICON = { light: [ORANGE, INK, PINK, ORANGE, LILAC, '#fff', '#fff'], dark: ['#1C0B27', '#6B3FA0', PINK, ORANGE, '#4B2A63', LILAC, '#fff'], tint: ['#1b1b1d', '#77777f', '#c9c9d0', '#ffffff', '#4a4a50', '#e9e9ee', '#fff'] };
function iconMole(v = 'light', { cls = '' } = {}) {
  if (v === 'mono') return `<svg viewBox="0 0 512 512" class="${cls}" role="img" aria-label="Mole icon, single colour"><g fill="currentColor"><path fill-rule="evenodd" d="M116 330C112 160 160 74 256 74S400 160 396 330H352C364 262 322 232 256 232S148 262 160 330ZM196 176a26 26 0 1 0 .1 0ZM316 176a26 26 0 1 0 .1 0Z"/><ellipse cx="256" cy="270" rx="58" ry="38"/><path d="M60 352Q256 392 452 352V452H60Z"/></g></svg>`;
  const c = MOLE_ICON[v], m = { [ORANGE]: 3, [INK]: 1, [PINK]: 2, '#fff': 6 };
  const art = (moleTop(80, 1) + `<!--shoe-->` + paw(-50, 14, 1.05) + paw(58, 14, 1.05, -1)).replace(/#[0-9A-Fa-f]{3,6}/g, h => h in m ? c[m[h]] : h).split('<!--shoe-->');
  return `<svg viewBox="0 0 512 512" class="${cls}" role="img" aria-label="Mole icon"><rect width="512" height="512" fill="${c[0]}"/><g transform="translate(250 372) scale(2.300)">${art[0]}<path d="M-112 6Q0 26 116 6V80H-112Z" fill="${c[4]}"/><path d="M-112 6Q0 26 116 6V22Q0 42 -112 22Z" fill="${c[5]}"/>${art[1]}</g></svg>`;
}
