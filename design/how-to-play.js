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
// Read top to bottom, no word is used before it is explained. Following comes before anything that mentions it.
// Clearer words for lines on two approved screens, waiting for approval. This page uses them too.
const PACE = [['Easy', `${KM(6, .5)} for the group. You can't follow anyone`], ['Goal', `${KM(6, 1)} for the group, or ${KM(6, .5).replace(' km', '')} if you follow someone`], ['Extra mile', `${KM(6, 2)} for the group, or ${KM(6, 1).replace(' km', '')} if you follow two players`]];
const WAYS = { 1: [`Walk with the group. You add ${KM(6, 1)} to the group's distance today.`, `Follow one player to find out if they slipped away. You add ${KM(6, .5)} to the group's distance today.`], 2: [`Walk with the group. You add ${KM(6, 2)} to the group's distance today.`, `Follow two players to find out if they slipped away. You add ${KM(6, 1)} to the group's distance today.`] };
const TOPICS = [
['rome', 'Getting to Rome', // 3, 5
  p('Rome is 1,680 km away. Every day, what all six players walk is added together. The group moves that far along the road.') + p(`A normal day's walk from one player adds ${KM(6, 1)}. So if everyone does that on day 1:`) + kv([['Six players, 80 km each', '', '480 km'], ['Still to go', '', '1,200 km']]) + p('Five days like that would get you there easily. But some players will walk less, and the mole can destroy part of the distance.')],
['follow', 'Following someone', // 4, 5, 6
  p('To destroy distance, the mole has to <b>slip away</b>: leave the group for the day. So it helps to know who slipped away.') + p('To find out, you slip away too, and <b>follow</b> one player. You just tap their face. At the end of the day you\'re told one thing: they slipped away, or they stayed with the group.') + li('Only you are told.', 'Someone who slipped away isn\'t always the mole. They may have been following someone, like you.', 'If you walk extra far that day, you can follow two players and get an answer about each. That\'s called an Extra mile. See Energy.', 'The mole has two tricks that can make the answer wrong. See What the mole can do.', 'If someone follows you, you\'re told that it happened, but not who it was or how many.')],
['energy', 'Energy', // 12, and 3 for the distances
  p('In a quick game nobody really walks. Each day you choose how far to go, and going further costs more <b>energy</b>. This choice is your <b>pace</b>.') + kv(PACE.map(([a, b], i) => [a, `${['A short walk', 'A normal walk', 'A long walk'][i]}. ${b}.`, `${i} energy`])) + p('You get 7 energy for the whole trip. Five Extra miles would cost 10, so you can\'t go far every day.') + p('<b>For example,</b> Extra miles on days 1 and 2 use 4. The 3 left are enough for Goal on days 3, 4 and 5.') + li('With no energy left, you can only choose Easy.', 'Energy left at the end of the trip is wasted.', 'The bots get 7 each too.')],
['day', 'How a day works', // 1, 4, 6, 9, 12
  ol('<b>Choose your pace:</b> Easy, Goal or Extra mile.', '<b>Take your turn.</b> Stay with the group, or slip away to follow someone.', '<b>Choose what to tell everyone:</b> “I stayed” or “I slipped away”. You can lie.', '<b>Read the Headline,</b> the news at the end of the day. It says how far the group got, how many slipped away and how many lied, but never who.', '<b>Pick who you suspect,</b> if you like: the player you think is the mole.') + p('On an Easy day you skip steps 2 and 3. You stay, and everyone is told so.') + p('Day 5 ends with a vote on who the mole is.')],
['turn', 'Your turn: stay or slip away', // 3, 4
  p('You get a turn on Goal and Extra mile days. Slipping away halves what you add to the group\'s distance.') + '<h3>On a Goal day</h3>' + kv([['Stay', 'Walk with the group', `adds ${KM(6, 1)}`], ['Slip away', 'Follow one player', `adds ${KM(6, .5)}`]]) + '<h3>On an Extra mile day</h3>' + kv([['Stay', 'Walk with the group', `adds ${KM(6, 2)}`], ['Slip away', 'Follow two players', `adds ${KM(6, 1)}`]])],
['lying', 'Lying', // 1, 4, 6, 7
  p('With your turn, you tell everyone “I stayed” or “I slipped away”. It\'s a lie if it isn\'t what you did.') + li('Anyone can lie, innocent or mole.', 'The Headline says how many lied, but never who.', 'A liar isn\'t always the mole. An innocent player may be lying to earn a reward. See Secret errands.')],
['mole', 'What the mole can do', // 3, 4, 5
  p('The mole walks, follows and votes like everyone else. But when they slip away, they can also <b>sabotage</b>: destroy distance the group walked that day.') + kv([['Sabotage', 'Destroys half the day\'s distance, or all of it if the mole went an Extra mile that day', '3 uses']]) + p('<b>For example,</b> the group walks 480 km. A sabotage leaves 240 km, or nothing.') + p('The mole also has two tricks, to fool anyone following:') + kv([['False Trail', 'The mole picks a player. Anyone following that player is told they slipped away, true or not', '1 use'], ['Cover Story', 'Anyone following the mole is told they stayed', '1 use']]) + li('One sabotage a day at most. Distance from earlier days is safe.', 'A trick only works with a sabotage, one trick at a time.', 'The Headline always says when there was a sabotage. It never mentions a trick.')],
['headline', 'Reading the Headline', // 6, 9; Notes in the build notes, 12
  p('The Headline ends each day. It tells everyone:') + ol('how far the group walked', 'how many slipped away', 'how many lied', 'if there was a sabotage, and how much distance it destroyed', 'what each player says they did') + p('The first four are always true. The last can be a lie.') + '<h3>What you can work out</h3>' + li('A sabotage means the mole slipped away that day.', 'With no sabotage, those who slipped away may well be innocent. It isn\'t proof.') + '<h3>Good to know</h3>' + li('On day 5, all distances stay hidden until after the vote.', 'Notes keep the facts and what everyone said, day by day.')],
['errand', 'Secret errands', // 7, 12
  p('An errand is a small secret task. After the first Headline everyone gets a different one, the mole too. Open Your role to read yours.') + p('<b>For example:</b> “Slip away and say you stayed.”') + li('Finish it by the day 4 Headline and you win a free Extra mile.', 'Use that on a later Goal day. The day then counts as an Extra mile, for no more energy.', 'Not finishing costs nothing.')],
['vote', 'Suspects and the vote', // 6, 9, 10
  '<h3>After the Headline, days 1 to 4</h3>' + li('Pick the player you suspect, if you like.', 'The next morning, everyone sees how many suspect each player, but not who picked whom.', 'If you skip, your last pick stands.') + '<h3>After the Last Headline, on day 5</h3>' + li('Everyone votes for who they think is the mole. The mole votes too. You can\'t vote for yourself.', 'The player with the most votes is <b>named</b> as the mole. If there\'s a tie, nobody is named.', 'If you don\'t vote, the last player you suspected counts, if there is one.', 'Then you find out if you reached Rome, and who the mole was.')],
['win', 'Who wins', // 3, 9
  p('It depends on two things: did the group reach Rome, and did the vote name the real mole?') + kv([['Rome reached, mole named', '', 'Perfect win'], ['Rome reached, mole not named', '', 'Group wins'], ['Rome not reached, mole named', '', 'Group wins'], ['Rome not reached, mole not named', '', 'Mole wins']]) + li('When the group wins, the five innocent players win. A perfect win is their best result.', 'If you reach Rome early, nothing can undo it. You still vote, to try for a perfect win.')],
];
// The same page for everyone. "from" is only the screen you came from, never anything about you.
const howTo = ({ open = [], game } = {}) => `<div class="hp" style="display:contents">${nav('How to play', 'back')}<div class="in">${card(`${walk(TEAM).replace('wk go', 'wk')}<h2>One of you is the mole</h2>${p('Six players are walking to Rome as a group: you and five bots, which the app plays. You have five days.')}${p('One of the six is secretly <b>the mole</b>, who wants the trip to fail. The other five are innocent.')}${p('<b>The innocent players win</b> if the group reaches Rome, or if the vote at the end finds the mole. One is enough.')}${p('<b>The mole wins</b> if the group doesn\'t reach Rome and the vote doesn\'t find the mole.')}`, 'short')}<div class="card topics" role="group" aria-label="Rules by topic">${TOPICS.map(([id, t, x]) => { const o = open === 'all' || open.includes(id); return `<div class="topic" data-topic="${id}"><div role="heading" aria-level="2"><button class="tq" aria-expanded="${o}"><span>${t}</span>${ic('go')}</button></div><div class="ta"${o ? '' : ' hidden'}>${x}</div></div>`; }).join('')}</div></div>${game ? ft(B('Back to the game', 'back')) : '<div style="height:28px;flex:none"></div>'}</div>`;

