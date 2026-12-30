// How to play, waiting for approval. A mock-up only, no app code.
// Everything approved comes from screens/screens.js and isn't changed there. Additions are put in here and marked "isnew".
// Every rule comes from GAMEPLAY.md. The section is beside each topic.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], put = (s, h) => { $(s).innerHTML = h; };
// Swap one piece of an approved screen, and stop if it isn't there any more.
const swap = (html, from, to) => { if (!html.includes(from)) throw Error('Not in the approved screen: ' + from); return html.replace(from, () => to); };
const approved = id => SCREENS.find(s => s.id === id);
const qi = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 8.200a4.500 4.500 0 1 1 6.700 3.900Q12 13.300 12 15.200M12 20v.01" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const Q = '<button class="q isnew" data-to="help" aria-label="How to play">' + qi + '</button>';
const withQ = html => swap(html, '</b><span></span></div>', `</b>${Q}</div>`);
// A quick game: you and five bots.
const TEAM = ['Lena', 'Bramble', 'Pip', 'Otto', 'Juno', 'Magda'], BOTS5 = TEAM.slice(1);

/* ---------- the words ---------- */
const kv = list => `<div class="kvs">${list.map(([a, b, c]) => `<div class="kv"><span>${b ? `<b>${a}</b><small>${b}</small>` : a}</span><b>${c}</b></div>`).join('')}</div>`;
const li = (...x) => `<ul>${x.map(q => `<li>${q}</li>`).join('')}</ul>`, ol = (...x) => `<ol>${x.map(q => `<li>${q}</li>`).join('')}</ol>`, p = x => `<p>${x}</p>`;
const TOPICS = [
['day', 'How a day works', // 1, 4, 6, 9, 12
  ol('<b>Choose a pace.</b> It uses energy.', '<b>Take your turn.</b> Stay with the group, or slip away to follow someone. An Easy day has no turn.', '<b>Choose what to tell everyone.</b> It can be a lie.', '<b>Read the Headline.</b> It says how many slipped away and how many lied, but never who.', '<b>Pick who you suspect,</b> if you like.') + p('After the last Headline, on day 5, everyone votes.')],
['energy', 'Energy', // 12, and 3 for the distances
  p('You have 7 energy for all five days. So does each bot.') + kv([['Easy', `Adds ${KM(6, .5)}. No turn`, '0 energy'], ['Goal', `Up to ${KM(6, 1)}, and a turn`, '1 energy'], ['Extra mile', `Up to ${KM(6, 2)}. Follow two players`, '2 energy']]) + li('Every turn needs energy. With none left, you can only choose Easy.', 'Energy you haven\'t used by the end is wasted.', 'You can change your pace until you end the day.')],
['turn', 'Stay or slip away', // 3, 4
  kv([['Stay', 'Walk with the group', KM(6, 1)], ['Slip away', 'Follow one player', KM(6, .5)]]) + li(`On an Extra mile day, staying adds ${KM(6, 2)}. Slipping away adds ${KM(6, 1)}, and you follow two players.`, 'On an Easy day you stay, and everyone is told so.', 'Anyone can slip away. The mole has to, to sabotage.') + '<p class="sub">Distances are for six travellers, before any sabotage.</p>'],
['follow', 'Following someone', // 4, 5, 6
  li('Slip away to follow one player, or two different players on an Extra mile day.', 'At the Headline you find out if they slipped away or stayed. Only you are told.', 'If someone follows you, you\'re told that it happened, but not who it was or how many.', 'The mole has two tricks that can fool you. Each works on one day only.')],
['lying', 'Lying', // 1, 4, 6, 7
  p('With your turn, you tell everyone “I stayed” or “I slipped away”. It\'s a lie if it isn\'t what you did.') + li('Anyone can lie, innocent or mole.', 'The Headline says how many lied, but never who.', 'A liar isn\'t always the mole. They may be doing a secret errand.')],
['headline', 'The Headline', // 6, 9; Notes in the build notes, 12
  p('It ends each day, and tells everyone:') + ol('how far the group walked', 'how many slipped away', 'how many lied', 'if there was a sabotage, and what it destroyed', 'what each traveller says they did') + p('The first four are always true. The last can be a lie.') + '<h3>What you can work out</h3>' + li('A sabotage means the mole slipped away that day.', 'With no sabotage, those who slipped away may well be innocent. It isn\'t proof.') + '<h3>Good to know</h3>' + li('On day 5, all distances stay hidden until after the vote.', 'Notes keep the facts and what everyone said, day by day.')],
['mole', 'What the mole can do', // 4, 5
  p('The mole walks, follows and votes like everyone else. By slipping away, they can also sabotage, once a day at most.') + kv([['Sabotage', 'Destroys half the day\'s distance, or all of it if the mole goes the extra mile', '3 uses'], ['False Trail', 'Anyone following a player the mole picks sees that player slip away', '1 use'], ['Cover Story', 'Anyone following the mole sees them stay', '1 use']]) + li('The last two are tricks. A trick only works with a sabotage, one at a time.', 'The Headline always says when there was a sabotage. It never mentions a trick.', 'Only that day\'s distance is lost. Earlier days are safe.')],
['errand', 'Secret errands', // 7, 12
  p('After the first Headline everyone gets a secret errand, the mole too. No two are the same. Yours is under Your role.') + li('Some errands ask you to lie or look guilty.', 'Finish by the day 4 Headline and you get a free extra mile.', 'Use it on a later Goal day. That day counts as an Extra mile, for no more energy.', 'Not finishing costs nothing.')],
['vote', 'Suspects and the vote', // 6, 9, 10
  '<h3>After the Headline, days 1 to 4</h3>' + li('Pick who you suspect, if you like.', 'The next morning, everyone sees how many suspect each player, but not who picked whom.', 'If you skip, your last pick stands.') + '<h3>After the Last Headline</h3>' + li('Everyone votes, the mole too. You can\'t vote for yourself.', 'Whoever gets the most votes is named. A tie names nobody.', 'If you don\'t vote, the last player you suspected counts, if there is one.')],
['win', 'Who wins', // 3, 9
  kv([['Rome reached, mole named', '', 'Perfect win'], ['Rome reached, mole not named', '', 'Group wins'], ['Rome not reached, mole named', '', 'Group wins'], ['Rome not reached, mole not named', '', 'Mole wins']]) + li('A perfect win is for the group.', 'Rome is 1,680 km away.', 'If a Headline says you\'ve reached Rome, nothing can undo it. You still vote, to try for a perfect win.')],
];
// The same page for everyone. "from" is only the screen you came from, never anything about you.
const howTo = ({ open = [], game } = {}) => `<div class="hp" style="display:contents">${nav('How to play', 'back')}<div class="in">${card(`${walk(TEAM).replace('wk go', 'wk')}<h2>One of you is the mole</h2>${p('Six travellers have five days to walk to Rome. One is secretly the mole.')}${p('<b>The group wins</b> by reaching Rome or naming the mole.')}${p('<b>The mole wins</b> only by stopping both.')}`, 'short')}<div class="card topics" role="group" aria-label="Rules by topic">${TOPICS.map(([id, t, x]) => { const o = open === 'all' || open.includes(id); return `<div class="topic" data-topic="${id}"><div role="heading" aria-level="2"><button class="tq" aria-expanded="${o}"><span>${t}</span>${ic('go')}</button></div><div class="ta"${o ? '' : ' hidden'}>${x}</div></div>`; }).join('')}</div></div>${game ? ft(B('Back to the game', 'back')) : '<div style="height:28px;flex:none"></div>'}</div>`;

