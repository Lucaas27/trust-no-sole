// The underside. A print for every traveller, and the private role reveal.
const PLATE = 'M106 6C166 2 208 52 208 124C208 186 178 214 174 262C171 302 188 330 184 374C180 416 148 434 111 434S42 416 38 374C34 330 51 302 48 262C44 212 12 182 12 120C12 56 50 10 106 6Z';
const rows = (n, y0, dy, f) => Array.from({ length: n }, (_, i) => f(y0 + i * dy, i)).join('');
// Prints use shape alone, never only colour. They mark a trail or sit beside a name. They never show who slipped away.
const PRINT = {
  bramble: rows(5, 40, 82, y => `<path d="M0 ${y}h86v52h-86zM134 ${y}h86v52h-86z"/>`),
  pip: rows(9, 22, 50, y => `<path d="M-10 ${y}q30 -34 60 0t60 0t60 0t60 0" fill="none" stroke="var(--k)" stroke-width="20"/>`),
  otto: rows(10, 26, 44, (y, i) => [0, 1, 2, 3, 4].map(k => `<circle cx="${k * 52 + (i % 2) * 26}" cy="${y}" r="13"/>`).join('')),
  magda: `<circle cx="110" cy="112" r="62"/><circle cx="110" cy="112" r="34" fill="var(--s)"/><path d="M40 330h140v84H40z"/>` + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<circle cx="${110 + 84 * Math.cos(k * .628)}" cy="${112 + 90 * Math.sin(k * .628)}" r="9"/>`).join(''),
  rufus: [150, 112, 74, 36].map((r, i) => `<path d="M${110 - r} 124L110 ${124 - r}L${110 + r} 124L110 ${124 + r}Z" fill="${i % 2 ? 'var(--s)' : 'var(--k)'}"/>`).join('') + rows(4, 300, 36, y => `<path d="M0 ${y}h220v18h-220z"/>`),
  juno: `<path d="M94 40h32v360H94z"/>` + [[62, 104], [158, 104], [66, 350], [154, 350]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="36"/><circle cx="${x}" cy="${y}" r="13" fill="var(--s)"/>`).join(''),
  stan: `<path d="M0 60h220v110H0zM0 316h220v90H0z"/><path d="M20 96q80 24 180 0M20 132q80 24 180 0M20 352q80 20 180 0" fill="none" stroke="var(--s)" stroke-width="9"/>`,
  duchess: null,
};
let uid = 0;
function print(id, { sole = INK, tread = LILAC, cls = '', label = '' } = {}) {
  const v = `style="--s:${sole};--k:${tread}" class="${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}`;
  if (id === 'duchess') return `<svg viewBox="0 0 220 440" ${v}><path d="M110 10C168 10 192 70 184 140C178 196 146 226 136 262H84C74 226 42 196 36 140C28 70 52 10 110 10Z" fill="var(--s)"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${f1(110 + 40 * Math.cos(i * .698))}" cy="${f1(122 + 46 * Math.sin(i * .698))}" r="18" fill="var(--k)"/>`).join('')}<rect x="80" y="350" width="60" height="70" rx="22" fill="var(--s)"/><circle cx="110" cy="385" r="13" fill="var(--k)"/></svg>`;
  const k = 'p' + uid++;
  return `<svg viewBox="0 0 220 440" ${v}><clipPath id="${k}"><path d="${PLATE}" transform="translate(9 18) scale(.918)"/></clipPath><path d="${PLATE}" fill="var(--s)"/><g fill="var(--k)" clip-path="url(#${k})">${PRINT[id]}</g></svg>`;
}
// The role. Both versions use the same shapes, colours and places, so a glance from the side sees one picture:
// eyes or stars, a nose or the middle of a rosette, a snout or its petals, teeth or its ribbons.
function roleSole(mole) {
  const treads = [-64, -38, -12, 14, 40, 66].map(a => `<path d="M-13 -92L-17 -66Q0 -60 17 -66L13 -92Q0 -97 -13 -92Z" transform="translate(110 118) rotate(${a})" fill="#5D3A86"/>`).join('') + [352, 380].map((y, i) => `<path d="M${62 + i * 6} ${y}H${160 - i * 6}V${y + 16}H${62 + i * 6}Z" fill="#5D3A86"/>`).join('');
  const art = mole ? `<ellipse cx="110" cy="146" rx="50" ry="29" fill="${PINK}"/><path d="M96 166H124V182Q124 187 119 187H111V170H109V187H101Q96 187 96 182Z" fill="#fff"/><path d="M80 158Q110 184 140 158" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="110" cy="124" rx="27" ry="19" fill="${ORANGE}"/><circle cx="84" cy="94" r="11" fill="#fff"/><circle cx="136" cy="94" r="11" fill="#fff"/><circle cx="87" cy="95" r="5" fill="${INK}"/><circle cx="133" cy="95" r="5" fill="${INK}"/>`
    : `<path d="M92 158L84 194L98 188L106 198L112 164L118 198L126 188L140 194L128 158Z" fill="#fff"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${f1(110 + 27 * Math.cos(i * .6283))}" cy="${f1(138 + 27 * Math.sin(i * .6283))}" r="12" fill="${PINK}"/>`).join('')}<circle cx="110" cy="138" r="30" fill="${PINK}"/><circle cx="110" cy="138" r="21" fill="${ORANGE}"/><path d="M84 82L88 90L96 94L88 98L84 106L80 98L72 94L80 90ZM136 82L140 90L148 94L140 98L136 106L132 98L124 94L132 90Z" fill="#fff"/>`;
  return `<svg viewBox="0 0 220 440" aria-hidden="true"><path d="${PLATE}" fill="${INK}"/>${treads}${art}</svg>`;
}