/* ---------- approved screens, with the additions ---------- */
const dock2 = '<div class="dock two isnew"><button data-to="notes">Notes</button><button data-to="panel">Your role</button></div>';
const pill = `<button class="mapb hlp isnew" data-to="help" aria-label="How to play">${qi}<span>How to play</span></button>`;
const headQ = html => swap(html, '<div class="cap"', `${Q}<div class="cap"`);
const PACED = withQ(`${nav('Day 3 of 5', 'home')}${energy(4, 2, 'Goal')}${ft(dock2, B('Continue', 'turn'))}`);
const turnAt = k => { let h = turn({ pace: k, slip: 1, follow: k === 2 ? ['Magda', 'Pip'] : ['Magda'], say: 1, list: BOTS5 }); h = swap(h, `<div class="tip">${RULE}</div>`, ''); h = swap(h, 'Save plan', 'Done'); return withQ(swap(h, 'data-to="day"', 'data-to="pace"')); };
// The suggested words, put in place of the approved ones. "mark" shows which lines are new.
const OLD = [`Adds ${KM(6, .5)}. No turn`, `Up to ${KM(6, 1)}, and a turn`, `Up to ${KM(6, 2)}. Follow two players`];
const paceNew = (h, mark = '') => OLD.reduce((x, o, i) => swap(x, `<span>${o}</span>`, `<span class="${mark}">${PACE[i][1]}</span>`), h);
const turnNew = (h, k, mark = '') => { const o = ways({ pace: k }); return swap(swap(h, o.stay, `<span class="${mark}">${WAYS[k][0]}</span>`), o.slip, `<span class="${mark}">${WAYS[k][1]}</span>`); };
let clear = false, pace = 1;
const G = {
  home: ['Home', 'day', n => swap(approved('home').html(n), '</button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards', '</button><button class="li isnew" data-to="help"><b>How to play</b><small>All the rules on one page</small></button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards'), '6:20'],
  pace: ['Choose a pace', 'day', () => clear ? paceNew(PACED) : PACED, '6:41', 'energy'],
  turn: ['Your turn', 'day', () => clear ? turnNew(turnAt(pace), pace) : turnAt(pace), '6:42', 'turn'],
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
// The pictures show the approved words. The working phone starts with the suggested ones.
const isNight = id => time === 'nat' ? G[id][1] === 'night' : time === 'night';
const cls = () => `${text} ${size}`.trim();
const set = (el, name, focus) => { $('#live').replaceChildren(el); put('#lname', name); $$('[data-energy]', el).forEach(paint); if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
const show = (id, focus) => { cur = id; set(wrap(draw(id, isNight(id), cls())), G[id][0], focus); };
const back = () => { const k = kept.pop(); if (!k) return show('home', 1); cur = k.id; set(k.el, G[k.id][0], 1); $('.scr', k.el).scrollTop = k.top; };
const go = id => {
  if (id === 'back' || id === 'up') return back();
  const el = $('#live .ph');
  if (cur === 'pace' && id === 'turn') { pace = +$('.pace[aria-pressed=true]', el).dataset.c; if (!pace) id = 'headline'; }
  if (id === 'tie') id = 'headline';
  if (id !== 'help' && !G[id]) return put('#lname', 'That button leads to a screen that isn\'t in this mockup.');
  if (['help', 'notes', 'notes5', 'panel'].includes(id)) { const top = $('.scr', el).scrollTop; shut(el); kept.push({ id: cur, el, top }); }
  else kept = [];
  if (id !== 'help') return show(id, 1);
  const from = cur, game = from !== 'home', topic = TOPIC[from]; cur = 'help';
  const how = wrap(drawHow({ game, open: topic ? [topic] : [] }, isNight(from), cls())); set(how, 'How to play', 1); if (topic) goTo(how, topic);
};
mount($('#live'), go);
const choice = (el, name, list, now, f) => { const box = $(el); box.innerHTML = `<b>${name}</b>` + list.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); }; };
let start = 'home'; const again = () => { kept = []; pace = 1; show(start); };
choice('#starts', 'Start from', [['home', 'Home'], ['pace', 'Choose a pace'], ['turn', 'Your turn'], ['headline', 'The Headline'], ['day', 'The main screen'], ['last', 'The last day']], 'home', v => { start = v; again(); });
choice('#time', 'Time', [['nat', 'As played'], ['day', 'Day'], ['night', 'Night']], 'nat', v => { time = v; again(); });
choice('#text', 'Text', [['', 'Normal'], ['huge', 'Largest']], '', v => { text = v; again(); });
choice('#words', 'Words on Choose a pace and Your turn', [['new', 'Suggested'], ['old', 'Approved']], 'new', v => { clear = v === 'new'; again(); });
choice('#size', 'Phone', [['', 'Normal'], ['small', 'Small']], '', v => { size = v; again(); });