/* ---------- approved screens, with the additions ---------- */
const dock2 = '<div class="dock two isnew"><button data-to="notes">Notes</button><button data-to="panel">Your role</button></div>';
const pill = `<button class="mapb hlp isnew" data-to="help" aria-label="How to play">${qi}<span>How to play</span></button>`;
const headQ = html => swap(html, '<div class="cap"', `${Q}<div class="cap"`);
const G = {
  home: ['Home', 'day', n => swap(approved('home').html(n), '</button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards', '</button><button class="li isnew" data-to="help"><b>How to play</b><small>All the rules on one page</small></button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards'), '6:20'],
  pace: ['Choose a pace', 'day', () => withQ(`${nav('Day 3 of 5', 'home')}${energy(4, 2, 'Goal')}${ft(dock2, B('Continue', 'turn'))}`), '6:41', 'energy'],
  turn: ['Your turn', 'day', () => { let h = turn({ pace: 1, slip: 1, follow: ['Magda'], say: 1, list: BOTS5 }); h = swap(h, `<div class="tip">${RULE}</div>`, ''); h = swap(h, 'Save plan', 'Done'); return withQ(swap(h, 'data-to="day"', 'data-to="pace"')); }, '6:42', 'turn'],
  headline: ['The Headline', 'night', n => headQ(headline(n, { day: 2, cov: 440, s: 2, l: 2, lost: 220, left: 940, said: all(TEAM), foot: [only('<h2>Magda slipped away</h2><h2>Pip stayed</h2>'), B('Continue', 'suspect')] })), '6:43', 'headline'],
  suspect: ['Sole Suspect', 'night', () => withQ(swap(approved('suspect').html(), pick(LENA, ['Magda'], { c: 3 }), pick(BOTS5, ['Magda'], { c: 3 })).replaceAll('data-to="evening"', 'data-to="pace"')), '6:44', 'vote'],
  day: ['The main screen', 'day', n => swap(main(n, { ...D2, body: goal(.45), foot: [dock2, B('Choose your turn', 'turn')] }), '</button></div><div class="in"', `</button>${pill}</div><div class="in"`), '1:20'],
  last: ['The Last Headline', 'night', n => headQ(`<div class="tight" style="display:contents">${headline(n, { last: 1, s: 1, l: 1, lost: 1, said: all(TEAM), foot: [only('<h2>You were followed today</h2><p>You stayed, so you didn\'t see anyone.</p>'), B('Vote now', 'verdict'), B('Notes', 'notes5', 'two isnew')] })}</div>`), '6:50', 'headline'],
  verdict: ['The Verdict', 'night', () => withQ(swap(swap(approved('verdict').html(), 'data-to="hour"', 'data-to="last"'), pick(LENA, ['Magda'], { c: 3 }), pick(BOTS5, ['Magda'], { c: 3 }))), '6:51', 'vote'],
  notes: ['Notes', 'day', () => withQ(swap(notes([2, 1], [[2, 2, 'half'], [1, 0, 'no']], [['Bramble', 'Stayed', 'Stayed'], ['Pip', 'Stayed', 'Stayed'], ['Otto', 'Stayed', 'Away'], ['Juno', 'Stayed', 'Stayed'], ['Magda', 'Stayed', 'Stayed']], ft(hold('Only for you', 'Hold, or tap twice', '<h3>What you saw</h3><p>Day 2: Magda slipped away. Pip stayed.</p>'))), 'data-to="day"', 'data-to="up"')), '6:41'],
  notes5: ['Notes, last day', 'night', () => withQ(swap(notes([5, 4, 3, 2, 1], [[1, 1, 'hidden'], [2, 1, 'half'], [1, 0, 'no'], [2, 2, 'half'], [1, 0, 'no']], [['Bramble', 'Stayed', 'Away', 'Stayed', 'Stayed', 'Stayed'], ['Pip', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Stayed'], ['Otto', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Away'], ['Juno', 'Stayed', 'Stayed', 'Away', 'Stayed', 'Stayed'], ['Magda', 'Stayed', 'Stayed', 'Stayed', 'Stayed', 'Stayed']], ft(hold('Only for you', 'Hold, or tap twice', '<h3>What you saw</h3><p>Day 2: Magda slipped away. Pip stayed.</p>'))), 'data-to="day"', 'data-to="up"')), '6:50'],
  panel: ['Your role', 'day', () => withQ(`${nav('Your role', 'up')}<div class="in">${hold('Your role', 'Hold, or tap twice', roleSec(0), { stay: 1 })}</div>${ft(B('Done', 'up'))}`), '6:41'],
};
const TOPIC = Object.fromEntries(Object.entries(G).map(([k, g]) => [k, g[4]]));
const draw = (id, night, cls = '') => { const [name, nat, html, t] = G[id]; return phone({ id, name, nat, html, t }, { night, cls }); };
const drawHow = (o, night, cls = '') => phone({ id: 'help', name: 'How to play', nat: 'day', html: () => howTo(o), t: o.game ? '6:42' : '6:20' }, { night, cls });

