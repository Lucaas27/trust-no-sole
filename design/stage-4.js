{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], put = (s, h) => { const e = $(s); if (e) e.innerHTML = h; }, scr = id => SCREENS.find(s => s.id === id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const choice = (el, name, opts, now, f) => { el.innerHTML = `<b>${name}</b>` + opts.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); f(opts.find(o => String(o[0]) === b.dataset.v)[0]); }; };
const wrap = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' }));
put('#hero', phone(scr('headline'), { night: true }));

// The four moments
const TXT = {
  role: ['The light visits everyone. Then your shoe hops out, and you hold it to turn it over. Let go and it turns back.', 'Everyone sees the same clip, the same length, with the same sound and vibration. In the app the sound is off for this one.'],
  headline: ['Nine o\'clock turns the day into night. One fact lands at a time, and the bridge goes last. Then the screen is ready to use.', 'Everyone sees the same Headline. A quiet day has the same start: the bridge creaks, and holds.'],
  slip: ['Your plan gets laced up. Your shoe looks left, looks right and ducks out of sight, and a bow shuts it.', 'It\'s the same clip for staying, slipping away and sabotage. A reviewer could tell them apart in my first version, so I redrew it.'],
  unmask: ['The run to Rome, the dark, the light on each shoe. Then the mole climbs out and the screen turns orange.', 'It works for any traveller. The light slows down the same way for all of them, so nobody can guess early.'],
};
let P, M = MOMENTS[0], O = {}, snd = false, brief = calm;
const lane = () => { const W = 1000, d = M.dur; put('#lane', `<svg viewBox="0 0 ${W} 64" preserveAspectRatio="none" role="img" aria-label="Vibration over time">${P.cues.filter(c => c.v).map(c => `<rect x="${c.t / d * W - 3}" y="${60 - BUZZ[c.v].h * 56}" width="6" height="${BUZZ[c.v].h * 56 + 2}" rx="3" fill="#CDB6F5"/>`).join('')}<rect id="hd" y="-4" width="3" height="72" fill="#FF7A1A"/></svg>`); };
const tick = (t, p) => { const h = $('#hd'); if (h) h.setAttribute('x', t / p.m.dur * 1000); const r = $('#sc'); if (r) { r.value = t; r.setAttribute('aria-valuetext', `${t.toFixed(1)} of ${p.m.dur.toFixed(1)} seconds`); } const b = $('#go'); if (b) b.textContent = p.run ? 'Pause' : t >= p.m.dur - .01 ? 'Play again' : 'Play'; const s = $('#sec'); if (s) s.textContent = `${t.toFixed(1)} s`; };
const load = (at = 0) => { P?.stop(); const el = $('#clip'); const ac = P?.ac, on = P?.outn; P = new Player(el, M, O, tick); P.ac = ac; P.outn = on; P.sound = snd; P.short = brief; if (at) P.at(at); lane(); tick(P.t, P); };
const opts = () => { const box = $('#opts'); box.innerHTML = ''; M.picks.forEach(([k, n, v]) => { const d = document.createElement('div'); d.className = 'set'; box.append(d); choice(d, n, v, O[k], x => { O = { ...O, [k]: x }; load(P.t >= M.dur - .1 ? M.dur : 0); if (P.t < M.dur) P.play(); }); }); };
const pickM = id => { M = MOMENTS.find(m => m.id === id); O = Object.fromEntries(M.picks.map(([k, , v]) => [k, v[0][0]])); if (M.id === 'unmask') O.who = 'Magda'; put('#mx', `<h3 class="d" style="font-size:28px;margin-bottom:10px">${M.name}</h3><p>${TXT[id][0]}</p><p>${TXT[id][1]}</p>`); $('#sc').max = M.dur; opts(); load(calm ? M.dur : M.stills[0][0]); };
put('#mt', MOMENTS.map((m, i) => `<button class="c" data-m="${m.id}" aria-pressed="${!i}">${m.name}</button>`).join(''));
$('#mt').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#mt button').forEach(x => x.setAttribute('aria-pressed', x === b)); pickM(b.dataset.m); P.at(0); P.play(); };
$('#go').onclick = () => { if (P.run) return P.stop(); if (!P.go1) { P.go1 = 1; P.t = 0; } P.play(); };
$('#sk').onclick = () => P.end(); $('#sc').oninput = e => { P.stop(); P.go1 = 1; P.at(+e.target.value); };
$('#so').onclick = e => { snd = !snd; e.target.setAttribute('aria-pressed', snd); e.target.textContent = snd ? 'Sound on' : 'Sound off'; const r = P.run; P.stop(); P.sound = snd; if (r) P.play(); };
$('#sh').onclick = e => { brief = !brief; e.target.setAttribute('aria-pressed', brief); P.stop(); P.short = brief; P.at(0); P.play(); }; $('#sh').setAttribute('aria-pressed', brief);
$('#fu').onclick = () => { const o = document.createElement('div'), home = $('#clip').parentNode, back = $('#fu'); o.className = 'full'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', M.name); o.innerHTML = '<button class="c x" aria-label="Close">×</button>'; document.body.append(o); o.append($('#clip')); $('.x', o).focus(); P.at(0); P.play(); const shut = () => { P.stop(); home.append($('#clip')); o.remove(); P.at(P.t); removeEventListener('keydown', key); back.focus(); }, key = e => { if (e.key === 'Escape') shut(); if (e.key === 'Tab') { e.preventDefault(); $('.x', o).focus(); } }; $('.x', o).onclick = shut; o.onclick = e => { if (e.target.closest('.ph')) P.run ? P.end() : (P.at(0), P.play()); }; addEventListener('keydown', key); };
pickM('role');
put('#cuet', `<table><thead><tr><th>Moment</th><th>Length</th><th>Sound</th><th>Vibration on iPhone</th></tr></thead><tbody>${[['role', 'Off unless you turn it on. A tick for each traveller, a hop, a turn.', 'A light tap for each of six, one medium for the hop, six soft while you hold, one heavy when it turns.'], ['headline', 'A clock, a bell, two thuds, then the explosion. A quiet day ends with a creak.', 'Heavy at nine, medium for each fact, and heavy, heavy, medium, light for the explosion.'], ['slip', 'Lace zips, soft steps, a knot.', 'A light tap for each lace, three soft steps, rigid then heavy for the knot.'], ['unmask', 'Footsteps, a fanfare or a falling tune, a drum roll, a burst.', 'Light steps, ten light taps as the light moves, soft trembling, then heavy, heavy, medium.']].map(([i, a, b]) => { const m = MOMENTS.find(x => x.id === i); return `<tr><td><b>${m.name}</b></td><td>${m.dur.toFixed(1)} s</td><td>${a}</td><td>${b}</td></tr>`; }).join('')}</tbody></table>`);

// The live phone
let cur = 'morning', LP, was = [];
// How to play, Your notes and Your role go back to where they were opened. This page shows the whole game, so How to play includes walking trips.
const show = (id, at) => { LP?.stop(); LP = null; if (id === 'prev') id = was.pop() || 'home'; else if (['howto', 'notes', 'notes5', 'panel', 'panelm', 'panel5'].includes(id)) was.push(cur); else was = []; let s = scr(id); if (!s) return; if (id === 'howto') { const game = !['home', 'settings'].includes(cur); s = { ...s, html: () => howTo({ game }) }; } cur = id; const el = wrap(phone(s, {})); $('#live').replaceChildren(el); put('#lname', s.name); if (at) openTopic(el, at); };
mount($('#live'), (id, b) => { if (id === 'tie') { const el = $('#live .ph'), slip = [...$$('#live [data-one] [aria-pressed=true]')].some(b => b.textContent === 'Slip away'); LP = new Player(el, MOMENTS[2], { stay: slip ? 0 : 1 }, (t, p) => { if (t >= p.m.dur && !p.over) { p.over = 1; setTimeout(() => LP === p && show('set'), 900); } }); LP.sound = snd; LP.short = brief; return LP.play(); } show(id, b.dataset.at); $('#live .ph').tabIndex = -1; $('#live .ph').focus({ preventScroll: true }); });
choice($('#starts'), 'Start from', [['morning', 'An ordinary day'], ['welcome', 'A new player'], ['rolepick', 'A quick game'], ['lastday', 'The last day'], ['home', 'Home']], 'morning', v => show(v)); show('morning');

// Every screen
const V = { m: 'nat', t: '', s: '' };
const wall = () => { const h = Object.entries(GROUPS).map(([g, n]) => `<div class="gp"><h3 class="d" style="font-size:26px;margin-bottom:14px">${n}</h3><div class="strip${V.s ? ' sm' : ''}" tabindex="0" role="group" aria-label="${n}">${SCREENS.filter(s => s.g === g).map(s => `<figure>${phone(s, { night: V.m === 'nat' ? s.nat === 'night' : V.m === 'night', cls: `${V.t} ${V.s}`.trim() })}<figcaption>${s.name}</figcaption></figure>`).join('')}</div></div>`).join(''); put('#wall', h); };
choice($('#v1'), 'Time', [['nat', 'As played'], ['day', 'All day'], ['night', 'All night']], 'nat', v => { V.m = v; wall(); });
choice($('#v2'), 'Text', [['', 'Normal'], ['huge', 'Largest']], '', v => { V.t = v; wall(); });
choice($('#v3'), 'Phone', [['', 'Normal'], ['small', 'Small']], '', v => { V.s = v; wall(); });
wall(); mount($('#wall'), id => { const s = scr(id); if (s) { show(id); $('#day').scrollIntoView(); } });

// The road
put('#mapp', phone(scr('map'), { night: false }));
let km = 1160, mn = false; const mp = () => { const c = { night: mn, awake: km === 0, fog: false }; put('#mapp', `<div class="ph ${mn ? 'night' : 'day'}" role="group" aria-label="Map, ${km} km to Rome"><div class="mp">${romeMap(km, c)}</div><div class="mpt"><span class="d">${km.toLocaleString('en')} km</span>to Rome</div></div>`); $('#kmr').setAttribute('aria-valuetext', `${km} km to Rome`); };
$('#kmr').oninput = e => { km = 1680 - e.target.value; mp(); }; choice($('#mnn'), 'Time', [[false, 'Day'], [true, 'Night']], false, v => { mn = v; mp(); tw(); });
const tw = () => put('#towns', ORDER.map(t => `<figure>${townCard(t, mn)}<figcaption>${TOWNS[t].name}, ${TOWNS[t].km ? TOWNS[t].km.toLocaleString('en') + ' km left' : 'the end of the road'}</figcaption></figure>`).join('')); tw(); mp();
put('#r-size', 'I measured all 66 screens, by day and by night, at normal and largest text, on a normal and a small phone. That is 528 pictures. No text is cut off at the sides, and every button is big enough to tap. At the largest text, screens become long and you scroll. That check missed off-centre labels on 15 buttons, caused by this page and not by the designs. They are fixed. I then checked that button labels are centred and that every phone here matches its original design, in all 528.');
put('#r-col', 'I looked at five key screens as people with each main type of colour blindness would see them, and in plain grey. Every choice also has a tick, a number or a word, so nothing depends on colour alone. Text on plain backgrounds meets the usual contrast standard (4.5 to 1). I checked text over pictures only by eye.');
put('#pfront', cardPisa()); put('#pback', cardBack());

// The shoulder test
const blur = (h, b) => h.replace('class="ph', `style="filter:blur(${b}px)" class="ph`);
let far = 1.2; const SEE = [[() => phone(scr('set'), { night: false }), 'Your turn, covered. The same for everyone.'], [() => 'slip', 'The plan clip. The same for every plan.'], [() => phone(scr('panel'), { night: false }), 'Innocent, panel open. It opens only when you ask.'], [() => phone(scr('panelm'), { night: false }), 'Mole, panel open. Same layout, same colours.']];
const see = () => { put('#see', SEE.map(([f, c]) => `<figure><div class="fr">${f() === 'slip' ? '<div class="ph"></div>' : f()}</div><figcaption>${c}</figcaption></figure>`).join('')); const e = $$('#see .ph'); new Player(e[1], MOMENTS[2], { stay: 1 }).at(1.5); e.forEach(p => { p.style.filter = far ? `blur(${far}px)` : ''; p.style.transform = `scale(${p.parentNode.clientWidth / 372})`; p.inert = true; }); };
choice($('#farc'), 'Seen from', [[0, 'Your own hand'], [1.2, 'About 1 metre'], [2.2, 'About 2 metres']], 1.2, v => { far = v; see(); }); see(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(see, 200); });
put('#grouped', Object.entries(Object.entries(GROUPED).reduce((a, [k, v]) => { (a[v] ||= []).push(k); return a; }, {})).map(([v, k]) => `<li>${k.map(x => STAGE1[x]).join(', ')}: ${v.replace(/^Outside/, 'outside')}</li>`).join(''));
put('#count', SCREENS.length); put('#s1n', Object.keys(STAGE1).length);
put('#cov', `<table><thead><tr><th>Here</th><th>Stage 1 screens it stands for</th></tr></thead><tbody>${SCREENS.filter(s => s.covers.length > 1).map(s => `<tr><td><b>${s.name}</b></td><td>${s.covers.filter(k => STAGE1[k]).map(k => STAGE1[k]).join(', ')}</td></tr>`).join('')}</tbody></table>`);
}
