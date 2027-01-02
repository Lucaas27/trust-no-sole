// Turns the approved drawings in design/ into lists of shapes the app can draw. Nothing is redrawn here.
// Run: node packages/art/make.mjs. With --check it changes nothing and fails if data/ is out of date.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const design = new URL('../../design/', import.meta.url);
const data = new URL('data/', import.meta.url);
const source = ['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js']
  .map((file) => readFileSync(new URL(file, design), 'utf8'))
  .join('\n');
const D = vm.runInNewContext(
  `${source}\n;({ CAST, CAUGHT, PLATE, DAY, NIGHT, P, shoe, face, parts, paw, moleTop, roleSole, PRINT, romeMap, ROAD, logo, iconMole, place, bridge, bridgeScene, bridgeDeep, fogBank, trickScene, INK, TOWNS })`,
  {},
);

/* ---------- SVG text to shapes ---------- */

const ONE = [1, 0, 0, 1, 0, 0];
const times = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const round = (n) => Math.round(n * 1e4) / 1e4;
const numbers = (text) => (text.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);

function transform(text = '') {
  return [...text.matchAll(/(\w+)\(([^)]*)\)/g)].reduce((matrix, [, name, inside]) => {
    const n = numbers(inside);
    if (name === 'translate') return times(matrix, [1, 0, 0, 1, n[0], n[1] ?? 0]);
    if (name === 'scale') return times(matrix, [n[0], 0, 0, n[1] ?? n[0], 0, 0]);
    if (name !== 'rotate') throw new Error(`Unknown transform ${name}`);
    const r = (n[0] * Math.PI) / 180;
    const turn = [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
    const [x, y] = [n[1] ?? 0, n[2] ?? 0];
    return times(times(times(matrix, [1, 0, 0, 1, x, y]), turn), [1, 0, 0, 1, -x, -y]);
  }, ONE);
}

const oval = (x, y, rx, ry) => `M${round(x - rx)} ${y}A${rx} ${ry} 0 1 0 ${round(x + rx)} ${y}A${rx} ${ry} 0 1 0 ${round(x - rx)} ${y}Z`;
function rectangle({ x = 0, y = 0, width, height, rx = 0 }) {
  const [X, Y, w, h] = [x, y, width, height].map(Number);
  const r = Math.min(Number(rx), w / 2, h / 2);
  if (!r) return `M${X} ${Y}H${X + w}V${Y + h}H${X}Z`;
  return `M${X + r} ${Y}H${X + w - r}A${r} ${r} 0 0 1 ${X + w} ${Y + r}V${Y + h - r}A${r} ${r} 0 0 1 ${X + w - r} ${Y + h}H${X + r}A${r} ${r} 0 0 1 ${X} ${Y + h - r}V${Y + r}A${r} ${r} 0 0 1 ${X + r} ${Y}Z`;
}

const outline = {
  path: (a) => a.d,
  circle: (a) => oval(Number(a.cx ?? 0), Number(a.cy ?? 0), Number(a.r), Number(a.r)),
  ellipse: (a) => oval(Number(a.cx ?? 0), Number(a.cy ?? 0), Number(a.rx), Number(a.ry)),
  rect: rectangle,
};
const handled = new Set('d cx cy r rx ry x y width height transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray fill-rule opacity class style viewBox aria-hidden aria-label role preserveAspectRatio'.split(' '));