/* ---------- behaviour ---------- */
// Open at a topic: its name sits just under the top bar.
const goTo = (el, id) => { const s = $('.scr', el), t = $(`[data-topic="${id}"]`, el); if (!t) return; const k = s.getBoundingClientRect().width / s.offsetWidth || 1; s.scrollTop += (t.getBoundingClientRect().top - $('.hp .nav', el).getBoundingClientRect().bottom) / k - 6; };
document.addEventListener('click', e => { const b = e.target.closest('.tq'); if (!b) return; const o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); b.closest('.topic').querySelector('.ta').hidden = !o; });
const shut = el => { $$('.hold.open', el).forEach(h => { h.classList.remove('open'); $('.cov', h).setAttribute('aria-expanded', false); const t = $('.turnpart', el); if (t) t.style.display = ''; }); $$('.goal.open [data-goal]', el).forEach(b => b.click()); };
const wrap = h => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
let cur, kept = [], time = 'nat', text = '', size = '';
const isNight = id => time === 'nat' ? G[id][1] === 'night' : time === 'night';
const cls = () => `${text} ${size}`.trim();
const set = (el, name, focus) => { $('#live').replaceChildren(el); put('#lname', name); $$('[data-energy]', el).forEach(paint); if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
const show = (id, focus) => { cur = id; set(wrap(draw(id, isNight(id), cls())), G[id][0], focus); };
const back = () => { const k = kept.pop(); if (!k) return show('home', 1); cur = k.id; set(k.el, G[k.id][0], 1); $('.scr', k.el).scrollTop = k.top; };
const go = id => {
  if (id === 'back' || id === 'up') return back();
  if (id === 'tie') id = 'headline';
  const el = $('#live .ph');
  if (id !== 'help' && !G[id]) return put('#lname', 'That button leads to a screen that isn\'t in this mockup.');
  if (['help', 'notes', 'notes5', 'panel'].includes(id)) { const top = $('.scr', el).scrollTop; shut(el); kept.push({ id: cur, el, top }); }
  else kept = [];
  if (id !== 'help') return show(id, 1);
  const from = cur, game = from !== 'home', topic = TOPIC[from]; cur = 'help';
  const how = wrap(drawHow({ game, open: topic ? [topic] : [] }, isNight(from), cls())); set(how, 'How to play', 1); if (topic) goTo(how, topic);
};
mount($('#live'), go);
const choice = (el, name, list, now, f) => { const box = $(el); box.innerHTML = `<b>${name}</b>` + list.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); }; };
let start = 'home'; const again = () => { kept = []; show(start); };
choice('#starts', 'Start from', [['home', 'Home'], ['pace', 'Choose a pace'], ['turn', 'Your turn'], ['headline', 'The Headline'], ['day', 'The main screen'], ['last', 'The last day']], 'home', v => { start = v; again(); });
choice('#time', 'Time', [['nat', 'As played'], ['day', 'Day'], ['night', 'Night']], 'nat', v => { time = v; again(); });
choice('#text', 'Text', [['', 'Normal'], ['huge', 'Largest']], '', v => { text = v; again(); });
choice('#size', 'Phone', [['', 'Normal'], ['small', 'Small']], '', v => { size = v; again(); });

