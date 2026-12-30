{
const $ = s => document.querySelector(s), H = HANDOFF, T = H.tokens, scr = id => SCREENS.find(s => s.id === id), put = (s, h) => { $(s).innerHTML = h; };
const inl = s => s.replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/\*\*/g, '');
const CSS = ['characters/motion.css', 'screens/tokens.css', 'screens/screens.css', 'screens/moments.css'].map(f => `<link rel="stylesheet" href="${f}">`).join('');
// The app's design, sealed off from this page.
const sealed = (el, html, { zoom = 1, css = '', live = true } = {}) => { const r = el.shadowRoot || el.attachShadow({ mode: 'open' }); r.innerHTML = `${CSS}<style>:host{display:block;zoom:${zoom}}${css}</style><div>${html}</div>`; if (live && !el.dataset.on) { el.dataset.on = 1; mount(r); } else r.querySelectorAll('[data-energy]').forEach(paint); return r; };
const phoneIn = (el, id, zoom, o) => { el.style.width = '390px'; return sealed(el, phone(scr(id), o), { zoom, css: '.ph{width:372px}' }); };
const div = (p, c = '') => { const d = document.createElement('div'); d.className = c; $(p).append(d); return d; };

put('#logo', logo({ ink: '#2A1238', sole: '#E3A867' }));
const hz = innerWidth < 420 ? .41 : .56; phoneIn(div('#hero'), 'day', hz); phoneIn(div('#hero'), 'headline', hz);
const n = (l, i, v) => l.filter(q => q[i] === v).length, R = H.rules;
put('#fit', `I compared ${R.rules.length} rules with the design. ${n(R.rules, 2, 'fits')} fit. ${n(R.rules, 2, 'gap')} had gaps, which the build notes fill or list. The rest are the five below, or have nothing to see.`);

// The three approved changes
[['turn', 'Stay', () => turn({})], ['turn', 'Slip away', null], ['day', 'Today\'s goal, after tapping Show', null], ['notes', 'Notes', null], ['notes5', 'Notes on the last day. Swipe the table', null]].forEach(([id, cap, html], i) => { const f = document.createElement('figure'); f.innerHTML = `<div></div><figcaption class="r5-cap">${cap}</figcaption>`; $('#chg').append(f); const el = f.firstChild; el.style.width = '390px'; const r = sealed(el, phone(html ? { ...scr(id), html } : scr(id)), { zoom: .76, css: '.ph{width:372px}' }); if (i === 2) r.querySelector('[data-goal]').click(); });

// The five disagreements, each beside the approved screen it is about
const SHOW = [['panelm', 'The mole\'s panel, opened'], ['replay', 'The replay'], ['auto', 'Autopilot, said once'], ['answer', 'Answering a question'], ['energy', 'Slow, seen by an innocent']];
R.conflicts.forEach((c, i) => { const a = document.createElement('article'); a.className = 'r5-cf'; a.innerHTML = `<div><h3>${i + 1}. ${c[0]}</h3><p>${inl(c[1])}</p><div class="r5-rec"><p><b>Agreed:</b> ${inl(c[2])}</p></div><p class="r5-cap" style="text-align:left">Changes the ${c[3].toLowerCase()}. Needed by Milestone ${c[4]}.</p></div><figure><div></div><figcaption>${SHOW[i][1]}</figcaption></figure>`; $('#cf').append(a); const r = phoneIn(a.querySelector('figure div'), SHOW[i][0], .67); if (i === 4) r.querySelector('.pace').click(); });