/** Reads SVG text. Anything this can't draw exactly stops the script, so no detail is lost quietly. */
function shapes(svg) {
  const list = [];
  const above = [{ matrix: ONE, fill: '#000' }];
  const tags = [...svg.matchAll(/<(\/?)(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)];
  if (tags.length !== svg.split('<').length - 1) throw new Error('Some of this drawing could not be read');
  for (const [, closing, tag, inside, alone] of tags) {
    if (closing) {
      above.pop();
      continue;
    }
    const a = Object.fromEntries([...inside.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
    for (const key of Object.keys(a)) if (!handled.has(key)) throw new Error(`Can't draw ${key} on <${tag}>`);
    const from = above.at(-1);
    const now = {
      matrix: times(from.matrix, transform(a.transform)),
      fill: a.fill ?? from.fill,
      stroke: a.stroke ?? from.stroke,
      width: a['stroke-width'] ?? from.width,
      cap: a['stroke-linecap'] ?? from.cap,
      join: a['stroke-linejoin'] ?? from.join,
      dash: a['stroke-dasharray'] ?? from.dash,
      evenOdd: a['fill-rule'] === 'evenodd' || from.evenOdd,
      opacity: Number(a.opacity ?? 1) * (from.opacity ?? 1),
    };
    if (outline[tag]) {
      const shape = { d: outline[tag](a) };
      if (now.fill !== 'none') Object.assign(shape, { fill: now.fill }, now.evenOdd && { evenOdd: true });
      if (now.stroke && now.stroke !== 'none') {
        Object.assign(shape, { stroke: now.stroke, width: Number(now.width ?? 1) });
        if (now.cap === 'round') shape.cap = 'round';
        if (now.join === 'round') shape.join = 'round';
        if (now.dash) shape.dash = numbers(now.dash);
      }
      if (now.opacity < 1) shape.opacity = now.opacity;
      if (now.matrix.some((n, i) => n !== ONE[i])) shape.matrix = now.matrix.map(round);
      if (now.opacity > 0 && (shape.fill || shape.stroke)) list.push(shape);
    } else if (tag !== 'g' && tag !== 'svg') {
      throw new Error(`Can't draw <${tag}>`);
    }
    if (!alone) above.push(now);
  }
  return list;
}
const viewBox = (svg) => numbers(svg.match(/viewBox="([^"]*)"/)[1]);
const drawing = (svg, box = viewBox(svg)) => ({ box: [...box].map(round), shapes: shapes(svg) });

/* ---------- what the app needs so far ---------- */

const EIGHT = Object.keys(D.CAST);
const FACES = ['neutral', 'shocked', 'suspicious', 'laughing', 'nervous', 'smug', 'innocent'];
const each = (names, make) => Object.fromEntries(names.map((name) => [name, make(name)]));

// Standing on the road, with room to move, and the framed portrait.
const travellers = each(EIGHT, (id) => ({
  name: D.CAST[id].name,
  stand: each(id === 'rufus' ? FACES : FACES.filter((mood) => mood !== 'smug'), (mood) => drawing(D.shoe(id, mood))),
  portrait: each(id === 'rufus' ? FACES : ['neutral', 'shocked'], (mood) => drawing(D.face(id, mood))),
}));

const pictures = {
  logoDay: drawing(D.logo({ ink: D.INK, sole: '#E3A867' })),
  logoNight: drawing(D.logo({ ink: '#fff', sole: '#E3A867' })),
  roleInnocent: drawing(D.roleSole(false)),
  roleMole: drawing(D.roleSole(true)),
  // The small sole on every green cover: miniSole in design/screens/screens.js.
  coverSole: drawing(readFileSync(new URL('screens/screens.js', design), 'utf8').match(/const miniSole = `([^`]*)`/)[1].replace('${PLATE}', D.PLATE)),
  parisDay: drawing(D.place('paris')),
  parisNight: drawing(D.place('paris', { night: true })),
  bridgeDay: drawing(D.bridgeScene({ night: false })),
  bridgeNight: drawing(D.bridgeScene({ night: true })),
  bridgeBlownDay: drawing(D.bridgeScene({ night: false, blown: true })),
  bridgeBlownNight: drawing(D.bridgeScene({ night: true, blown: true })),
  romeDay: drawing(D.place('rome')),
  calaisDay: drawing(D.place('calais')),
  // The mole's tricks: what happened, then what a spy sees. The second pair is taller, because the mole is out of the shoe.
  trailHappened: drawing(D.trickScene('any', false, false)),
  trailSeen: drawing(D.trickScene('any', true, false)),
  coverHappened: drawing(D.trickScene('mole', true, true)),
  coverSeen: drawing(D.trickScene('any', false, true)),
};

// The map with everyone in Rome. Its words and the marker stay separate: the app writes them itself, with your own shoe.
function map(km, o) {
  const svg = D.romeMap(km, o);
  const at = svg.indexOf('<g transform="translate(', svg.lastIndexOf('</text>'));
  const words = [...svg.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" class="tn" fill="([^"]+)">([^<]+)<\/text>/g)];
  return {
    drawing: drawing(`${svg.slice(0, at).replace(/<text[^>]*>[^<]*<\/text>/g, '')}</svg>`),
    here: numbers(svg.slice(at).match(/translate\(([^)]*)\)/)[1]),
    towns: words.map(([, x, y, anchor, fill, name]) => ({ name, x: Number(x), y: Number(y), anchor, fill })),
  };
}
// The same map by day and by night, in the parts that change while the group moves. The app draws the white lace itself, as far as they've come: see src/road.ts.
const mapParts = (km, o) => D.romeMap(km, { ...o, layers: true });
const onMap = (svg) => drawing(svg.replace(/<text[^>]*>[^<]*<\/text>/g, ''), viewBox(D.romeMap(0)));
const inParts = (night) => {
  const [ahead, reached] = [mapParts(D.TOWNS.calais.km, { night }), mapParts(0, { night })];
  const ground = onMap(ahead.ground);
  const bare = onMap(mapParts(D.TOWNS.calais.km, { night, coast: false }).ground);
  return {
    ground,
    // Which shape of the ground is the white coast at the top left. The map that opens from the bar leaves it out, beside its cross.
    coast: ground.shapes.findIndex(({ d }, i) => d !== bare.shapes[i]?.d),
    asleep: onMap(ahead.eyes),
    awake: onMap(reached.eyes),
    road: onMap(ahead.near + ahead.road),
    lace: onMap(reached.lace).shapes[0],
    // Two shapes for each town, in the order of the road.
    ahead: onMap(ahead.eyelets),
    reached: onMap(reached.eyelets),
    fog: onMap(mapParts(1, { night, fog: true }).mist),
    towns: map(1, { night }).towns,
  };
};
// Each town's place on the road, what's left there, and the bend on the way to the next one.
const road = Object.entries(D.TOWNS).map(([id, { km, m }], i) => ({ km, at: [...m], bend: [...(D.ROAD[i][1] ?? m)] }));
const maps = { romeNight: map(0, { night: true, awake: true }), day: inParts(false), night: inParts(true), road };

// The sneaker's print, for the energy left. The treads are cut off at the edge of a smaller sole, and both colours change.
const prints = {
  rufus: {
    box: [0, 0, 220, 440],
    plate: D.PLATE,
    inside: transform('translate(9 18) scale(.918)').map(round),
    treads: shapes(`<svg>${D.PRINT.rufus.replace(/<path (d="[^"]*")\/>/g, '<path $1 fill="var(--k)"/>')}</svg>`).map(({ d, fill }) => ({ d, on: fill === 'var(--k)' })),
  },
};

// The unmasking, in the parts that move by themselves. The same split as design/screens/moments.js.
const mirror = (svg) => `<g transform="translate(400 0) scale(-1 1)">${svg}</g>`;
const pisa = D.place('pisa', { night: true, layers: true });
const rome = D.place('rome', { night: true, layers: true });
const strip = (svg, [y, h]) => ({ plain: drawing(svg, [0, y, 400, h]), mirrored: drawing(mirror(svg), [0, y, 400, h]) });
function hidden(id) {
  const c = D.CAST[id];
  const q = D.parts(id, D.CAUGHT);
  const [x, y, s, deep, lift = 0] = c.rim;
  const box = [-24, -130, 288, 356];
  return {
    name: c.name,
    rim: [x, y],
    behind: drawing(q.behind, box),
    rise: drawing(`<g transform="translate(${x} ${y - lift}) scale(${s})">${D.moleTop(deep, 1)}</g>`, box),
    shoe: drawing(q.body + q.toe + q.sole + q.trim + q.front, box),
    paws: drawing(`<g transform="translate(${x} ${y})">${D.paw(-40 * s, 0, s * 0.92)}${D.paw(46 * s, 0, s * 0.92, -1)}</g>`, box),
    face: drawing(q.face, box),
  };
}
const wedge = (i) => {
  const at = (deg) => `${round(850 + 850 * Math.sin((deg * Math.PI) / 180))} ${round(850 - 850 * Math.cos((deg * Math.PI) / 180))}`;
  return { d: `M850 850L${at(i * 10)}A850 850 0 0 1 ${at(i * 10 + 10)}Z`, fill: i % 2 ? '#F46A08' : '#FF7A1A' };
};
const unmasking = {
  sky: drawing(pisa.sky + pisa.sun, [0, 0, 400, 420]),
  far: strip(rome.back, [180, 240]),
  middle: strip(rome.land, [240, 180]),
  pisa: drawing(pisa.mark, [220, 120, 180, 210]),
  rome: drawing(rome.mark, [200, 180, 200, 150]),
  near: strip(rome.near, [250, 170]),
  road: drawing(rome.road, [0, 360, 400, 60]),
  fog: drawing(D.fogBank(true), [-60, 120, 540, 260]),
  rays: { box: [0, 0, 1700, 1700], shapes: Array.from({ length: 36 }, (_, i) => wedge(i)) },
  who: each(EIGHT, hidden),
};

// The Headline clip: the towns on the way by day and by night, and the lace bridge in the parts that fly apart.
const towns = Object.entries(D.TOWNS).map(([id, { km }]) => {
  const side = (night) => {
    const q = D.place(id, { night, layers: true });
    const land = (mark, fog) => drawing(q.back + q.land + mark + q.near + fog + q.road, [0, 0, 400, 420]);
    return { sky: drawing(q.sky, [0, 0, 400, 420]), sun: drawing(q.sun, [0, 0, 400, 420]), land: land(q.mark, ''), foggy: land('', D.fogBank(night)) };
  };
  return { id, km, day: side(false), night: side(true) };
});
const scene = D.bridgeScene({ night: true });
const parts = D.bridge(true);
const view = viewBox(scene);
const inView = (svg) => drawing(svg, view);
const tagged = (svg, tag, name) => svg.match(new RegExp(`<${tag} class="${name}"[^>]*/>`, 'g'));
const bridge = {
  // Everything behind the bridge: the whole scene without the bridge itself.
  behind: inView(scene.replace(parts.now, parts.cliff + D.bridgeDeep(D.NIGHT))),
  burst: inView(parts.boom),
  bits: inView(parts.bits),
  laces: inView(parts.deck.replace(/<rect class="plank"[^>]*\/>/g, '')),
  planks: tagged(parts.deck, 'rect', 'plank').map((svg) => ({ drawing: inView(svg), x: Number(svg.match(/ x="([^"]+)"/)[1]) + 16.5, y: 151.5 })),
  posts: inView(parts.posts),
  loose: inView(parts.loose),
};

// Lacing up: the two drawings that belong to that clip only.
const moments = readFileSync(new URL('screens/moments.js', design), 'utf8');
const inClip = (name) => vm.runInNewContext(`\`${moments.match(new RegExp(`<div class="${name}">(<svg[\\s\\S]*?</svg>)`))[1]}\``, { P: D.P });
const lacing = { bow: drawing(inClip('bow')), bush: drawing(inClip('bush')) };

const files = { travellers, pictures, maps, prints, unmasking, towns, bridge, lacing };
export { D, drawing, files };

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const check = process.argv.includes('--check');
  const wrong = [];
  for (const [name, value] of Object.entries(files)) {
    const file = new URL(`${name}.json`, data);
    const text = `${JSON.stringify(value).replaceAll('{"d":', '\n{"d":')}\n`;
    if (check) {
      let old = '';
      try {
        old = readFileSync(file, 'utf8');
      } catch {}
      if (old !== text) wrong.push(name);
    } else {
      writeFileSync(file, text);
      console.log(`${name}.json: ${Math.round(text.length / 1024)} KB`);
    }
  }
  for (const name of readdirSync(data)) if (!(name.replace('.json', '') in files)) wrong.push(name);
  if (wrong.length) {
    console.error(`packages/art/data doesn't match design/: ${wrong.join(', ')}. Run node packages/art/make.mjs`);
    process.exit(1);
  }
}
