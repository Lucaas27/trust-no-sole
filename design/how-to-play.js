// How to play, approved on 30 December 2026. This page only shows it: the screens, the words and the styles are in screens/.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], put = (s, h) => { $(s).innerHTML = h; };
// Swap one piece of a real screen for this page's sample game, and stop if it isn't there any more.
const swap = (html, from, to) => { if (!html.includes(from)) throw Error('Not in the screen: ' + from); return html.replace(from, () => to); };
const real = id => SCREENS.find(s => s.id === id);
// A quick game: you and five bots.
const TEAM = ['Lena', 'Bramble', 'Pip', 'Otto', 'Juno', 'Magda'], BOTS5 = TEAM.slice(1);
const turnAt = k => { let h = turn({ pace: k, slip: 1, follow: k === 2 ? ['Magda', 'Pip'] : ['Magda'], say: 1, list: BOTS5 }); h = swap(h, `<div class="tip">${RULE}</div>`, ''); h = swap(h, 'Save plan', 'Done'); return swap(h, 'data-to="day"', 'data-to="pace"'); };
let pace = 1, rules = 5;
const G = {
  home: ['Home', 'day', n => homeAt(n, rules), '6:20'],
  pace: ['Choose a pace', 'day', () => pacing('Day 3 of 5', 4, 2, 'Goal'), '6:41'],
  turn: ['Your turn', 'day', () => turnAt(pace), '6:42'],
  headline: ['The Headline', 'night', n => headline(n, { day: 2, cov: 440, s: 2, l: 2, lost: 220, left: 940, said: all(TEAM), foot: [only('<h2>Magda slipped away</h2><h2>Pip stayed</h2>'), B('Continue', 'suspect')] }), '6:43'],
  suspect: ['Sole Suspect', 'night', () => swap(real('suspect').html(), pick(LENA, ['Magda'], { c: 3 }), pick(BOTS5, ['Magda'], { c: 3 })).replaceAll('data-to="evening"', 'data-to="pace"'), '6:44'],
  day: ['The main screen', 'day', n => main(n, { ...D2, body: goal(.45), foot: [dock2, B('Choose your turn', 'turn')] }), '1:20'],
  last: ['The Last Headline', 'night', n => `<div class="tight" style="display:contents">${headline(n, { last: 1, s: 1, l: 1, lost: 1, said: all(TEAM), foot: [only('<h2>You were followed today</h2><p>You stayed, so you didn\'t see anyone.</p>'), B('Vote now', 'verdict'), B('Notes', 'notes5', 'two')] })}</div>`, '6:50'],
  verdict: ['The Verdict', 'night', () => swap(swap(real('verdict').html(), 'data-to="hour"', 'data-to="last"'), pick(LENA, ['Magda'], { c: 3 }), pick(BOTS5, ['Magda'], { c: 3 })), '6:51'],
  notes: ['Notes', 'day', () => notes([2, 1], [[2, 2, 'half'], [1, 0, 'no']], [['You', 'Stayed', 'Stayed'], ['Bramble', 'Stayed', 'Stayed'], ['Pip', 'Stayed', 'Stayed'], ['Otto', 'Stayed', 'Away'], ['Juno', 'Stayed', 'Stayed'], ['Magda', 'Stayed', 'Stayed']], ft(hold('Only for you', 'Hold, or tap twice', '<h3>What you saw</h3><p>Day 2: Magda slipped away. Pip stayed.</p>'))), '6:41'],
  notes5: ['Notes, last day', 'night', () => notes([5, 4, 3, 2, 1], [[1, 1, 'hidden'], [2, 1, 'half'], [1, 0, 'no'], [2, 2, 'half'], [1, 0, 'no']], [['You', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Stayed'], ['Bramble', 'Stayed', 'Away', 'Stayed', 'Stayed', 'Stayed'], ['Pip', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Stayed'], ['Otto', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Away'], ['Juno', 'Stayed', 'Stayed', 'Away', 'Stayed', 'Stayed'], ['Magda', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Stayed']], ft(hold('Only for you', 'Hold, or tap twice', '<h3>What you saw</h3><p>Day 2: Magda slipped away. Pip stayed.</p>'))), '6:50'],
  panel: ['Your role', 'day', () => `${nav('Your role', 'prev', '', '')}<div class="in">${hold('Your role', 'Hold, or tap twice', roleSec(0), { stay: 1 })}</div>${ft(B('Done', 'prev'))}`, '6:41'],
};
const draw = (id, night, cls = '') => { const [name, nat, html, t] = G[id]; return phone({ id, name, nat, html, t }, { night, cls }); };
const drawHow = (o, night, cls = '') => phone({ id: 'howto', name: 'How to play', nat: 'day', html: () => howTo({ rules, ...o }), t: o.game ? '6:42' : '6:20' }, { night, cls });