const A = H.assets, ul = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
put('#acount', `${A.length} entries for the first four milestones: ${n(A, 3, 'finished')} are finished, ${n(A, 3, 'convert')} only need converting, ${n(A, 3, 'draw')} still need drawing and ${n(A, 3, 'write')} need writing.`);
put('#missing', `<h3>To draw</h3>${ul(['Postcards from Calais, Paris, Lyon, Milan and Rome', 'The splash screen, from the approved logo', 'The picture people share after a game'])}<h3>To write</h3>${ul(['What bots say in Table Talk', 'Postcard lines for each town', 'What characters remember between games'])}<h3>To design later</h3>${ul(['The full list behind each day of the replay, from number 2', 'The Autopilot tag, from number 3', 'Clips for groups of 4, 5, 7 and 8, before playing with friends', 'What you see when a friend has already taken your shoe'])}`);
put('#faults', ul(R.faults.map(f => `<b>${f[0]}.</b> ${f[1]} <i>${f[2]}</i>`)));

// Colours and type, from tokens.json
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const JOB = { bg: 'Page', card: 'Cards and rows', soft: 'Second buttons, dividers', t: 'Text', mut: 'Quieter text', line: 'Decoration only', main: 'Main button', maint: 'Main button label', on: 'Selected', ont: 'Selected label', mine: 'Only for you', mine2: 'Only for you, pressed', ink: 'Ink', lilac: 'Road and sky', tile: 'Behind portraits', orange: 'The mole, once it has struck', sole: 'Tan sole' };
const sw = (s, o) => put(s, Object.entries(o).filter(([k]) => JOB[k]).map(([k, v]) => `<div style="background:${v};color:${lum(v) > .3 ? '#2A1238' : '#fff'};box-shadow:inset 0 0 0 1.5px rgba(42,18,56,.22)"><b>${k}</b>${JOB[k]}<br>${v.toUpperCase()}</div>`).join(''));
sw('#cday', T.colour.day); sw('#cnight', T.colour.night); sw('#calways', T.colour.always);
put('#type', [['distance', '1,160 km', 'd'], ['headlineDistance', '440 km', 'd'], ['counts', '2', 'd'], ['h1', 'You are innocent', 'd'], ['h2', 'Magda slipped away', 'd'], ['builder', 'I think Magda lied', 'd'], ['bar', 'Your turn', 'd'], ['button', 'Choose your turn', 700], ['body', 'The group is on the move', 500], ['h3', 'What you\'ll do', 800], ['small', 'Spy on one player. Reach your step goal to move the group 40 km.', 500], ['pickerName', 'Magda', 600], ['tag', 'Bot', 700]].map(([k, x, w]) => `<div><span style="font:${w === 'd' ? `400 ${T.size[k]}px/1.1 'Dela Gothic One'` : `${w} ${T.size[k]}px/1.3 Figtree`}">${x}</span><span>${k}, ${T.size[k]}, ${w === 'd' ? 'Dela Gothic One' : `Figtree ${w}`}</span></div>`).join(''));

