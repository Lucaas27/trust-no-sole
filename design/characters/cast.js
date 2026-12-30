// Trust No Sole: the cast. Every picture is drawn here as vector shapes, by Claude. No image generator.
// Each shoe is a set of separate parts in a 240 by 240 box, standing on y = 212, toe to the right.
// shoe(id, mood) returns SVG. Moods only change numbers, so the app can animate between them.
const INK = '#2A1238', W = '#FFFFFF', ORANGE = '#FF7A1A', LILAC = '#CDB6F5', PINK = '#FF9DB5';
const f1 = n => Math.round(n * 10) / 10;

// The six reactions, plus the resting face. lid = how far each lid is closed (rear eye, front eye). tilt = slope of the lids.
const REST = { lid: [.24, .24], tilt: [0, 0], look: [.55, .1], pup: .5, eye: 1, brow: null, mouth: 'smile', open: 0, rot: 0, up: 0, sx: 1, sy: 1, fx: '' };
const MOOD = {
  neutral: {},
  shocked: { lid: [0, 0], eye: 1.3, pup: .24, look: [.1, 0], brow: [[-15, -8], [-15, 8]], open: 34, up: 20, sx: .95, sy: 1.07, fx: 'pop' },
  suspicious: { lid: [.64, .34], tilt: [4, 14], look: [.95, .12], pup: .46, brow: [[7, 6], [-3, 17]], mouth: 'flat', rot: -4, sx: 1.02, sy: .97 },
  laughing: { shut: 'up', brow: [[-9, -10], [-9, 10]], open: 30, rot: -15, up: 2, fx: 'tears' },
  nervous: { lid: [.06, .06], eye: 1.1, pup: .3, look: [-.8, .35], brow: [[-9, -22], [-9, 22]], mouth: 'wobble', sx: 1.05, sy: .93, fx: 'sweat' },
  smug: { lid: [.55, .55], tilt: [-7, 7], look: [.5, .1], pup: .5, brow: [[-5, -8], [-15, 12]], mouth: 'grin', rot: -12 },
  innocent: { lid: [0, 0], eye: 1.16, pup: .7, look: [.12, -.42], brow: [[-13, -14], [-13, 14]], mouth: 'oh', rot: 3, fx: 'spark' },
};

// One eye. Lids are true circle segments, so nothing needs clipping.
function eye(x, y, r, p, i, c) {
  const k = r * p.eye, [lx, ly] = p.look;
  let s = `<circle cx="${x}" cy="${y}" r="${f1(k + 4)}" fill="${c.lid}"/>`;
  if (p.shut) {
    const d = p.shut === 'up' ? -1 : 1, a = k * .72;
    return s + `<path d="M${f1(x - a)} ${f1(y - d * k * .22)}Q${x} ${f1(y + d * k * 1.02)} ${f1(x + a)} ${f1(y - d * k * .22)}" fill="none" stroke="${c.shut || W}" stroke-width="${f1(r * .32)}" stroke-linecap="round"/>`;
  }
  const pr = k * p.pup, room = k - pr - 1;
  s += `<circle cx="${x}" cy="${y}" r="${f1(k)}" fill="#fff"/><circle cx="${f1(x + lx * room)}" cy="${f1(y + ly * room)}" r="${f1(pr)}" fill="${INK}"/>`;
  if (p.fx === 'spark') s += `<circle cx="${f1(x + lx * room - pr * .3)}" cy="${f1(y + ly * room - pr * .38)}" r="${f1(pr * .36)}" fill="#fff"/><circle cx="${f1(x + lx * room + pr * .36)}" cy="${f1(y + ly * room + pr * .4)}" r="${f1(pr * .17)}" fill="#fff"/>`;
  const l = p.lid[i];
  if (l > .02) {
    const R = k + 1.2, d = k * (1 - 2 * l), h = Math.acos(Math.max(-1, Math.min(1, d / R))), t = (p.tilt[i] - 90) * Math.PI / 180;
    const pt = a => `${f1(x + R * Math.cos(a))} ${f1(y + R * Math.sin(a))}`;
    s += `<path d="M${pt(t - h)}A${f1(R)} ${f1(R)} 0 ${h > Math.PI / 2 ? 1 : 0} 1 ${pt(t + h)}Z" fill="${c.lid}"/><path d="M${pt(t - h)}L${pt(t + h)}" stroke="${INK}" stroke-width="${f1(r * .2)}" stroke-linecap="round"/>`;
  }
  return s;
}
const brow = (x, y, r, b, c) => `<path d="M${-f1(r * .72)} 0H${f1(r * .72)}" transform="translate(${x} ${f1(y - r - 5 + b[0] * r / 21)}) rotate(${b[1]})" stroke="${c.brow}" stroke-width="${f1(r * (c.bw || .36))}" stroke-linecap="round"/>`;