/* ---------- behaviour ---------- */
// Opening another page closes every private panel first.
const shut = el => { $$('.hold.open', el).forEach(h => { h.classList.remove('open'); $('.cov', h).setAttribute('aria-expanded', false); const t = $('.turnpart', el); if (t) t.style.display = ''; }); $$('.goal.open [data-goal]', el).forEach(b => b.click()); };
const wrap = h => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
let cur, kept = [], time = 'nat', text = '', size = '';
const isNight = id => time === 'nat' ? G[id][1] === 'night' : time === 'night';
const cls = () => `${text} ${size}`.trim();
const set = (el, name, focus) => { $('#live').replaceChildren(el); put('#lname', name); $$('[data-energy]', el).forEach(paint); if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
const show = (id, focus) => { cur = id; set(wrap(draw(id, isNight(id), cls())), G[id][0], focus); };
const back = () => { const k = kept.pop(); if (!k) return show('home', 1); cur = k.id; set(k.el, G[k.id][0], 1); $('.scr', k.el).scrollTop = k.top; };
const go = (id, b) => {
  if (id === 'prev') return back();
  const el = $('#live .ph');
  if (cur === 'pace' && id === 'turn') { pace = +$('.pace[aria-pressed=true]', el).dataset.c; if (!pace) id = 'headline'; }
  if (id === 'tie') id = 'headline';
  if (id !== 'howto' && !G[id]) return put('#lname', 'That button leads to a screen that isn\'t on this page.');
  if (['howto', 'notes', 'notes5', 'panel'].includes(id)) { const top = $('.scr', el).scrollTop; shut(el); kept.push({ id: cur, el, top }); }
  else kept = [];
  if (id !== 'howto') return show(id, 1);
  const from = cur, how = wrap(drawHow({ game: from !== 'home' }, isNight(from), cls())); cur = 'howto';
  set(how, 'How to play', 1); if (b?.dataset.at) openTopic(how, b.dataset.at);
};
mount($('#live'), go);
const choice = (el, name, list, now, f) => { const box = $(el); box.innerHTML = `<b>${name}</b>` + list.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); }; };
let start = 'home'; const again = () => { kept = []; pace = 1; show(start); };
choice('#starts', 'Start from', [['home', 'Home'], ['pace', 'Choose a pace'], ['turn', 'Your turn'], ['headline', 'The Headline'], ['day', 'The main screen'], ['last', 'The last day']], 'home', v => { start = v; again(); });
choice('#time', 'Time', [['nat', 'As played'], ['day', 'Day'], ['night', 'Night']], 'nat', v => { time = v; again(); });
choice('#text', 'Text', [['', 'Normal'], ['huge', 'Largest']], '', v => { text = v; again(); });
choice('#rules', 'Rules shown', [['5', 'From Milestone 5'], ['2', 'In Milestone 2']], '5', v => { rules = +v; again(); });
choice('#size', 'Phone', [['', 'Normal'], ['small', 'Small']], '', v => { size = v; again(); });

