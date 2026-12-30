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
// What you do in real life, then what it does in the game. The roles keep it a table for screen readers when large text stacks it.
const steps = list => `<table class="walkt" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">You walk</th><th role="columnheader" scope="col">In the game, you add</th></tr></thead><tbody role="rowgroup">${list.map(([a, b, c]) => `<tr role="row"><th role="rowheader" scope="row">${a}<small>${b}</small></th><td role="cell">${c.replace(' km', '&nbsp;km')}</td></tr>`).join('')}</tbody></table>`;
const li = (...x) => `<ul>${x.map(q => `<li>${q}</li>`).join('')}</ul>`, ol = (...x) => `<ol>${x.map(q => `<li>${q}</li>`).join('')}</ol>`, p = x => `<p>${x}</p>`;
// One word, one meaning: "walk" and "steps" are real life, "travel" is the game.
// Read top to bottom, no word is used before it is explained. Following comes before anything that mentions it.
// Clearer words for lines on two approved screens, waiting for approval. This page uses them too.
const PACE = [['Easy', `You add ${KM(6, .5)}. You can't follow anyone`], ['Goal', `You add ${KM(6, 1)}, or ${KM(6, .5).replace(' km', '')} if you follow someone`], ['Extra mile', `You add ${KM(6, 2)}, or ${KM(6, 1).replace(' km', '')} if you follow two players`]];
const WAYS = { 1: [`Travel with the group. You add ${KM(6, 1)} to the group's distance today.`, `Follow one player to find out if they slipped away. You add ${KM(6, .5)} to the group's distance today.`], 2: [`Travel with the group. You add ${KM(6, 2)} to the group's distance today.`, `Follow two players to find out if they slipped away. You add ${KM(6, 1)} to the group's distance today.`] };
// Walking trips appear in three places, all from Milestone 5: their own topic, this line, and the card at the top. "rules" is the milestone being shown.
const WALK = '<li data-m5>In a walking trip, you can only slip away if your steps reach Goal. Below Goal you stay, and everyone is told so. Slipping away halves what you add.</li>';
let rules = 5;
const topics = () => rules >= 5 ? TOPICS : TOPICS.filter(([id]) => id !== 'steps').map(([id, t, x]) => [id, t, x.replace(WALK, '')]);
const TOPICS = [
['rome', 'Getting to Rome', // 3, 5
  p('In the game, Rome is 1,680 km away. You all travel together, but the game counts each player\'s kilometres. It adds up all six, and the group moves that far.') + p(`On a normal day, you add ${KM(6, 1)}. If all six players do that on day 1:`) + kv([['The group moves', '', '480 km'], ['Still to go', '', '1,200 km']]) + p('Five days like that are more than enough. But some players will add less, and the mole can make the group lose part of a day\'s distance.')],
['steps', 'Walking trip: how your steps count', // 3, 9, 10, 12. From Milestone 5. It comes before turns and following, so it can't mention them.
  p('There are two kinds of game. In a <b>quick game</b> you don\'t walk. In a <b>walking trip</b>, each day is a real day, and your phone counts your real steps. They decide how far you travel in the game.') + p('Every day has two step targets. They come from <b>your own usual day</b>, over the last 28 days, so they\'re fair whether you usually walk a lot or a little.') + li('<b>Goal</b> is a bit less than your usual day.', '<b>Extra mile</b> is a bit more.') + p('<b>For example,</b> if your usual day is 6,000 steps:') + steps([['2,100 steps', 'Halfway to Goal', KM(6, .5)], ['4,200 steps', 'Goal', KM(6, 1)], ['6,900 steps', 'Extra mile', KM(6, 2)], ['10,000 steps', 'Past Extra mile', `${KM(6, 2)}, the most in a day`]]) + p(`Between Goal and Extra mile, you still add ${KM(6, 1)}.`) + li('Nobody else ever sees your step count. It stays on your phone.', 'Steps count until the day ends in the evening. Day 5 ends an hour early.', 'You can also use wheelchair pushes or active minutes, or just tap “I\'ve moved today”.')],
['day', 'What you do each day', // 1, 4, 6
  ol('<b>Travel towards Rome.</b> The further you travel, the more you help the group. In a quick game, you just choose how far.', '<b>Stay or slip away.</b> Stay with the group, or leave it for the day to find out if another player left too.', '<b>Tell everyone</b> “I stayed” or “I slipped away”. You can lie.', '<b>Read the Headline,</b> the news at the end of the day. It says how many slipped away and how many lied, but not who.', '<b>Pick a suspect,</b> if you like: the player you think is the mole.') + p('<b>For example,</b> you slip away to check on Magda, but tell everyone “I stayed”. Magda says “I stayed” too. The Headline says two players slipped away and two lied. Only you are told that Magda slipped away. So she lied, and you pick her as your suspect.') + p('On day 5, everyone votes on who the mole is.')],
['follow', 'Following someone', // 4, 5
  p('The mole has to slip away to make the group lose distance. So it helps to know who slipped away.') + p('To <b>follow</b> a player, choose Slip away and tap their face. That\'s all you do. At the end of the day, only you are told if they slipped away or stayed.') + li('Someone who slipped away isn\'t always the mole. They may have been following someone too.', 'On an Extra mile day, when you travel the furthest, you can follow two players. You\'re told about each.', 'If someone follows you, you\'re told, but not who or how many.').replace('</ul>', `${WALK}</ul>`)],
['energy', 'Quick game: energy and your turn', // 12, 3, 4
  p('In a quick game you don\'t walk, and your real steps don\'t count. A day takes about two or three minutes.') + p('Instead, you use <b>energy</b>. Each day you choose a <b>pace</b>, which is how far you travel. Travelling further costs more energy.') + kv(PACE.map(([a, b], i) => [a, `${b}.`, `${i} energy`])) + p('Goal and Extra mile give you a <b>turn</b>: stay, or slip away to follow. Slipping away halves what you add. Easy has no turn. You stay, and everyone is told so.') + p('You get 7 energy for all five days, and so does each bot. Five Extra miles would cost 10, so you can\'t travel far every day.') + li('With no energy left, you can only choose Easy.', 'Energy left at the end is wasted.')],
['mole', 'What the mole can do', // 3, 4, 5, 6
  p('The mole plays like everyone else. But on a day they slip away, they can also <b>sabotage</b>: make the group lose distance.') + kv([['Sabotage', 'The group loses half of that day\'s distance, or all of it if the mole travelled an Extra mile', '3 uses']]) + p('With a sabotage, the mole can also use one trick on anyone following:') + kv([['False Trail', 'The mole picks a player. Anyone following them is told they slipped away, even if they stayed', '1 use'], ['Cover Story', 'Anyone following the mole is told the mole stayed', '1 use']]) + li('One sabotage a day at most. Distance from earlier days is safe.', 'Everyone is told about a sabotage, but not about a trick.')],
['headline', 'Reading the Headline', // 4, 5, 6, 9; Notes in the build notes, 12
  p('These facts are always true:') + li('how far the group travelled', 'how many slipped away', 'how many lied', 'if there was a sabotage, and how much distance was lost') + p('Below them is what each player says they did. That can be a lie.') + '<h3>What you can work out</h3>' + li('<b>After a sabotage:</b> the mole is one of the players who slipped away that day.', '<b>With no sabotage:</b> there was no trick, so what you\'re told about a player you followed is true.', '<b>A liar isn\'t always the mole.</b> Innocent players sometimes lie for a reward. See Secret errands.') + '<h3>Good to know</h3>' + li('Notes keeps all this for each day. Open it at the start of any day.', 'On day 5, distances stay hidden until after the vote.')],
['errand', 'Secret errands', // 7, 12
  p('An errand is a small secret task, such as “Slip away and say you stayed.” After the first Headline everyone gets a different one, the mole too. Yours is in Your role.') + li('Finish it by the day 4 Headline to win a free Extra mile.', 'Use it on a later Goal day. That day then counts as an Extra mile, at no extra cost.', 'Not finishing costs nothing.')],
['vote', 'Suspects and the vote', // 3, 6, 9, 10
  p('On days 1 to 4 you can pick a suspect. The next morning, everyone sees how many suspect each player, but not who picked whom.') + p('On day 5 everyone votes, the mole too. The player with the most votes is <b>named</b> as the mole. Then you find out if you reached Rome, and who the mole really was.') + p('If the group reached Rome and named the mole too, that\'s a <b>perfect win</b>, the best result.') + '<h3>Good to know</h3>' + li('You can\'t vote for yourself.', 'If there\'s a tie, nobody is named.', 'If you skip picking a suspect, your last pick stands.', 'If you don\'t vote, your last pick counts as your vote. If you never picked anyone, you have no vote.', 'If you reach Rome early, nothing can undo it. The vote can still make it a perfect win.')],
];
// The same page for everyone. "from" is only the screen you came from, never anything about you.
const howTo = ({ open = [], game } = {}) => `<div class="hp" style="display:contents">${nav('How to play', 'back')}<div class="in">${card(`${walk(TEAM).replace('wk go', 'wk')}<h2>One of you is the mole</h2>${p('A group of six is travelling to Rome: you and five bots, played by the app. You have five days.')}${p('One of the six is secretly <b>the mole</b>, who wants the trip to fail. The other five are innocent.')}${p('<b>The innocent players win</b> if the group reaches Rome, or if the vote on the last day finds the mole. They don\'t need both.')}${p('<b>The mole wins</b> if the group doesn\'t reach Rome and the vote doesn\'t find the mole.')}${p('<b>Which are you?</b> You\'re shown your role before day 1. Only you see it. <b>Your role</b> shows it again.')}${p(`<b>Do your daily steps count?</b> ${rules >= 5 ? 'In a walking trip, your real steps decide how far you travel in the game. In a quick game, energy does. No walking needed.' : 'No. In a quick game, energy decides how far you travel. No walking needed.'}`)}`, 'short')}<div class="card topics" role="group" aria-label="Rules by topic">${topics().map(([id, t, x]) => { const o = open === 'all' || open.includes(id); return `<div class="topic" data-topic="${id}"><div role="heading" aria-level="2"><button class="tq" aria-expanded="${o}"><span>${t}</span>${ic('go')}</button></div><div class="ta"${o ? '' : ' hidden'}>${x}</div></div>`; }).join('')}</div></div>${game ? ft(B('Back to the game', 'back')) : '<div style="height:28px;flex:none"></div>'}</div>`;