function mouth(kind, [x, y, w, a = 0], c) {
  const q = w / 2, S = (d, e = '') => `<path d="${d}" fill="none" stroke="${c.mouth}" stroke-width="${c.mw || 6}" stroke-linecap="round" stroke-linejoin="round"${e}/>`;
  const g = { smile: S(`M${-q} -2Q0 ${q * .5} ${q} -5`), flat: S(`M${-q * .75} 0H${q * .75}`), wobble: S(`M${-q} 2q${q / 4} -9 ${q / 2} 0t${q / 2} 0t${q / 2} 0t${q / 2} 0`),
    grin: `<path d="M${-q * 1.05} -5Q0 ${q * 1.15} ${q * 1.15} -15Q${q * .2} ${q * .12} ${-q * 1.05} -5Z" fill="${c.teeth || W}" stroke="${c.mouth}" stroke-width="4" stroke-linejoin="round"/>`,
    open: `<path d="M${-q * .8} ${-q * .42}H${q * .8}Q${q * .8} ${q * .8} 0 ${q * .8}T${-q * .8} ${-q * .42}Z" fill="${INK}"/><path d="M${-q * .45} ${q * .58}Q0 ${q * .1} ${q * .45} ${q * .58}Q0 ${q * .95} ${-q * .45} ${q * .58}Z" fill="${PINK}"/>`,
    teeth: `<rect x="${-q * .9}" y="-9" width="${q * 1.8}" height="18" rx="7" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M${-q * .45} -8V8M0 -8V8M${q * .45} -8V8" stroke="${INK}" stroke-width="3"/>`,
    oh: `<ellipse rx="${f1(q * .34)}" ry="${f1(q * .42)}" fill="${c.mouth}"/>` }[kind] || '';
  return `<g transform="translate(${x} ${y}) rotate(${a})">${g}</g>`;
}
const drop = (x, y, s, r = 0) => `<path d="M0 -11C5 -3 8 0 8 5A8 8 0 0 1 -8 5C-8 0 -5 -3 0 -11Z" transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="#8FD3FF" stroke="${INK}" stroke-width="2.5"/>`;

function pose(id, mood) { const c = CAST[id], m = typeof mood === 'string' ? { ...MOOD[mood], ...(c.moods?.[mood] || {}) } : mood; return { ...REST, ...(c.rest || {}), ...m }; }