// Parts, taken from the approved screens
const part = (id, sel, night) => { const d = document.createElement('div'); d.innerHTML = scr(id).html(night); return [...d.querySelectorAll(sel)].map(e => e.outerHTML)[0] || ''; };
const pressed = h => h.replace('class="cov"', 'class="cov press"'), sub = t => `<p class="sub">${t}</p>`;
const SPEC = N => [
  ['Buttons', B('Choose your turn') + B('Share the result', '', 'two') + B('Not now', '', 'txt') + sub('Pressed') + `<div style="transform:scale(.96);display:grid">${B('Choose your turn')}</div>` + sub('Reached by keyboard or switch') + `<div style="outline:3px solid var(--t);outline-offset:2px;border-radius:27px;display:grid;margin:2px">${B('Choose your turn')}</div>`, 'Never greyed out.'],
  ['Cover: closed, then pressed', only(F2) + pressed(only(F2)), ''],
  ['Cover: open', `<div style="padding-top:${V.huge ? 0 : 150}px">${only(F2, true)}</div>`, 'The panel covers what is above it, only while you hold.'],
  ['Role cover, innocent', hold('Your role', 'Hold, or tap twice', roleSec(false), { stay: 1, open: 1 }), 'Same rows, same places.'],
  ['Role cover, mole', hold('Your role', 'Hold, or tap twice', roleSec(true, errand, 1, [2, 1, 0]), { stay: 1, open: 1 }), 'A row with 0 left looks the same and does nothing.'],
  ['Choice pair', seg('Stay', 'Slip away') + seg('Stay', 'Slip away', 1), ''],
  ['Player picker, two picks', pick(LENA, ['Magda', 'Pip'], { max: 2 }), 'The antenna means bot.'],
  ['Player picker, one pick', pick(LENA, ['Otto']) + sub('Nothing picked') + pick(LENA), ''],
  ['Choice list', opts([['Innocent', 'Reach Rome, or name the mole'], ['Mole', 'Stop them, and don\'t get named'], ['Surprise me', 'One chance in six of being the mole']], 2), ''],
  ['Portraits and Bot tag', `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">${pt('Lena', 's60')}${pt('Lena')}${pt('Lena', 's40')}${pt('Magda', 's60')}<b style="flex:none">Magda</b><span style="flex:none">${bt('Magda')}</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">${Object.keys(MOOD).map(m => pt('Lena', '', m)).join('')}</div>`, '60, 44 and 40 wide. Then the moods.'],
  ['Today\'s goal: hidden, part way, reached, extra mile', goal(.45) + goal(.45, true) + goal(1, true) + goal(2, true), 'Walking trips only.'],
  ['Energy: enough', energy(5, 2, 'Steady'), 'No box. Try each pace.'],
  ['Energy: more than you can use', energy(5, 1, 'Steady'), 'No box on Fast, because nothing is faster.'],
  ['Your turn in a quick game', `<p class="sub"><b>Steady</b></p><p>${ways({ pace: 1 }).stay}</p><p>${ways({ pace: 1 }).slip}</p><p class="sub"><b>Fast</b></p><p>${ways({ pace: 2 }).stay}</p><p>${ways({ pace: 2 }).slip}</p>`, 'The words under Stay and Slip away.'],
  ['Energy: running short', energy(3, 2, 'Fast'), ''],
  ['Energy: the mole picks Slow', energy(5, 2, 'Slow', { mole: 1 }), 'Only the mole sees the last sentence.'],
  ['Table Talk messages', say('Otto', 'I stayed yesterday.', 'Lena:' + Object.keys(MOOD).find(m => m !== 'neutral')) + say('Lena', 'I think Magda lied.', '', { me: 1 }) + say('Magda', 'Where were you on day 2?', '', { ask: 1 }), 'Plain, yours, and asking you.'],
  ['The Headline\'s facts', facts(2, 2) + part('headline', '.hl .boom', N) + '<div class="calm"><b>No sabotage today</b>940 km left to Rome</div>', 'Orange only after the mole strikes.'],
  ['Alibis', said(all(SIXN, ['Pip', 'Otto'])), ''],
  ['Suspicion and votes', votes([['Otto', 3], ['Pip', 2], ['Bramble', 1]]), ''],
  ['Dock', dock(3) + dock(), 'Only Table Talk ever shows a count.'],
  ['Switch and stamps', `<div style="display:flex;gap:16px;align-items:center"><button class="sw" role="switch" aria-checked="true" aria-label="On"></button><button class="sw" role="switch" aria-checked="false" aria-label="Off"></button><span class="stamp">Lie</span><span class="stamp">Fooled</span></div>`, ''],
  ['Card and tip', card('<h3>While you were away</h3><p>440 km covered.</p>') + `<div class="tip">${RULE}</div>`, ''],
];
const V = { night: false, huge: false }, specs = () => { const y = scrollY; put('#sp', ''); SPEC(V.night).forEach(([t, h, x]) => { const s = document.createElement('section'); s.innerHTML = `<h3>${t}</h3><div></div>${x ? `<p>${x}</p>` : ''}`; $('#sp').append(s); sealed(s.querySelector('div'), `<div class="ph ${V.night ? 'night' : 'day'}${V.huge ? ' huge' : ''}" role="group" aria-label="${t}">${h.startsWith('<div class="in"') ? h : `<div class="in">${h}</div>`}</div>`, { css: '.ph{height:auto;container-type:inline-size;border-radius:20px;box-shadow:none;margin:0;max-width:none;padding:18px 0}.ph .sec{position:static}' }); }); scrollTo(0, y); };
put('#spb', '<button class="r5-b" data-k="night">Night</button><button class="r5-b" data-k="huge">Largest text</button>');
$('#spb').onclick = e => { const b = e.target.closest('button'); if (!b) return; V[b.dataset.k] = !V[b.dataset.k]; b.setAttribute('aria-pressed', V[b.dataset.k]); specs(); }; document.querySelectorAll('#spb button').forEach(b => b.setAttribute('aria-pressed', 'false')); specs();