/* ---------- approved screens, with the additions ---------- */
const dock2 = '<div class="dock two isnew"><button data-to="notes">Notes</button><button data-to="panel">Your role</button></div>';
const pill = `<button class="mapb hlp isnew" data-to="help" aria-label="How to play">${qi}<span>How to play</span></button>`;
const headQ = html => swap(html, '<div class="cap"', `${Q}<div class="cap"`);
const PACED = withQ(`${nav('Day 3 of 5', 'home')}${energy(4, 2, 'Goal')}${ft(dock2, B('Continue', 'turn'))}`);
const turnAt = k => { let h = turn({ pace: k, slip: 1, follow: k === 2 ? ['Magda', 'Pip'] : ['Magda'], say: 1, list: BOTS5 }); h = swap(h, `<div class="tip">${RULE}</div>`, ''); h = swap(h, 'Save plan', 'Done'); return withQ(swap(h, 'data-to="day"', 'data-to="pace"')); };
// The suggested words, put in place of the approved ones. "mark" shows which lines are new.
const OLD = [`Adds ${KM(6, .5)}. No turn`, `Up to ${KM(6, 1)}, and a turn`, `Up to ${KM(6, 2)}. Follow two players`];
const paceNew = (h, mark = '') => OLD.reduce((x, o, i) => swap(x, `<span>${o}</span>`, `<span class="${mark}">${PACE[i][1]}</span>`), swap(h, 'data-energy=', `data-new="${mark}" data-energy=`));
const turnNew = (h, k, mark = '') => { const o = ways({ pace: k }); return swap(swap(h, o.stay, `<span class="${mark}">${WAYS[k][0]}</span>`), o.slip, `<span class="${mark}">${WAYS[k][1]}</span>`); };
// The box under the paces. Every case is in the build notes, "Energy". r is what's left after this choice, d the days after today.
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const box = (left, d, c, fresh, mole) => {
  const r = left - c, name = PACE[c][0], end = mole && !c ? ` <b>${fresh ? 'You can\'t sabotage on an Easy day.' : 'No turn means no sabotage.'}</b>` : '';
  if (!left) return `<b>Easy: 0 energy.</b> ${fresh ? 'You can\'t follow anyone today.' : 'No turn today.'}${end}`;
  if (!d) return `<b>${name}: ${c} energy.</b>${r ? ` ${r} will be wasted.` : ''}${end}`;
  const miss = d - r, over = r - 2 * d;
  const now = miss > 0 ? `You'll have to take it easy on at least ${plural(miss, 'later day')}. No turn ${miss > 1 ? 'on those days' : 'that day'}.` : over > 0 ? `You can use at most ${2 * d}, so ${over} will be wasted.` : 'That\'s enough for a turn every day.';
  const next = miss > 0 ? `You'll have to choose Easy on at least ${plural(miss, 'later day')}. You can't follow anyone ${miss > 1 ? 'on those days' : 'that day'}.` : over > 0 ? now : `That's enough to follow someone ${d === 1 ? 'that day' : c ? 'every day' : 'on each of those days'}.`;
  return `<b>${name}: ${c} energy.</b> Leaves ${r} for ${plural(d, 'day')}. ${fresh ? next : now}${end}`;
};
// Runs after the approved paint(), which only knows the approved words.
const reword = root => $$('[data-new]', root).forEach(el => { const [left, d] = el.dataset.energy.split(',').map(Number), c = +$('[aria-pressed=true]', el).dataset.c; $('.warn', el).innerHTML = `<span class="${el.dataset.new}">${box(left, d, c, 1)}</span>`; $('.el', el).textContent = !left ? 'No energy left' : `${left} energy for today${d ? ` and ${plural(d, 'more day')}` : ', the last day'}`; });
let clear = false, pace = 1;
const G = {
  // Pip's message waits for Milestone 3, when bots remember the last game.
  home: ['Home', 'day', n => swap(swap(approved('home').html(n), say('Pip', '“I\'m not sitting next to you. Not after last time.”'), ''), '</button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards', '</button><button class="li isnew" data-to="help"><b>How to play</b><small>All the rules on one page</small></button></div><div style="display:flex;justify-content:space-between;align-items:center"><h3>Postcards'), '6:20'],
  pace: ['Choose a pace', 'day', () => clear ? paceNew(PACED) : PACED, '6:41', 'energy'],
  turn: ['Your turn', 'day', () => clear ? turnNew(turnAt(pace), pace) : turnAt(pace), '6:42', 'energy'],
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
const set = (el, name, focus) => { $('#live').replaceChildren(el); put('#lname', name); $$('[data-energy]', el).forEach(paint); reword(el); if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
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
mount($('#live'), go); $('#live').addEventListener('click', e => { if (e.target.closest('.pace')) reword($('#live')); });
const choice = (el, name, list, now, f) => { const box = $(el); box.innerHTML = `<b>${name}</b>` + list.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); }; };
let start = 'home'; const again = () => { kept = []; pace = 1; show(start); };
choice('#starts', 'Start from', [['home', 'Home'], ['pace', 'Choose a pace'], ['turn', 'Your turn'], ['headline', 'The Headline'], ['day', 'The main screen'], ['last', 'The last day']], 'home', v => { start = v; again(); });
choice('#time', 'Time', [['nat', 'As played'], ['day', 'Day'], ['night', 'Night']], 'nat', v => { time = v; again(); });
choice('#text', 'Text', [['', 'Normal'], ['huge', 'Largest']], '', v => { text = v; again(); });
choice('#words', 'Words on Choose a pace and Your turn', [['new', 'Suggested'], ['old', 'Approved']], 'new', v => { clear = v === 'new'; again(); });
choice('#rules', 'Rules shown', [['5', 'From Milestone 5'], ['2', 'In Milestone 2']], '5', v => { rules = +v; again(); });
choice('#size', 'Phone', [['', 'Normal'], ['small', 'Small']], '', v => { size = v; again(); });