// The parts, back to front: what is behind, the upper, the open mouth, the sole, the toe, the face, the trimmings.
function parts(id, mood = 'neutral', still = false) {
  const c = CAST[id], p0 = pose(id, mood), p = still ? { ...p0, up: 0, rot: 0, sx: 1, sy: 1, eye: 1 + (p0.eye - 1) * .5 + .1, open: Math.min(p0.open, 26) } : p0, [hx, hy] = c.hinge, tx = c.tip, o = p.open * (c.jaw ?? 1), a = o * Math.PI / 180, L = tx - hx;
  const jaw = o > 1 ? `<path d="M${hx} ${hy}L${tx - 4} ${hy}Q${f1(hx + L * 1.06 * Math.cos(a / 2))} ${f1(hy - L * 1.06 * Math.sin(a / 2))} ${f1(hx + L * Math.cos(a))} ${f1(hy - L * Math.sin(a))}Z" fill="${INK}"/><path d="M${f1(hx + L * .34)} ${hy + 1}Q${f1(hx + L * .6)} ${f1(hy - L * .26)} ${f1(tx - 6)} ${hy + 1}Z" fill="${PINK}"/>` : '';
  const face = c.eyes.map(([x, y, r], i) => eye(x, y, r, p, i, c.col)).join('') + (p.brow ? c.eyes.map(([x, y, r], i) => brow(x, y, r * p.eye, p.brow[i], c.col)).join('') : '');
  const [[ax, ay, ar], [bx, by, br]] = c.eyes;
  const fx = { sweat: drop(ax - ar * 1.7, ay - ar * 1.2, 1, 24) + drop(bx + br * 1.75, by - br * 1.35, 1.15, -18), tears: drop(ax - ar * 1.45, ay + 4, .85, 60) + drop(bx + br * 1.5, by - 2, .85, -60),
    pop: [[-1, -28], [-1, 8], [1, -28], [1, 8]].map(([d, t]) => { const x = d < 0 ? ax - ar * 1.62 : bx + br * 1.62, y = by + t * .5; return `<path d="M${f1(x)} ${f1(y)}l${d * 15} ${f1(t * .32)}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`; }).join('') }[p.fx] || '';
  return { p, behind: c.behind?.(p) || '', body: c.body, jaw, sole: c.sole, toe: `<g class="toe" transform="rotate(${-o} ${hx} ${hy})">${c.toe}${o > 1 ? '' : mouth(p.mouth, c.mouth, c.col)}</g>`, trim: c.trim?.(p) || '', face: `<g class="face">${face}</g>`, front: c.front?.(p) || '', fx };
}
function shoe(id, mood = 'neutral', { box = '0 0 240 240', cls = '', label = '', inner = false, still = false } = {}) {
  const q = parts(id, mood, still), p = q.p, c = CAST[id], px = c.heel ?? 48;
  const g = `<g class="move ${id}"><g class="rig" transform="translate(0 ${-p.up}) rotate(${p.rot} ${px} 212) translate(120 212) scale(${p.sx} ${p.sy}) translate(-120 -212)">${q.behind}${q.body}${q.jaw}${q.toe}<g class="sole">${q.sole}</g>${q.trim}${q.front}${q.face}${q.fx}</g></g>`;
  return inner ? g : `<svg viewBox="${box}" class="${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${g}</svg>`;
}