// Clips
let P, M = MOMENTS[0]; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, cz = innerWidth < 420 ? .85 : .9, cr = (() => { $('#clip').style.width = '390px'; return sealed($('#clip'), '<div id="c"></div>', { zoom: cz, css: '.ph{width:372px}', live: false }); })();
const load = m => { const o = Object.fromEntries(m.picks.map(([k, , v]) => [k, v[0][0]])), s = P?.sound, a = P?.ac, u = P?.outn, b = P ? P.short : calm; P?.stop(); M = m; P = new Player(cr.querySelector('#c'), m, o, (t, p) => { $('#play').textContent = p.run ? 'Stop' : 'Play'; $('#hd')?.setAttribute('x', t / m.dur * 1000); }); P.ac = a; P.outn = u; P.sound = !!s; P.short = b; $('#brief').setAttribute('aria-pressed', b);
  put('#lane', P.cues.filter(c => c.v).map(c => `<rect x="${c.t / m.dur * 1000 - 3}" y="${64 - BUZZ[c.v].h * 56}" width="6" height="${BUZZ[c.v].h * 56}" fill="#CDB6F5"/>`).join('') + '<rect id="hd" width="4" height="70" fill="#fff"/>'); const c = H.clips.find(x => x.id === m.id);
  put('#ct', `<b>${c.seconds} seconds.</b> I tried ${c.tried} combinations of choices. They use ${c.lists === 1 ? 'one list of sounds and vibrations, whatever the secret is' : 'two lists, chosen only by something everyone is told'}.`); document.querySelectorAll('#cb button').forEach(q => q.setAttribute('aria-pressed', q.dataset.m === m.id)); P.at(m.stills[1][0]); };
put('#cb', MOMENTS.map(m => `<button class="r5-b" data-m="${m.id}">${m.name}</button>`).join('')); load(M);
$('#cb').onclick = e => { const b = e.target.closest('button'); if (b) load(MOMENTS.find(m => m.id === b.dataset.m)); };
$('#play').onclick = () => { if (P.run) return P.stop(); P.at(0); P.play(); };
for (const [id, k] of [['#snd', 'sound'], ['#brief', 'short']]) $(id).onclick = e => { P.stop(); P[k] = !P[k]; e.currentTarget.setAttribute('aria-pressed', P[k]); };

// The written notes
const table = (h, rows) => `<div class="r5-tb"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, ST = { finished: 'Finished', convert: 'Needs converting', draw: '<b>Still to draw</b>', write: '<b>Still to write</b>' }, RS = { fits: 'Fits', conflict: '<b>Disagrees</b>', gap: '<b>Gap</b>', engine: 'Nothing to see' };
put('#docs', [...H.notes.map(([t, h]) => [t, h]), ['Every asset for Milestones 1 to 4', table(['Asset', 'Size', 'Status', 'Milestone', 'From', 'Licence', 'Notes'], A.map(a => [a[1], a[2], ST[a[3]], a[4], a[5], a[6], a[7]]))], ['Every rule, checked', table(['Section', 'Rule', 'Result', 'Notes'], R.rules.map(r => [r[0], r[1], RS[r[2]], r[3]]))]].map(([t, h]) => `<details><summary>${t}</summary><div>${h}</div></details>`).join(''));
}