/* ---------- the pictures ---------- */
const fig = (html, cap) => `<figure class="auto">${html}<figcaption>${cap}</figcaption></figure>`, both = (f, name) => [0, 1].map(n => fig(f(!!n), `${name}, ${n ? 'night' : 'day'}`)).join('');
put('#s-full', both(n => drawHow({}, n), 'From Home, from Milestone 5') + (rules = 2, both(n => drawHow({}, n), 'From Home, in Milestone 2')) + (rules = 5, '') + both(n => drawHow({ game: 1, open: ['energy'] }, n, 'at-energy'), 'During a game, Energy open') + both(n => drawHow({ open: ['steps'] }, n, 'at-steps'), 'Walking trip open'));
put('#s-all', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic'));
rules = 2; put('#s-m2', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic, in Milestone 2')); rules = 5;
put('#s-big', both(n => drawHow({ game: 1, open: ['energy'] }, n, 'huge whole'), 'Largest text') + both(n => drawHow({ game: 1, open: ['energy'] }, n, 'small'), 'Small phone'));
rules = 2; put('#s-home', both(n => draw('home', n), 'Home, in Milestone 2') + (rules = 6, both(n => draw('home', n), 'Home, once every way to play is there'))); rules = 5;
put('#s-game', ['pace', 'turn', 'headline', 'day'].map(id => both(n => draw(id, n), G[id][0])).join(''));
put('#s-back', both(n => drawHow({ game: 1, open: ['energy'] }, n, 'at-energy'), 'Opened from Your turn'));
put('#s-dock', both(n => draw('day', n), 'The main screen'));
put('#s-pace', both(n => draw('pace', n), 'Choose a pace'));
const stay = h => swap(swap(swap(swap(h, '<button aria-pressed="false">Stay</button><button aria-pressed="true">Slip away</button>', '<button aria-pressed="true">Stay</button><button aria-pressed="false">Slip away</button>'), ' stln" hidden', ' stln"'), '<div class="slip">', '<div class="slip" hidden>'), '<button aria-pressed="false">I stayed</button><button aria-pressed="true">I slipped away</button>', '<button aria-pressed="true">I stayed</button><button aria-pressed="false">I slipped away</button>');
const one = (id, html, night) => phone({ id, name: G[id][0], nat: 'day', html: () => html, t: G[id][3] }, { night }), pair = (id, html, name) => [0, 1].map(n => fig(one(id, html, !!n), `${name}, ${n ? 'night' : 'day'}`)).join('');
put('#s-w-turn', [['Slip away', x => x, 1], ['Stay', stay, 1], ['Extra mile', x => x, 2]].map(([n, f, k]) => pair('turn', f(turnAt(k)), n)).join(''));
// The words before 30 December 2026, kept here only to compare. The new ones are read from the real screens.
const OLD = ['Adds 40 km. No turn', 'Up to 80 km, and a turn', 'Up to 160 km. Follow two players'], OLDW = { 1: ['Walk with the group. This adds 80 km.', 'Follow one player. This adds 40 km.'], 2: ['Walk with the group. This adds 160 km.', 'Follow two players. This adds 80 km.'] };
put('#wtab', [['The first screen', 'Six of you are walking to Rome.', 'Six of you are travelling to Rome.'], ...OLD.map((o, i) => [`Choose a pace<br>${PACE[i][0]}`, o, PACE[i][1]]), ...[1, 2].flatMap(k => { const w = ways({ pace: k }); return [['Stay', OLDW[k][0], w.stay], ['Slip away', OLDW[k][1], w.slip]].map(([n, o, x]) => [`Your turn<br>${n}, ${k === 1 ? 'Goal' : 'Extra mile'}`, o, x]); })].map(([a, o, w]) => `<tr><td><b>${a.replace('<br>', '</b><br>')}${a.includes('<br>') ? '' : '</b>'}</td><td>${o}</td><td><b>${w}</b></td></tr>`).join(''));
const CASES = [['Enough left', 4, 2, 1, 'That\'s enough for a turn every day.'], ['Enough left, on an Easy day', 4, 2, 0, 'That\'s enough for a turn every day.'], ['One day after today', 3, 1, 1, 'That\'s enough for a turn every day.'], ['Not enough for every day', 3, 2, 2, 'You\'ll have to take it easy on at least 1 later day. No turn that day.'], ['More than you can use', 5, 2, 0], ['Last day, with energy to spare', 2, 0, 1], ['No energy left', 0, 0, 0, 'No turn today.']];
const text1 = x => x.replace(/<\/?b>/g, '');
put('#btab', [...CASES.map(([n, l, d, c, o]) => [n, o, text1(paceNote(l, d, c))]), ['The mole only, on an Easy day', 'No turn means no sabotage.', 'You can\'t sabotage on an Easy day.']].map(([n, o, w]) => `<tr><td><b>${n}</b></td><td>${o || 'The same'}</td><td><b>${w}</b></td></tr>`).join(''));
put('#s-w-box', CASES.slice(1).filter(q => q[4]).map(([n, l, d, c]) => pair('pace', pacing(d ? `Day ${5 - d} of 5` : 'Last day', l, d, PACE[c][0]), n)).join(''));
put('#s-first', both(n => phone(real('welcome'), { night: n }), 'The first screen'));
put('#s-last', both(n => draw('last', n), 'The Last Headline'));
$$('.strip').forEach(s => mount(s, () => {}));
const fit = () => { $$('.ph.whole').forEach(q => { q.style.height = '780px'; q.style.height = $('.scr', q).scrollHeight + 'px'; }); $$('.at-energy').forEach(q => openTopic(q, 'energy')); $$('.at-steps').forEach(q => openTopic(q, 'steps')); };
choice('#marks', 'New parts', [['on', 'Marked'], ['off', 'Not marked']], 'on', v => $$('#ways,#dock').forEach(s => s.classList.toggle('marks', v === 'on'))); $$('#ways,#dock').forEach(s => s.classList.add('marks'));
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' })); show('home'); fit(); document.fonts?.ready.then(fit); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 200); });
}
