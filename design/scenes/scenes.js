// Trust No Sole: places. Drawn as vectors in code by Claude. No image generator.
// One picture, several layers: the same scene gives day, night, fog and the blown-up bridge.
// Needs characters/cast.js first (INK, ORANGE, f1, shoe). Orange appears only when the mole has struck.
const DAY = { sky: '#CDB6F5', sky2: '#DCCBFA', sun: '#FFF3E0', far: '#B99CEC', peak: '#FFFFFF', peakS: '#E0D3F7', tan: '#E9B273', tanS: '#D6974F', green: '#0F6B4F', greenS: '#0A5039', greenL: '#2C8A6A', road: '#FFFFFF', roadS: '#E0D3F7', w: '#FFFFFF', s: '#D9C9F5', r: '#6B3FA0', k: '#2A1238', deep: '#7E5CC0', lace: '#FFFFFF', post: '#8A5426' };
const NIGHT = { sky: '#2A0B35', sky2: '#3A1547', sun: '#FFF3E0', far: '#4B2560', peak: '#8468AE', peakS: '#66498F', tan: '#7A4F78', tanS: '#643C68', green: '#14483F', greenS: '#0D352F', greenL: '#1E5C50', road: '#8A66BC', roadS: '#6D4B9E', w: '#A98BDD', s: '#8264B4', r: '#4B2560', k: '#FFD75E', deep: '#1B0624', lace: '#FFFFFF', post: '#C08A5C' };
const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`;
const L = (d, s, w, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const arches = (x, y, n, gap, w, h, f) => Array.from({ length: n }, (_, i) => { const a = f1(x + i * gap); return P(`M${a} ${y}V${f1(y - h + w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`, f); }).join('');
const house = (x, w, h, c, roof = 0) => P(`M${x} 0V${-h}H${x + w}V0Z`, c.w) + P(`M${x + w * .62} 0V${-h}H${x + w}V0Z`, c.s) + (roof ? P(`M${x - 3} ${-h}L${x + w / 2} ${-h - roof}L${x + w + 3} ${-h}Z`, c.r) : P(`M${x - 2} ${-h - 6}H${x + w + 2}V${-h}H${x - 2}Z`, c.r)) + `<rect x="${x + w * .22}" y="${-h + 8}" width="5" height="8" fill="${c.k}"/><rect x="${x + w * .22}" y="${-h + 24}" width="5" height="8" fill="${c.k}"${h < 38 ? ' opacity="0"' : ''}/>`;

// Every landmark stands on (0, 0), is about 110 wide and 60 to 135 tall, and is lit from the left.
const LANDMARK = {
  calais: c => house(-56, 26, 30, c, 14) + house(-30, 22, 40, c, 12) + house(24, 28, 26, c, 13) + P('M-9 0L-5 -92H15L19 0Z', c.w) + P('M7 0L6 -92H15L19 0Z', c.s) + P('M-7 -44L-6 -66H16.200L17.200 -44Z', c.r) + P('M-9 0L-8 -22H18L19 0Z', c.r) + P('M-9 -92H19V-98H-9Z', c.k === '#2A1238' ? c.k : c.r) + P('M-3 -98V-114H13V-98Z', '#FFD75E') + P('M-6 -114Q5 -130 16 -114Z', c.r),
  paris: c => house(-62, 26, 36, c) + house(32, 30, 32, c) + P('M-34 0C-15 -28 -8 -70 -3 -126H3C8 -70 15 -28 34 0H19C14 -20 6 -28 0 -28S-14 -20 -19 0Z', c.w) + P('M0 -126H3C8 -70 15 -28 34 0H19C14 -20 6 -28 0 -28Z', c.s) + P('M-21 -34H21V-28H-21ZM-12 -66H12V-61H-12Z', c.r) + L('M0 -126V-138', c.w, 3) + L('M-9 -36L5 -60M9 -36L-5 -60M-5 -68L3 -88M5 -68L-3 -88', c.r, 2),
  lyon: c => house(-64, 22, 46, c, 9) + house(42, 22, 40, c, 9) + P('M-32 0V-50H32V0Z', c.w) + P('M8 0V-50H32V0Z', c.s) + P('M-24 -50L0 -72L24 -50Z', c.w) + P('M0 -72L24 -50H0Z', c.s) + [-42, 26].map(x => P(`M${x} 0V-76H${x + 16}V0Z`, c.w) + P(`M${x + 9} 0V-76H${x + 16}V0Z`, c.s) + P(`M${x - 3} -76V-86H${x + 1}V-81H${x + 6}V-86H${x + 10}V-81H${x + 15}V-86H${x + 19}V-76Z`, c.r)).join('') + arches(-20, 0, 3, 15, 10, 28, c.k) + `<circle cx="0" cy="-54" r="6" fill="${c.k}"/>` + L('M0 -72V-86M-5 -80H5', c.r, 3.500),
  milan: c => P('M-58 0V-34L-36 -50L-18 -66L0 -86L18 -66L36 -50L58 -34V0Z', c.w) + P('M0 0V-86L18 -66L36 -50L58 -34V0Z', c.s) + [-58, -47, -36, -27, -18, -9, 0, 9, 18, 27, 36, 47, 58].map(x => { const y = -34 - (58 - Math.abs(x)) * .9; return P(`M${x - 3} ${f1(y + 8)}L${x} ${f1(y - 16)}L${x + 3} ${f1(y + 8)}Z`, x > 0 ? c.s : c.w); }).join('') + [-36, -18, 18, 36].map(x => L(`M${x} 0V-38`, c.r, 2)).join('') + arches(-52, 0, 2, 17, 10, 22, c.k) + arches(25, 0, 2, 17, 10, 22, c.k) + arches(-8, 0, 1, 0, 16, 34, c.k) + arches(-5, -44, 1, 0, 10, 16, c.k),
  pisa: c => P('M-60 0V-32L-38 -46L-16 -32V0Z', c.w) + P('M-38 0V-46L-16 -32V0Z', c.s) + arches(-55, 0, 3, 12, 8, 18, c.k) + P('M-62 -31L-38 -48L-14 -31L-17 -28L-38 -42L-59 -28Z', c.r) + `<g transform="translate(16 0) rotate(8)">${pisaTower(c)}</g>`,
  rome: c => colosseum(c),
};
// Eight floors, arcades all the way round, and a smaller belfry on top.
function pisaTower(c) {
  let o = P('M-17 0V-112H17V0Z', c.w) + P('M5 0V-112H17V0Z', c.s);
  for (let i = 0; i < 7; i++) o += P(`M-19 ${-i * 16 - 16}H19V${-i * 16 - 13}H-19Z`, c.r) + arches(-14.500, -i * 16 - 1.500, 4, 7.700, 5, 11, c.k);
  return o + P('M-12 -112V-128H12V-112Z', c.w) + P('M4 -112V-128H12V-112Z', c.s) + arches(-8, -113, 2, 9, 6, 12, c.k) + P('M-14 -128H14V-131H-14Z', c.r) + L('M0 -131V-144', c.r, 2) + P('M0 -144L12 -140L0 -136Z', c.r);
}
function colosseum(c) {
  const back = 'M-62 0V-46Q-30 -36 4 -37L10 -52Q40 -56 62 -66V0Z', whole = P('M-62 0V-52Q-30 -64 -2 -66L4 -82Q36 -84 62 -74V0Z', c.w) + P('M20 0V-83Q44 -82 62 -74V0Z', c.s);
  return whole + [0, 1].map(r => arches(-57, -5 - r * 23, 10, 11.800, 7, 16, c.k)).join('') + arches(2, -55, 5, 11.800, 7, 15, c.k) + P('M-64 -24Q0 -30 64 -24V-20.500Q0 -26.500 -64 -20.500ZM-64 -47Q0 -53 64 -47V-43.500Q0 -49.500 -64 -43.500Z', c.r) + P('M-65 0H65V4H-65Z', c.r);
}
const pine = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M0 0V-40', c.post, 5)}${P('M-30 -38Q-28 -62 0 -62T30 -38Q0 -46 -30 -38Z', c.greenS)}${P('M-22 -50Q-10 -62 6 -61Q-8 -54 -22 -50Z', c.greenL)}</g>`;
const cypress = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${P('M0 0C-13 -8 -11 -44 0 -64C11 -44 13 -8 0 0Z', c.greenS)}${P('M-3 -8C-10 -20 -7 -42 0 -58C-3 -38 -4 -22 -3 -8Z', c.greenL)}</g>`;
const cloud = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><circle cx="-26" r="16"/><circle cx="-4" cy="-10" r="22"/><circle cx="24" cy="-2" r="17"/><rect x="-42" y="-2" width="83" height="18" rx="9"/></g>`;
const star = (x, y, r) => P(`M${x} ${y - r}L${f1(x + r * .3)} ${f1(y - r * .3)}L${x + r} ${y}L${f1(x + r * .3)} ${f1(y + r * .3)}L${x} ${y + r}L${f1(x - r * .3)} ${f1(y + r * .3)}L${x - r} ${y}L${f1(x - r * .3)} ${f1(y - r * .3)}Z`, '#FFF3E0');

// A stretch of road near one town. 400 wide and 420 tall; the road is the bottom 60. Crop from the top to fit.
function place(town = 'paris', { night = false, cls = '', fog = false, layers = false } = {}) {
  const c = night ? NIGHT : DAY, T = TOWNS[town];
  const sky = `<rect width="400" height="420" fill="${c.sky}"/>${night ? star(40, 214, 6) + star(118, 176, 4) + star(238, 158, 5) + star(376, 128, 5) + star(206, 214, 3.500) + star(24, 158, 4) : cloud(70, 212, .8, c.sky2) + cloud(262, 186, .9, c.sky2)}`;
  const sun = `<g class="sun"><circle cx="172" cy="206" r="25" fill="${c.sun}"/>${night ? `<circle cx="182" cy="199" r="22" fill="${c.sky}"/>` : ''}</g>`;
  const back = T.back === 'peaks' ? P('M-10 330L56 196L104 268L166 168L232 276L292 188L410 330Z', c.peakS) + P('M56 196L82 236L62 246L50 232L36 238ZM166 168L200 224L176 214L160 230L138 214ZM292 188L330 234L302 226L286 240L268 222Z', c.peak) : T.back === 'sea' ? P('M0 262H400V420H0Z', c.far) + L('M20 284H70M110 276H170M250 288H300M330 274H384', c.sky2, 4) : P('M-10 420V270Q60 196 150 246Q230 176 320 236Q370 220 410 250V420Z', c.far);
  const land = T.back === 'sea' ? P('M150 420V320Q250 280 410 284V420Z', c.tan) : P('M-10 420V318Q90 246 210 268T410 262V420Z', c.tan);
  const fields = T.back === 'sea' ? '' : L('M20 330Q90 280 190 280M44 344Q110 298 220 296M74 358Q140 316 250 312', c.tanS, 5);
  const mark = `<g class="mark" transform="translate(${T.x} ${T.y}) scale(${T.s})">${LANDMARK[town](c)}</g>`;
  const near = P('M-10 420V352Q70 304 168 336T410 326V420Z', c.green) + P('M-10 420V372Q110 338 236 362T410 354V420Z', c.greenS) + (T.trees === 'pine' ? pine(52, 340, 1.25, c) + pine(386, 340, 1, c) : cypress(44, 340, 1.15, c) + cypress(66, 336, .85, c) + cypress(214, 342, .9, c));
  const road = `<rect y="360" width="400" height="60" fill="${c.road}"/><rect y="360" width="400" height="5" fill="${c.roadS}"/>`;
  const mist = fog ? fogBank(night) : '';
  if (layers) return { sky, sun, back, land: land + fields, mark, near, road, mist };
  return `<svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMax slice" class="${cls}" aria-hidden="true">${sky}${fog ? '' : sun}${back}${land}${fields}${fog ? '' : mark}${near}${mist}${road}</svg>`;
}
// The same picture, cropped for a small card.
const townCard = (t, night) => place(t, { night }).replace('viewBox="0 0 400 420"', 'viewBox="70 128 330 226"').replace('xMidYMax', 'xMidYMid');
const fogBank = night => { const a = night ? '#5A3870' : '#EFE8FD', b = night ? '#4B2A60' : '#DCCBFA'; return `<g class="fog">${[[40, 210, 1.7], [170, 180, 2.1], [320, 214, 1.9]].map(q => cloud(...q, b)).join('')}${[[-6, 290, 2], [112, 262, 2.1], [250, 284, 2.300], [392, 268, 2]].map(q => cloud(...q, a)).join('')}<rect x="-10" y="290" width="420" height="80" fill="${a}"/></g>`; };

// The lace bridge. state: 0 whole, 1 gone. Between the two the clip moves the parts itself.
function bridge(night = true, blown = false) {
  const c = night ? NIGHT : DAY, post = x => `<g transform="translate(${x} 0)">${P('M-17 176V60Q-17 48 -5 48H5Q17 48 17 60V176Z', '#E3A867')}${P('M4 176V48H5Q17 48 17 60V176Z', '#C4884A')}${[74, 104, 134].map(y => `<circle cx="0" cy="${y}" r="7" fill="${INK}"/><circle cx="0" cy="${y}" r="3" fill="${c.sky}"/>`).join('')}</g>`;
  const X = [0, 1, 2, 3, 4], seg = i => 106 + i * 37.600, deck = X.map(i => `<rect class="plank" x="${seg(i) + 2}" y="146" width="33" height="11" rx="4" fill="#E3A867"/>`).join('');
  const lace = X.map(i => L(`M${seg(i)} 86L${f1(seg(i) + 37.600)} 140M${seg(i)} 140L${f1(seg(i) + 37.600)} 86`, c.lace, 6, ' class="lc"')).join('') + L('M100 86H300M100 140H300', c.lace, 5, ' class="lc"');
  const cliff = P('M-420 340V152H100Q112 152 110 172L98 232L112 268L96 340Z', c.green) + P('M-420 340V172H102L98 232L112 268L96 340Z', c.tan) + P('M60 340L78 260L62 210L74 172H102L98 232L112 268L96 340Z', c.tanS) + P('M820 340V152H300Q288 152 290 172L302 226L288 272L304 340Z', c.green) + P('M820 340V172H298L302 226L288 272L304 340Z', c.tan) + P('M298 172H330L322 240L336 340H304L288 272L302 226Z', c.tanS);
  const loose = `${L('M100 86C124 96 138 78 128 62S104 44 122 28', c.lace, 7)}${L('M100 140C120 150 136 166 128 188S104 212 118 234', c.lace, 7)}${L('M300 86C278 92 262 74 274 56S300 38 284 18', c.lace, 7)}${L('M300 140C284 154 268 162 276 186S298 206 286 230', c.lace, 7)}`;
  const boom = `<g class="boom">${P('M200 -6L218 58L262 14L250 76L318 62L264 104L322 134L256 138L276 200L222 158L204 222L184 160L128 200L148 140L82 142L138 106L78 66L148 76L136 12L182 58Z', ORANGE)}${P('M200 44L210 84L240 62L230 96L270 100L234 116L252 148L216 134L204 176L190 136L152 152L168 118L130 106L168 98L156 62L190 84Z', '#FFD75E')}</g>`;
  // What falls off it. Only the clip shows them: on the page that stays, they have fallen out of sight.
  const bits = `<g class="bits">${[[152, 236, 20, 24], [206, 262, -30, 30], [250, 232, 44, 20], [180, 292, 12, 16], [236, 296, -14, 18], [128, 276, 60, 14]].map(([x, y, r, s]) => `<path d="M${-s} ${-s * .4}L${-s * .2} ${-s}L${s} ${-s * .3}L${s * .6} ${s * .8}L${-s * .6} ${s * .7}Z" transform="translate(${x} ${y}) rotate(${r})" fill="#E3A867"/>`).join('')}</g>`;
  return { cliff, posts: post(84) + post(316), deck: `<g class="deck">${lace}${deck}</g>`, loose: `<g class="loose">${loose}</g>`, boom, bits, now: blown ? cliff + boom + post(84) + post(316) + loose : cliff + `<g class="deck">${lace}${deck}</g>` + post(84) + post(316) };
}
// The hills and more sky past both edges, for a picture too short for the bridge at full width. It gets smaller then, and these fill the sides. The ground in bridge() goes as far.
const bridgeSides = (c, night) => P('M-420 340V132Q-310 84 -200 130Q-90 78 -10 150L20 152V340ZM820 340V126Q710 160 600 122Q500 84 410 140L380 142V340Z', c.far) + (night ? star(-100, 30, 5) + star(-40, 88, 4) + star(470, 34, 6) : cloud(-96, 62, .7, c.sky2) + cloud(500, 44, .75, c.sky2));
// The gorge further down, for the clip, where the bridge fills the screen.
const bridgeDeep = c => P('M90 339H310V600H90Z', c.deep) + P('M-420 339H96L110 398L94 470L108 600H-420Z', c.tan) + P('M60 339H96L110 398L94 470L108 600H66L76 470L58 398Z', c.tanS) + P('M820 339H304L288 404L304 480L292 600H820Z', c.tan) + P('M336 339H304L288 404L304 480L292 600H328L340 480L326 404Z', c.tanS);
const bridgeScene = ({ night = true, blown = false, cls = '' } = {}) => { const c = night ? NIGHT : DAY; return `<svg viewBox="0 -12 400 262" preserveAspectRatio="xMidYMin meet" class="${cls}" aria-hidden="true"><rect x="-420" y="-200" width="1240" height="730" fill="${c.sky}"/>${bridgeSides(c, night)}${night ? star(40, 40, 6) + star(116, 18, 4) + star(330, 26, 5) : cloud(70, 50, .8, c.sky2)}<circle cx="352" cy="66" r="22" fill="${c.sun}"/>${night ? `<circle cx="361" cy="60" r="19" fill="${c.sky}"/>` : ''}${P('M-10 340V150Q70 92 150 140Q230 88 300 134Q360 118 410 140V340Z', c.far)}${P('M96 340L112 268L98 232L110 172H290L302 226L288 272L304 340Z', c.deep)}${bridge(night, blown).now}</svg>`; };

// Rome at the end of the bar: the Colosseum of the map, with fewer arches. It stands on (0, 0) and is 34 wide.
const smallRome = night => { const [a, b, k] = night ? ['#CDB6F5', '#AE92E6', INK] : ['#FFFFFF', '#C9B3F1', INK]; return P('M0 0V-15Q8 -18 17 -18L19 -23Q28 -23.500 34 -21V0Z', a) + P('M23 0V-23.300Q29 -23 34 -21V0Z', b) + [3, 9, 15, 21, 27].map(x => [-1.5, -10].map(y => P(`M${x} ${y}v-4a2 2 0 0 1 4 0v4z`, k)).join('')).join(''); };

/* ---------- Rome's map ---------- */
// km = distance left when you arrive. Near the real road distances, rounded. With these, all three example games in GAMEPLAY.md reach towns on different days.
const TOWNS = {
  calais: { name: 'Calais', km: 1680, back: 'sea', x: 290, y: 296, s: 1.35, trees: 'cypress', m: [118, 62], lm: [160, 66, .42], tx: [104, 58, 'end'] },
  paris: { name: 'Paris', km: 1400, back: 'hills', x: 334, y: 314, s: 1.12, trees: 'cypress', m: [112, 144], lm: [66, 158, .46], tx: [66, 178, 'middle'] },
  lyon: { name: 'Lyon', km: 1010, back: 'hills', x: 304, y: 310, s: 1.3, trees: 'cypress', m: [138, 236], lm: [86, 250, .46], tx: [122, 268, 'end'] },
  milan: { name: 'Milan', km: 580, back: 'peaks', x: 306, y: 312, s: 1.3, trees: 'cypress', m: [232, 306], lm: [300, 296, .48], tx: [252, 326, 'start'] },
  pisa: { name: 'Pisa', km: 350, back: 'hills', x: 322, y: 314, s: 1.12, trees: 'cypress', m: [214, 392], lm: [160, 404, .46], tx: [158, 424, 'middle'] },
  rome: { name: 'Rome', km: 0, back: 'hills', x: 296, y: 312, s: 1.3, trees: 'pine', m: [262, 486], lm: [192, 502, .56], tx: [194, 526, 'middle'] },
};
const ORDER = Object.keys(TOWNS);
const near = km => ORDER.filter(t => TOWNS[t].km >= km).pop() || 'calais';
// The road as straight pieces between eyelets, with a bend in each so it hangs like a lace.
const ROAD = [['calais', [96, 104]], ['paris', [150, 188]], ['lyon', [190, 246]], ['milan', [246, 356]], ['pisa', [220, 446]], ['rome']];
const roadD = ROAD.slice(0, -1).map(([t, q], i) => { const a = TOWNS[t].m, b = TOWNS[ROAD[i + 1][0]].m; return `${i ? '' : `M${a.join(' ')}`}Q${q.join(' ')} ${b.join(' ')}`; }).join('');
const at = km => { for (let i = 0; i < 5; i++) { const a = TOWNS[ORDER[i]], b = TOWNS[ORDER[i + 1]]; if (km <= a.km && km >= b.km) { const t = (a.km - km) / (a.km - b.km), q = ROAD[i][1], u = 1 - t; return [0, 1].map(k => u * u * a.m[k] + 2 * u * t * q[k] + t * t * b.m[k]).concat(i, t); } } return [...TOWNS.calais.m, 0, 0]; };
const cut = km => { const [, , n, t] = at(km); let d = `M${TOWNS.calais.m.join(' ')}`; for (let i = 0; i <= n; i++) { const a = TOWNS[ORDER[i]].m, b = TOWNS[ORDER[i + 1]].m, q = ROAD[i][1], k = i < n ? 1 : t; const c = [0, 1].map(j => a[j] + (q[j] - a[j]) * k), e = [0, 1].map(j => (1 - k) * (1 - k) * a[j] + 2 * (1 - k) * k * q[j] + k * k * b[j]); d += `Q${f1(c[0])} ${f1(c[1])} ${f1(e[0])} ${f1(e[1])}`; } return d; };
// Day 1's marker, with everyone's shoe in two rows, you first. Its point and its right edge stay where one shoe has them.
const crewMarker = (ids, [x, y]) => { const T = 28, G = 3, cols = Math.ceil(ids.length / 2), w = cols * (T + G) - G + 6, h = 2 * T + G + 6, l = x + 24 - w, t = y - 18 - h;
  return `<g class="here">${P(`M${x} ${y - 3}L${x - 11} ${y - 20}H${x + 11}Z`, INK)}<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="12" fill="${INK}"/>${[ids.slice(0, cols), ids.slice(cols)].map((row, j) => row.map((id, i) => { const [a, b, c] = CAST[id].crop, X = l + 3 + i * (T + G) + (cols - row.length) * (T + G) / 2, Y = t + 3 + j * (T + G); return `<clipPath id="cm-${id}"><rect class="tl" x="${X}" y="${Y}" width="${T}" height="${T}" rx="9"/></clipPath><g clip-path="url(#cm-${id})"><svg x="${X}" y="${Y}" width="${T}" height="${T}" viewBox="${a} ${b} ${c} ${c}"><rect x="-60" y="-60" width="400" height="400" fill="#AE92E6"/>${shoe(id, 'neutral', { inner: true, still: true })}</svg></g>`; }).join('')).join('')}</g>`; };
// With `layers` the parts that change on their own come apart: the eyes, the lace, the eyelets, the fog and the marker.
function romeMap(km = 1160, { night = false, fog = false, me = 'rufus', crew, cls = '', awake = km <= 0, layers = false } = {}) {
  const c = night ? NIGHT : DAY, sea = night ? '#2A0B35' : '#CDB6F5', land = night ? '#4B2560' : '#F1EAFE', landS = night ? '#5A3170' : '#E0D3F7', boot = night ? '#14564A' : '#0F6B4F', bootS = night ? '#0D3F36' : '#0A5039', ink = night ? '#fff' : INK, [x, y] = at(km), gone = t => TOWNS[t].km >= km;
  const wave = (a, b) => L(`M${a} ${b}q8 -7 16 0t16 0`, night ? '#4B2560' : '#B99CEC', 3.500);
  const italy = 'M170 322C166 298 178 276 206 270C240 262 286 262 312 276C326 284 322 300 308 308C296 316 292 336 300 364C311 402 326 430 334 462C348 464 358 476 354 490C352 498 346 502 344 508C356 530 366 552 362 588H190C182 560 196 540 224 534C250 528 262 516 256 496C250 478 232 470 216 438C202 410 198 380 192 352C188 338 174 340 170 322Z';
  // All of Spain and Portugal, smaller than life so that they fit. Joined to France along the Pyrenees.
  const spain = 'M60 268C58 284 54 290 44 291C34 293 28 289 18 292Q8 295 10 306C13 318 9 330 7 342C5 352 11 362 11 374Q11 385 18 385Q27 383 33 385C39 389 42 401 50 402C58 402 62 397 74 397Q82 396 85 384C87 376 98 374 98 366C97 356 88 352 92 343C97 333 112 332 119 324L110 304Z';
  const portugal = 'M11.500 312Q20 309 29 312Q25 324 28 336Q23 346 27 356Q24 370 27 384.200Q22 385 18 385Q11 385 11 374C11 362 5 352 7 342C9 330 13 322 11.500 312Z';
  const peak = ([a, b, s]) => `<g transform="translate(${a} ${b}) scale(${s})">${P('M-22 14L0 -24L22 14Z', night ? '#8468AE' : '#B99CEC')}${P('M0 -24L22 14H4Z', night ? '#66498F' : '#9E7EDB')}${P('M-9 -8L0 -24L9 -8L4 -4L0 -9L-4 -3Z', '#fff')}</g>`;
  const soleP = 'M188 584H364Q370 584 369 592L366 618Q365 624 358 624H334Q328 624 327 618L325 606H200Q186 606 186 594Q184 584 188 584Z';
  const eye = (a, b) => awake ? `<circle cx="${a}" cy="${b}" r="13" fill="#fff"/><circle cx="${a - 4}" cy="${b - 3}" r="6.500" fill="${INK}"/>` : `<circle cx="${a}" cy="${b}" r="13" fill="${bootS}"/>` + L(`M${a - 8} ${b + 1}Q${a} ${b + 8} ${a + 8} ${b + 1}`, '#fff', 3.200);
  const ground = `<rect x="-60" y="-200" width="500" height="1060" fill="${sea}"/>${[[122, 352], [58, 434], [18, 560], [70, 600], [110, 470], [330, 392], [340, 220], [24, 484], [120, 628], [8, 262]].map(q => wave(...q)).join('')}
${P('M-60 -200H66Q80 -40 58 6Q40 26 8 20L-60 34Z', land)}${P('M58 6Q40 26 8 20L10 27Q44 34 62 12Z', '#fff')}
${P('M440 -200H150Q160 20 122 44Q96 58 84 76Q58 84 40 72Q34 92 58 104Q30 108 8 118Q-6 128 16 138Q44 142 52 166Q58 206 52 246Q46 284 66 294Q96 300 116 320Q134 334 172 336C168 306 176 276 206 270C240 262 286 262 312 276C330 280 350 262 440 258Z', land)}
${P(spain, land)}${P(portugal, landS)}
<g>${[[66, 294, .42], [78, 300, .5], [91, 305, .5], [104, 311, .44]].map(peak).join('')}</g>
${P('M206 60Q250 40 300 70T440 80V160Q380 190 320 160T210 140Q180 100 206 60ZM60 190Q80 176 100 196T112 226Q84 236 66 222Z', landS)}
<g>${[[158, 296, 1], [178, 268, 1.25], [204, 250, 1.35], [234, 240, 1.2], [262, 238, 1.35], [292, 244, 1.1], [320, 252, .95]].map(peak).join('')}</g>
${P(italy, boot)}${P(soleP, '#E3A867')}${P('M187 584H369V592H185Q184 584 187 584Z', '#F2C48D')}
${P('M308 308C296 316 292 336 300 364C311 402 326 430 334 462C348 464 358 476 354 490C352 498 346 502 344 508C356 530 364 554 362 584H338Q344 540 318 492Q290 440 282 372Q276 326 308 308Z', bootS)}${L('M268 548L300 536M262 566L296 556', '#fff', 6)}
`, eyes = `${eye(282, 512)}${eye(309, 506)}`, near = `${L('M200 566Q212 576 228 566', '#fff', 4)}
${P('M112 596Q136 584 164 590Q166 602 150 616Q140 628 128 616Q112 610 112 596Z', boot)}${P('M110 380Q122 372 124 388T116 412Q106 402 110 380ZM104 424Q124 416 126 438T118 474Q102 472 100 448Z', night ? '#4B2560' : '#F1EAFE')}
${ORDER.map(t => { const [a, b, s] = TOWNS[t].lm; return `<g transform="translate(${a} ${b}) scale(${s})">${LANDMARK[t]({ ...c, ...(night ? {} : { s: '#C9B3F1' }) })}</g>`; }).join('')}
`, road = `${L(roadD, INK, 10)}${L(roadD, night ? '#8A66BC' : '#AE92E6', 4, ' stroke-dasharray="1 8"')}`, lace = `${fog ? L(cut(km), '#fff', 5.500) : km < 1680 ? L(cut(km), '#fff', 5.500) : ''}
`, eyelets = `${ORDER.map(t => { const { m: [a, b], name, tx } = TOWNS[t]; return `<circle cx="${a}" cy="${b}" r="9.500" fill="${INK}"/><circle cx="${a}" cy="${b}" r="5" fill="${gone(t) ? '#fff' : '#7E5CC0'}"/><text x="${tx[0]}" y="${tx[1]}" text-anchor="${tx[2]}" class="tn" fill="${t === 'milan' ? '#fff' : ink}">${name}</text>`; }).join('')}
`, mist = `${fog ? `<g class="fog">${[[180, 420, 1.500], [270, 392, 1.7], [330, 450, 1.6], [170, 480, 1.8], [270, 470, 2], [340, 520, 1.6], [200, 540, 1.9], [290, 560, 1.9], [230, 620, 1.7], [340, 600, 1.500]].map((q, i) => cloud(...q, i % 3 ? (night ? '#5A3870' : '#fff') : (night ? '#6B467F' : '#E9DFFC'))).join('')}</g>` : ''}
`, here = crew ? crewMarker(crew, [x, y]) : `<g transform="translate(${f1(x)} ${f1(y)})" class="here">${P('M0 -3L-11 -20H11Z', INK)}<rect x="-24" y="-66" width="48" height="48" rx="13" fill="${INK}"/><svg x="-21" y="-63" width="42" height="42" viewBox="${CAST[me].crop[0]} ${CAST[me].crop[1]} ${CAST[me].crop[2]} ${CAST[me].crop[2]}"><rect x="-60" y="-60" width="400" height="400" fill="#AE92E6"/>${shoe(me, 'neutral', { inner: true, still: true })}</svg></g>`;
  if (layers) return { ground, eyes, near, road, lace, eyelets, mist, here };
  return `<svg viewBox="0 -76 372 792" preserveAspectRatio="xMidYMid slice" class="${cls}" role="img" aria-label="Map of the road to Rome. Towns: ${ORDER.map(t => TOWNS[t].name + (fog ? '' : gone(t) ? ', reached' : ', ahead')).join('; ')}">
${ground}${eyes}${near}${road}${lace}${eyelets}${mist}${here}</svg>`;
}

/* ---------- postcards ---------- */
// The standard: one place, one joke about shoes, every traveller in it, always. Nobody missing, nobody singled out, so a card can't hint who slipped away.
const CREW = ['stan', 'bramble', 'otto', 'rufus', 'pip', 'magda'];
const PULL = { stan: 'neutral', bramble: 'suspicious', otto: 'laughing', rufus: 'nervous', pip: 'shocked', magda: 'laughing', juno: 'laughing', duchess: 'smug' };
function cardPisa(crew = CREW, { cls = '' } = {}) {
  const c = DAY, n = crew.length, w = Math.min(122, 440 / n * 1.52), step = (438 - w) / (n - 1), lx = i => 2 + i * step;
  const y0 = 386, tip = [470, 190], ex = 372, ey = y0 - w * .36, line = `M-10 ${f1(ey + 16)}L${ex} ${f1(ey)}L${tip[0] - 22} ${tip[1] + 4}`, loop = `M${tip[0] - 22} ${tip[1] + 4}Q${tip[0] + 14} ${tip[1] + 26} ${tip[0] + 54} ${tip[1] + 22}`;
  return `<svg viewBox="0 0 600 400" class="${cls}" role="img" aria-label="Postcard from Pisa. All ${n} travellers pull a giant shoelace tied round the leaning tower"><rect width="600" height="400" fill="#CDB6F5"/><circle cx="556" cy="60" r="34" fill="#FFF3E0"/>${cloud(330, 70, 1.300, '#DCCBFA')}${cloud(250, 150, .9, '#DCCBFA')}
${P('M-10 300Q70 226 170 258Q260 212 350 250Q470 214 610 262V400H-10Z', '#B99CEC')}${P('M-10 330Q120 268 290 292T610 286V400H-10Z', c.tan)}${L('M20 324Q110 288 250 300M250 316Q170 300 60 330', c.tanS, 5)}
${cypress(34, 322, 1.2, c)}${cypress(60, 320, .9, c)}${cypress(572, 318, 1.4, c)}${cypress(598, 322, 1.1, c)}
<g transform="translate(330 322) scale(1.250)">${P('M-60 0V-32L-38 -46L-16 -32V0Z', c.w)}${P('M-38 0V-46L-16 -32V0Z', c.s)}${arches(-55, 0, 3, 12, 8, 18, c.k)}${P('M-62 -31L-38 -48L-14 -31L-17 -28L-38 -42L-59 -28Z', c.r)}</g>
${P('M-10 400V328Q150 306 330 320T610 316V400Z', c.green)}${P('M420 330L600 352V376L436 338Z', c.greenS)}${P('M-10 400V374Q200 356 400 372T610 366V400Z', c.greenL)}
<g transform="translate(446 330) rotate(12) scale(2.150)">${pisaTower(c)}</g>
<g class="lace">${L(line + loop, INK, 14)}${L(line + loop, '#fff', 8.500)}</g>
${crew.map((id, i) => `<svg x="${f1(lx(i))}" y="${f1(y0 - w * .9 + (i % 2) * 6)}" width="${f1(w)}" height="${f1(w)}" viewBox="0 0 240 240" overflow="visible"><g transform="rotate(${-13 - (i % 3) * 3} 60 212)">${shoe(id, PULL[id], { inner: true, still: true })}</g></svg>`).join('')}
<text x="28" y="104" class="pcname" fill="#fff" stroke="${INK}" stroke-width="16" paint-order="stroke" stroke-linejoin="round">Pisa</text></svg>`;
}
const cardBack = ({ to = 'Lena', day = 4, by = 'Duchess', line = 'It leans. I do not.', crew = CREW, rest = '290 km left to Rome' } = {}) => `<div class="pcb"><div class="msg"><p class="d">“${line}”</p><p>${by}</p></div><div class="adr"><div class="stampx">${LANDsmall('pisa')}</div><p><b>To ${to}</b><br>Day ${day} of 5<br>${rest}</p><div class="prn">${crew.map(id => print(id, { sole: '#2A1238', tread: '#CDB6F5' })).join('')}</div></div></div>`;
const LANDsmall = (t, night = false) => `<svg viewBox="-70 -146 140 152" aria-hidden="true">${LANDMARK[t](night ? NIGHT : DAY)}</svg>`;

// The mole's tricks: two little pictures side by side. Three shoes together, or one of them walking off.
// The shoes are plain purple shapes, so nobody in the game is meant. "who" is 'any' or 'mole', who is out of the shoe. "tall" makes room for that.
const trickScene = (() => {
  const paint = (h, c) => h.replace(/fill="(?!none)[^"]*"/g, `fill="${c}"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="${c}"`);
  const at = (x, s, h, deep = 212) => `<g transform="translate(${x} ${64 - deep * s}) scale(${s})">${h}</g>`;
  return (who, away, tall) => {
    const q = parts('rufus', 'neutral', true), body = (c, k) => paint(q.behind + q.body + q.toe + q.trim + q.front, c) + paint(q.sole, k);
    const other = x => at(x, .17, body('#D9C3F5', '#C3A3EC')), [rx, ry, k, deep, lift = 0] = CAST.rufus.rim;
    const one = x => at(x, .21, who === 'mole' ? `<g transform="translate(${rx} ${ry - lift}) scale(${k})">${moleTop(deep, 1)}</g>${body('#7A4FB5', '#2A1238')}` : body('#7A4FB5', '#2A1238') + q.face);
    return `<svg viewBox="0 ${tall ? -4 : 16} 150 ${tall ? 71 : 51}" aria-hidden="true"><path d="M6 65H144" fill="none" stroke="#B99CEC" stroke-width="2.5" stroke-linecap="round"/>${away ? `${other(0)}${other(30)}<path d="M77 57h4M86 57h4M95 57h4" fill="none" stroke="#533B6B" stroke-width="3" stroke-linecap="round"/>${one(99)}` : `${other(10)}${one(50)}${other(99)}`}</svg>`;
  };
})();