/* ---------- the pictures ---------- */
const fig = (html, cap) => `<figure class="auto">${html}<figcaption>${cap}</figcaption></figure>`, both = (f, name) => [0, 1].map(n => fig(f(!!n), `${name}, ${n ? 'night' : 'day'}`)).join('');
put('#s-full', both(n => drawHow({}, n), 'From Home') + both(n => drawHow({ game: 1, open: ['energy'] }, n), 'During a game, Energy open'));
put('#s-all', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic'));
put('#s-big', both(n => drawHow({ game: 1, open: ['turn'] }, n, 'huge whole'), 'Largest text') + both(n => drawHow({ game: 1, open: ['turn'] }, n, 'small'), 'Small phone'));
put('#s-home', both(n => draw('home', n), 'Home'));
put('#s-game', ['pace', 'turn', 'headline', 'day'].map(id => both(n => draw(id, n), G[id][0])).join(''));
put('#s-back', both(n => drawHow({ game: 1, open: ['turn'] }, n, 'at-turn'), 'Opened from Your turn'));
put('#s-dock', both(n => draw('day', n), 'The main screen'));
put('#s-pace', both(n => draw('pace', n), 'Choose a pace'));
put('#s-last', both(n => draw('last', n), 'The Last Headline'));
$$('.strip').forEach(s => mount(s, () => {}));
const fit = () => { $$('.ph.whole').forEach(q => { q.style.height = '780px'; q.style.height = $('.scr', q).scrollHeight + 'px'; }); $$('.at-turn').forEach(q => goTo(q, 'turn')); };
choice('#marks', 'New parts', [['on', 'Marked'], ['off', 'Not marked']], 'on', v => $$('#ways,#dock').forEach(s => s.classList.toggle('marks', v === 'on'))); $$('#ways,#dock').forEach(s => s.classList.add('marks'));
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' })); show('home'); fit(); document.fonts?.ready.then(fit); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 200); });
}