/* ---------- the pictures ---------- */
const fig = (html, cap) => `<figure class="auto">${html}<figcaption>${cap}</figcaption></figure>`, both = (f, name) => [0, 1].map(n => fig(f(!!n), `${name}, ${n ? 'night' : 'day'}`)).join('');
put('#s-full', both(n => drawHow({}, n), 'From Home') + both(n => drawHow({ game: 1, open: ['energy'] }, n, 'at-energy'), 'During a game, Energy open'));
put('#s-all', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic'));
put('#s-big', both(n => drawHow({ game: 1, open: ['turn'] }, n, 'huge whole'), 'Largest text') + both(n => drawHow({ game: 1, open: ['turn'] }, n, 'small'), 'Small phone'));
put('#s-home', both(n => draw('home', n), 'Home'));
put('#s-game', ['pace', 'turn', 'headline', 'day'].map(id => both(n => draw(id, n), G[id][0])).join(''));
put('#s-back', both(n => drawHow({ game: 1, open: ['turn'] }, n, 'at-turn'), 'Opened from Your turn'));
put('#s-dock', both(n => draw('day', n), 'The main screen'));
put('#s-pace', both(n => draw('pace', n), 'Choose a pace'));
const stay = h => swap(swap(swap(swap(h, '<button aria-pressed="false">Stay</button><button aria-pressed="true">Slip away</button>', '<button aria-pressed="true">Stay</button><button aria-pressed="false">Slip away</button>'), ' stln" hidden', ' stln"'), '<div class="slip">', '<div class="slip" hidden>'), '<button aria-pressed="false">I stayed</button><button aria-pressed="true">I slipped away</button>', '<button aria-pressed="true">I stayed</button><button aria-pressed="false">I slipped away</button>');
const one = (id, html, night) => phone({ id, name: G[id][0], nat: 'day', html: () => html, t: G[id][3] }, { night }), pair = (id, old, now, name) => fig(one(id, old, false), `${name}: approved`) + [0, 1].map(n => fig(one(id, now, !!n), `${name}: suggested, ${n ? 'night' : 'day'}`)).join('');
put('#s-w-pace', pair('pace', PACED, paceNew(PACED, 'isnew'), 'Choose a pace'));
put('#s-w-turn', [['Slip away', x => x, 1], ['Stay', stay, 1], ['Extra mile', x => x, 2]].map(([n, f, k]) => pair('turn', f(turnAt(k)), f(turnNew(turnAt(k), k, 'isnew')), n)).join(''));
put('#wtab', [...OLD.map((o, i) => [`Choose a pace<br>${PACE[i][0]}`, o, PACE[i][1]]), ...[1, 2].flatMap(k => [['Stay', ways({ pace: k }).stay, WAYS[k][0]], ['Slip away', ways({ pace: k }).slip, WAYS[k][1]]].map(([n, o, w]) => [`Your turn<br>${n}, ${k === 1 ? 'Goal' : 'Extra mile'}`, o, w]))].map(([a, o, w]) => `<tr><td><b>${a.replace('<br>', '</b><br>')}</td><td>${o}</td><td><b>${w}</b></td></tr>`).join(''));
put('#s-last', both(n => draw('last', n), 'The Last Headline'));
$$('.strip').forEach(s => mount(s, () => {}));
const fit = () => { $$('.ph.whole').forEach(q => { q.style.height = '780px'; q.style.height = $('.scr', q).scrollHeight + 'px'; }); $$('.at-turn').forEach(q => goTo(q, 'turn')); $$('.at-energy').forEach(q => goTo(q, 'energy')); };
choice('#marks', 'New parts', [['on', 'Marked'], ['off', 'Not marked']], 'on', v => $$('#ways,#dock,#words-new').forEach(s => s.classList.toggle('marks', v === 'on'))); $$('#ways,#dock,#words-new').forEach(s => s.classList.add('marks'));
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' })); clear = true; show('home'); fit(); document.fonts?.ready.then(fit); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 200); });
}