// Rule from the blind tests: no eyebrows at rest. Any resting eyebrow made that shoe look guilty.
const CAST = {
  bramble: {
    name: 'Bramble', kind: 'Work boot', col: { body: '#6B3FA0', lid: '#53297F', brow: W, mouth: W, bw: .42 },
    rest: { lid: [.14, .14], pup: .54, look: [.5, 0] },
    moods: { suspicious: { lid: [.72, .4], tilt: [6, 22], rot: -7, brow: [[8, 8], [0, 24]] }, innocent: { lid: [.12, .12], brow: [[-4, 8], [-4, -8]], mouth: 'flat', rot: 0 } },
    hinge: [130, 187], tip: 208, heel: 42, eyes: [[80, 116, 21], [123, 116, 21]], mouth: [172, 160, 48, 4], rim: [84, 38, 1, 24], crop: [-5, -20, 250],
    behind: p => `<path d="M88 50Q84 ${p.fx === 'pop' ? 0 : 16} 108 ${p.fx === 'pop' ? -8 : 12}Q130 ${p.fx === 'pop' ? 0 : 16} 126 50Z" fill="#53297F"/>`,
    body: `<path d="M38 188V54H128V118Q132 132 150 136V188Z" fill="#6B3FA0"/><path d="M38 188V146Q74 150 78 188Z" fill="#53297F"/>`,
    sole: `<path d="M36 184H204Q214 184 214 194V204Q214 212 206 212H192L188 205H172L168 212H150L146 205H130L126 212H100L96 200H84V212H36Q28 212 28 204V192Q28 184 36 184Z" fill="#E3A867"/><path d="M36 184H204Q214 184 214 193H28Q28 184 36 184Z" fill="#F2C48D"/>`,
    toe: `<path d="M126 188V134Q148 120 174 126Q209 135 209 188Z" fill="#6B3FA0"/>`,
    trim: p => p.fx === 'pop' ? `<path d="M118 142Q100 128 92 150M136 136Q160 118 154 96" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` : `<path d="M112 148L144 138M120 164L152 152" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
    front: () => `<rect x="26" y="34" width="114" height="34" rx="17" fill="${LILAC}"/><path d="M50 46v10M72 46v10M94 46v10M116 46v10" stroke="#A98BDD" stroke-width="5" stroke-linecap="round"/>`,
  },
  pip: {
    name: 'Pip', kind: 'Wellington', col: { body: '#FFC72E', lid: '#E39B00', brow: INK, mouth: INK, bw: .32 },
    rest: { lid: [.12, .12], pup: .46, look: [.5, 0] },
    moods: { nervous: { lid: [0, 0], eye: 1.28, pup: .2, look: [-.5, .3], mouth: 'teeth', up: 5, rot: 3 }, smug: { lid: [.4, .55], look: [-.5, .1], pup: .4 }, suspicious: { lid: [.5, .2], rot: 4 } },
    hinge: [128, 187], tip: 198, heel: 58, eyes: [[78, 98, 20], [118, 98, 20]], mouth: [164, 162, 42, 4], rim: [92, 30, .84, 24], crop: [-4, -24, 262],
    behind: () => `<path d="M80 34V18Q80 6 91 6T102 18V34" fill="none" stroke="#E39B00" stroke-width="8"/>`,
    body: `<path d="M58 188C60 140 52 90 54 34H130C126 80 126 108 134 126Q138 132 148 134V188Z" fill="#FFC72E"/><path d="M59 160H126V172H59Z" fill="#fff"/>`,
    sole: `<path d="M56 184H200Q206 184 206 192V204Q206 212 198 212H110V204H92V212H58Q50 212 50 204V190Q50 184 56 184Z" fill="#4B2A63"/>`,
    toe: `<path d="M124 188V138Q142 124 166 130Q200 142 200 188Z" fill="#FFC72E"/>`,
    front: () => `<rect x="48" y="26" width="88" height="20" rx="8" fill="#E39B00"/>`,
  },
  otto: {
    name: 'Otto', kind: 'Sandal', col: { body: '#2F7BEA', lid: '#1C52B0', brow: INK, mouth: W, bw: .32 },
    rest: { lid: [.12, .12], pup: .56, look: [.4, 0] },
    moods: { smug: { lid: [.5, .5], tilt: [-5, 5], mouth: 'grin', brow: [[-6, -8], [-14, 10]], rot: -9 }, suspicious: { lid: [.5, .1], tilt: [0, 0], brow: [[4, 0], [-12, -8]], rot: 7, mouth: 'flat' } },
    hinge: [132, 179], tip: 192, heel: 44, eyes: [[108, 104, 22], [152, 104, 22]], mouth: [160, 152, 44, 4], rim: [74, 130, .82, 60, 28], crop: [2, 25, 238],
    body: `<path d="M48 178C40 130 56 110 98 118" fill="none" stroke="#1C52B0" stroke-width="20" stroke-linecap="round"/><circle cx="52" cy="142" r="8" fill="#fff"/><path d="M78 180C80 128 104 104 134 104H142V180Z" fill="#2F7BEA"/><path d="M79 170Q82 134 98 118" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="1 10" stroke-linecap="round"/>`,
    sole: `<path d="M34 176H206Q216 176 216 186V194H26V186Q26 176 34 176Z" fill="#F2C48D"/><path d="M26 192H216V202Q216 212 206 212H36Q26 212 26 202Z" fill="#1C52B0"/>`,
    toe: `<path d="M126 180V104H140Q186 110 194 180Z" fill="#2F7BEA"/>`,
  },
  magda: {
    name: 'Magda', kind: 'Ankle boot', col: { body: '#F2689F', lid: '#C6437B', brow: INK, mouth: INK, bw: .32 },
    rest: { lid: [.12, .12], pup: .54, look: [.6, 0], eye: 1.04 },
    moods: { shocked: { eye: 1.36, pup: .34, rot: 5, brow: [[-18, -10], [-18, 10]] }, suspicious: { rot: 7, lid: [.6, .3], look: [.95, 0] } },
    hinge: [130, 185], tip: 214, heel: 58, eyes: [[84, 112, 21], [126, 112, 21]], mouth: [174, 164, 46, 8], rim: [90, 48, 1, 24], crop: [14, 8, 226],
    behind: () => `<ellipse cx="90" cy="42" rx="50" ry="11" fill="#8E2A57"/>`,
    body: `<path d="M56 188V100C56 74 44 60 40 42Q90 60 140 42C134 64 130 82 130 108Q134 128 152 136V188Z" fill="#F2689F"/>`,
    sole: `<path d="M56 184H208Q216 184 216 192V203H136Q118 203 108 193H98V212H54Q52 212 52 208Z" fill="#4B2A63"/>`,
    toe: `<path d="M126 186V136Q146 122 174 136Q214 156 214 186Z" fill="#F2689F"/>`,
    front: () => [44, 60, 77, 94, 111, 126, 138].map((x, i) => `<circle cx="${x}" cy="${[51, 57, 60, 61, 60, 56, 50][i]}" r="7.500" fill="#fff"/>`).join(''),
  },
  rufus: {
    name: 'Rufus', kind: 'Sneaker', col: { body: '#17A06A', lid: '#0C7349', brow: W, mouth: INK, bw: .36, shut: W },
    rest: { lid: [.16, .16], look: [.45, 0] },
    moods: { innocent: { look: [-.85, -.55], pup: .42, eye: 1.08, fx: '', mouth: 'oh', rot: -4 }, smug: { lid: [.42, .42], rot: -7 } },
    hinge: [130, 183], tip: 208, heel: 44, eyes: [[78, 112, 21], [120, 112, 21]], mouth: [178, 162, 42, 4], rim: [84, 76, .92, 24], crop: [4, 4, 235],
    behind: p => `<path d="M78 86Q72 ${p.fx === 'pop' ? 24 : 42} 104 ${p.fx === 'pop' ? 16 : 36}Q132 ${p.fx === 'pop' ? 22 : 40} 120 88Z" fill="#fff"/>`,
    body: `<path d="M40 186V92Q40 72 60 72H108Q126 72 128 96V116Q132 132 150 138V186Z" fill="#17A06A"/><path d="M40 118V92Q40 72 60 72H62V100Q62 118 46 118Z" fill="#fff"/>`,
    sole: `<path d="M38 180H206Q216 180 216 190V202Q216 212 206 212H38Q28 212 28 202V190Q28 180 38 180Z" fill="#fff"/><path d="M28 198H216V202Q216 212 206 212H38Q28 212 28 202Z" fill="#0C7349"/>`,
    toe: `<path d="M126 184V136Q148 122 174 130Q210 140 210 184Z" fill="#17A06A"/><path d="M150 184Q146 134 178 131Q210 142 210 184Z" fill="#fff"/>`,
    trim: () => `<path d="M112 147L140 137M116 163L143 153" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  },
  juno: {
    name: 'Juno', kind: 'Roller skate', col: { body: '#63D9C0', lid: '#2FA48D', brow: INK, mouth: INK, bw: .32 },
    rest: { lid: [.14, .14], look: [.55, 0] },
    moods: { shocked: { up: 30, rot: -6 }, laughing: { rot: -24, open: 34 }, smug: { rot: -20 } },
    hinge: [130, 169], tip: 206, heel: 50, eyes: [[82, 98, 21], [124, 98, 21]], mouth: [172, 146, 44, 4], rim: [91, 38, .98, 24], crop: [18, 12, 222],
    body: `<path d="M50 172V48H132V104Q136 118 152 122V172Z" fill="#63D9C0"/>`,
    sole: `<path d="M44 166H208V178H44Z" fill="#4B2A63"/><path d="M66 176H90L84 192H72ZM160 176H184L178 192H166Z" fill="#4B2A63"/><path d="M200 176H216L212 192H202Z" fill="#CDB6F5"/>${[78, 172].map(x => `<g class="wheel" style="transform-origin:${x}px 194px"><circle cx="${x}" cy="194" r="18" fill="#FFC72E"/><circle cx="${x}" cy="194" r="7" fill="#4B2A63"/><circle cx="${x + 11}" cy="194" r="3" fill="#4B2A63"/></g>`).join('')}`,
    toe: `<path d="M126 170V120Q148 106 174 113Q208 124 208 170Z" fill="#63D9C0"/>`,
    front: () => `<rect x="42" y="34" width="98" height="26" rx="10" fill="#fff"/><path d="M42 47H140" stroke="#2FA48D" stroke-width="6"/><g fill="#fff"><circle cx="148" cy="124" r="10"/><circle cx="160" cy="118" r="9"/><circle cx="159" cy="131" r="9"/></g>`,
  },
  stan: {
    name: 'Stan', kind: 'Clog', col: { body: '#DDA35E', lid: '#B4773A', brow: W, mouth: '#5B3413', bw: .62, shut: '#5B3413' }, jaw: 0,
    rest: { lid: [.12, .12], pup: .52, look: [.5, 0] },
    moods: { shocked: { eye: 1.16, pup: .34, brow: [[-20, 0], [-20, 6]], mouth: 'oh', up: 0, sx: 1, sy: 1 }, laughing: { mouth: 'open', rot: -5, brow: [[-8, 3], [-8, 9]], fx: '' }, nervous: { eye: 1.05, brow: [[-4, -14], [-4, 18]], sx: 1, sy: 1 }, smug: { rot: -5, brow: [[0, 0], [-11, 12]] } },
    hinge: [130, 189], tip: 198, heel: 44, eyes: [[106, 108, 20], [146, 108, 20]], mouth: [172, 160, 40, 6], rim: [70, 126, .74, 50, 26], crop: [13, 32, 230],
    behind: () => `<path d="M42 128Q66 104 100 116V136H42Z" fill="#7C4A1E"/>`,
    body: `<path d="M36 192V134Q36 122 48 124Q74 132 94 122Q100 88 128 86L142 88V192Z" fill="#DDA35E"/><path d="M50 160Q78 168 100 159" fill="none" stroke="#B4773A" stroke-width="5" stroke-linecap="round"/>`,
    sole: `<path d="M38 188H190L184 212H156L150 203H86L80 212H42Z" fill="#B4773A"/>`,
    toe: `<path d="M126 192V87Q166 88 188 118Q200 132 218 108Q228 150 198 192Z" fill="#DDA35E"/>`,
  },
  // First drawn as a high heel. Six of nine blind reviewers called it the traitor, so the shoe changed, not just the face.
  duchess: {
    name: 'Duchess', kind: 'Fluffy mule', col: { body: '#F7DDB8', lid: '#CFA876', brow: INK, mouth: INK, bw: .28, shut: INK },
    rest: { lid: [.13, .13], pup: .54, look: [.5, 0] },
    moods: { shocked: { lid: [0, 0], eye: 1.2, pup: .26, look: [.1, 0], brow: [[-6, 0], [-20, 8]], mouth: 'oh', open: 0, up: 0, sx: 1, sy: 1 }, laughing: { open: 16, rot: -6, fx: '' }, smug: { rot: -6, lid: [.6, .6], brow: [[-8, -8], [-16, 12]] }, nervous: { eye: 1.04, rot: -3 } },
    hinge: [138, 197], tip: 214, heel: 50, eyes: [[106, 112, 20], [147, 112, 20]], mouth: [178, 168, 40, 5], rim: [60, 158, .76, 134, 92], crop: [2, 14, 240],
    behind: () => `<path d="M26 158Q26 146 40 147Q92 152 128 186V200H112Q80 168 26 166Z" fill="#FFF3E0"/>`,
    body: `<path d="M98 200Q94 150 122 126H146V200Z" fill="#F7DDB8"/>`,
    toe: `<path d="M134 200V122Q172 122 198 152Q216 174 216 200Z" fill="#F7DDB8"/>`,
    sole: `<path d="M26 162Q84 164 114 194H208Q218 194 218 203T208 212H108Q84 206 68 188L64 212H42L36 180Q26 174 26 162Z" fill="#6B3FA0"/>`,
    trim: () => `<g fill="#fff"><circle cx="126" cy="112" r="42"/>${Array.from({ length: 11 }, (_, i) => `<circle cx="${f1(126 + 45 * Math.cos(i * .5712))}" cy="${f1(110 + 37 * Math.sin(i * .5712))}" r="16"/>`).join('')}</g>`,
  },
};
// The portrait: the whole shoe in a square with a margin, for names, votes and reactions.
// crop is [x, y, size], measured from the drawn outline. At least 4% stays clear on every side in every expression, 7% at rest.
// Put it on #AE92E6, not on lilac, or Bramble's cuff disappears.
const face = (id, mood = 'neutral', o = {}) => { const [x, y, w] = CAST[id].crop; return shoe(id, mood, { box: `${x} ${y} ${w} ${w}`, still: true, ...o }); };
const MOODS6 = ['shocked', 'suspicious', 'laughing', 'nervous', 'smug', 'innocent'];

const NAMES = Object.keys(CAST);