/* ---------- the pictures ---------- */
const fig = (html, cap) => `<figure class="auto">${html}<figcaption>${cap}</figcaption></figure>`, both = (f, name) => [0, 1].map(n => fig(f(!!n), `${name}, ${n ? 'night' : 'day'}`)).join('');
put('#s-full', both(n => drawHow({}, n), 'From Home, from Milestone 5') + (rules = 2, both(n => drawHow({}, n), 'From Home, in Milestone 2')) + (rules = 5, '') + both(n => drawHow({ game: 1, open: ['energy'] }, n, 'at-energy'), 'During a game, Energy open') + both(n => drawHow({ open: ['steps'] }, n, 'at-steps'), 'Walking trip open'));
put('#s-all', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic'));
rules = 2; put('#s-m2', both(n => drawHow({ game: 1, open: 'all' }, n, 'whole'), 'Every topic, in Milestone 2')); rules = 5;
put('#s-big', both(n => drawHow({ game: 1, open: ['energy'] }, n, 'huge whole'), 'Largest text') + both(n => drawHow({ game: 1, open: ['energy'] }, n, 'small'), 'Small phone'));
put('#s-home', both(n => draw('home', n), 'Home'));
put('#s-game', ['pace', 'turn', 'headline', 'day'].map(id => both(n => draw(id, n), G[id][0])).join(''));
put('#s-back', both(n => drawHow({ game: 1, open: ['energy'] }, n, 'at-energy'), 'Opened from Your turn'));
put('#s-dock', both(n => draw('day', n), 'The main screen'));
put('#s-pace', both(n => draw('pace', n), 'Choose a pace'));
const stay = h => swap(swap(swap(swap(h, '<button aria-pressed="false">Stay</button><button aria-pressed="true">Slip away</button>', '<button aria-pressed="true">Stay</button><button aria-pressed="false">Slip away</button>'), ' stln" hidden', ' stln"'), '<div class="slip">', '<div class="slip" hidden>'), '<button aria-pressed="false">I stayed</button><button aria-pressed="true">I slipped away</button>', '<button aria-pressed="true">I stayed</button><button aria-pressed="false">I slipped away</button>');
const one = (id, html, night) => phone({ id, name: G[id][0], nat: 'day', html: () => html, t: G[id][3] }, { night }), pair = (id, old, now, name) => fig(one(id, old, false), `${name}: approved`) + [0, 1].map(n => fig(one(id, now, !!n), `${name}: suggested, ${n ? 'night' : 'day'}`)).join('');
put('#s-w-pace', pair('pace', PACED, paceNew(PACED, 'isnew'), 'Choose a pace'));
put('#s-w-turn', [['Slip away', x => x, 1], ['Stay', stay, 1], ['Extra mile', x => x, 2]].map(([n, f, k]) => pair('turn', f(turnAt(k)), f(turnNew(turnAt(k), k, 'isnew')), n)).join(''));
put('#wtab', [...OLD.map((o, i) => [`Choose a pace<br>${PACE[i][0]}`, o, PACE[i][1]]), ...[1, 2].flatMap(k => [['Stay', ways({ pace: k }).stay, WAYS[k][0]], ['Slip away', ways({ pace: k }).slip, WAYS[k][1]]].map(([n, o, w]) => [`Your turn<br>${n}, ${k === 1 ? 'Goal' : 'Extra mile'}`, o, w]))].map(([a, o, w]) => `<tr><td><b>${a.replace('<br>', '</b><br>')}</td><td>${o}</td><td><b>${w}</b></td></tr>`).join(''));
put('#s-last', both(n => draw('last', n), 'The Last Headline'));
const CASES = [['Enough left', 4, 2, 1], ['Enough left, on an Easy day', 4, 2, 0], ['One day after today', 3, 1, 1], ['Not enough for every day', 3, 2, 2], ['More than you can use', 5, 2, 0], ['Last day, with energy to spare', 2, 0, 1], ['No energy left', 0, 0, 0]];
const top = d => d ? `Day ${5 - d} of 5` : 'Last day', scene = (left, d, c) => paceNew(withQ(`${nav(top(d), 'home')}${energy(left, d, PACE[c][0])}${ft(dock2, B('Continue', 'turn'))}`), 'isnew');
put('#btab', [...CASES.map(([n, l, d, c]) => [n, box(l, d, c), box(l, d, c, 1)]), ['The mole only, on an Easy day', 'No turn means no sabotage.', 'You can\'t sabotage on an Easy day.']].map(([n, o, w]) => `<tr><td><b>${n}</b></td><td>${o.replace(/<\/?b>/g, '')}</td><td>${o === w ? 'No change' : `<b>${w.replace(/<\/?b>/g, '')}</b>`}</td></tr>`).join(''));
put('#s-w-box', CASES.slice(1).filter(([, l, d, c]) => box(l, d, c) !== box(l, d, c, 1)).flatMap(([n, l, d, c]) => [0, 1].map(k => fig(one('pace', scene(l, d, c), !!k), `${n}, ${k ? 'night' : 'day'}`))).join(''));
$$('.strip').forEach(s => { mount(s, () => {}); s.addEventListener('click', e => { if (e.target.closest('.pace')) reword(s); }); reword(s); });
const fit = () => { $$('.ph.whole').forEach(q => { q.style.height = '780px'; q.style.height = $('.scr', q).scrollHeight + 'px'; }); $$('.at-energy').forEach(q => goTo(q, 'energy')); $$('.at-steps').forEach(q => goTo(q, 'steps')); };
choice('#marks', 'New parts', [['on', 'Marked'], ['off', 'Not marked']], 'on', v => $$('#ways,#dock,#words-new').forEach(s => s.classList.toggle('marks', v === 'on'))); $$('#ways,#dock,#words-new').forEach(s => s.classList.add('marks'));
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' })); clear = true; show('home'); fit(); document.fonts?.ready.then(fit); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 200); });
}
