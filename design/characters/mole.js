// The mole. Host, storyteller and culprit: never a traveller you can pick.
// The only one with no shoes, which is why it hides in yours. Orange belongs to it alone.
const paw = (x, y, s = 1, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="M-25 -4C-25 -20 -12 -24 2 -23C18 -22 27 -14 27 0C27 10 20 15 0 15S-25 10 -25 -4Z" fill="${PINK}"/><path d="M-17 11V${17}M-5.500 13V20M6.500 13V20M18 11V17" stroke="#fff" stroke-width="8.500" stroke-linecap="round"/></g>`;
// Head and shoulders, standing on (0, 0) and reaching up.
function moleTop(deep = 40, look = 1) {
  return `<path d="M-38 ${deep}V4C-58 -8 -62 -26 -62 -52C-62 -106 -32 -132 2 -132S66 -106 66 -52C66 -26 62 -8 42 4V${deep}Z" fill="${INK}"/>
<path d="M-10 -131Q-12 -146 -22 -148M2 -132Q3 -150 -2 -156M13 -131Q18 -144 26 -146" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
<path d="M-52 -40L-88 -50M-52 -28L-88 -26M66 -40L100 -50M66 -28L100 -26" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="6" cy="-38" rx="48" ry="31" fill="${PINK}"/>
<path d="M-8 -14H20V4Q20 9 15 9H7V-10H5V9H-3Q-8 9 -8 4Z" fill="#fff"/><path d="M-32 -30Q6 8 44 -34" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="6" cy="-60" rx="27" ry="19" fill="${ORANGE}"/><ellipse cx="-3" cy="-67" rx="8" ry="4.500" fill="#FFC79A"/>
${[-20, 34].map((x, i) => `<circle cx="${x}" cy="-92" r="12" fill="#fff"/><circle cx="${x + 4 * look}" cy="-91" r="5.500" fill="${INK}"/><path d="M${x - 14} ${i ? -99 : -107}L${x + 14} ${i ? -107 : -99}" stroke="${INK}" stroke-width="9"/><path d="M${x - 13} -108H${x + 13}" stroke="${LILAC}" stroke-width="5" stroke-linecap="round" transform="rotate(${i ? -20 : 14} ${x} -107)"/>`).join('')}`;
}
// The whole mole, barefoot. Box 240 by 240.
const mole = ({ cls = '', label = 'The mole' } = {}) => `<svg viewBox="0 0 240 240" class="${cls}" role="img" aria-label="${label}"><path d="M52 206H104V218Q104 226 94 226H40Q30 226 32 216Q36 206 52 206ZM190 206H138V218Q138 226 148 226H202Q212 226 210 216Q206 206 190 206Z" fill="${PINK}"/><path d="M36 224v-7M48 224v-7M60 224v-7M206 224v-7M194 224v-7M182 224v-7" stroke="#fff" stroke-width="6" stroke-linecap="round"/><g transform="translate(120 172)"><path d="M-54 -20C-80 14 -74 44 -40 44H44C78 44 84 14 58 -20Z" fill="${INK}"/>${moleTop(40)}${paw(-52, 2, .95)}${paw(56, 2, .95, -1)}</g></svg>`;

// The unmasking: the mole climbs out of the shoe it was wearing. Works for all eight, so any traveller can be it.
const CAUGHT = { lid: [.08, .08], look: [-.75, -.75], pup: .44, brow: [[-9, -14], [-9, 14]], mouth: 'wobble', fx: '' };
function unmask(id, { cls = '', label = '' } = {}) {
  const c = CAST[id], q = parts(id, CAUGHT), [x, y, s, deep, lift = 0] = c.rim;
  return `<svg viewBox="-24 -130 288 356" class="unmask ${cls}" role="img" aria-label="${label || c.name + ' was the mole'}">${q.behind}<g class="rise"><g transform="translate(${x} ${y - lift}) scale(${s})">${moleTop(deep, 1)}</g></g>${q.body}${q.toe}<g>${q.sole}</g>${q.trim}${q.front}<g class="paws" transform="translate(${x} ${y})">${paw(-40 * s, 0, s * .92)}${paw(46 * s, 0, s * .92, -1)}</g>${q.face}</svg>`;
}
