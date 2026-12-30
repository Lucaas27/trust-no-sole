const SIZE_KB = 18;
// Blind guilt test: average suspicion out of 10, from AI reviewers who saw no names.
const BLIND = { avg: { stan: 6.4, duchess: 6, bramble: 4.8, otto: 4.6, magda: 4.4, rufus: 3, juno: 2.8, pip: 2.4 }, html(fc) {
  return `<p><b>Magda doesn't any more.</b> In five rounds, 24 AI reviewers saw the shoes without names and picked a traitor. Nobody picked Magda.</p><p><b>It isn't perfectly even.</b> In the last round Stan and Duchess got two picks each and Otto one. Average suspicion out of 10:</p><div class="bars">${Object.entries(this.avg).map(([id, n]) => `<div>${fc(id)}<span>${CAST[id].name}</span><i style="width:${n * 10}%"></i><span>${n}</span></div>`).join('')}</div><p>Eyebrows were the main cause: the shoes that had them at rest were picked most often. So now nobody has eyebrows until they react. Duchess also went from a sharp high heel to a fluffy mule. After the last round I gave Stan wider, level eyes, and that change hasn't been tested.</p>`; } };
{
const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fc = (id, m) => `<span class="fc">${face(id, m)}</span>`;
const ABOUT = {
  bramble: 'Stubborn and loyal. Picks a suspect on day one and never lets go.', pip: 'Panics. Sounds guilty even when innocent, every single game.',
  otto: 'Trusts everybody. Being suspicious takes real effort.', magda: 'Lives for gossip. Shock is a favourite feeling, and the pearls are for clutching.',
  rufus: 'A sneaker who has never sneaked. Painfully honest, and tired of the joke.', juno: 'Acts first. Rolls off alone and changes direction halfway.',
  stan: 'A wooden face in every sense. Slow, dry, and walks further than anyone.', duchess: 'Pampered, and above all this. Utter shock is one raised eyebrow.' };
const SAYS = { shocked: 'What?!', suspicious: 'Hmm.', laughing: 'Nice try.', nervous: 'Why are you looking at me?', smug: 'I knew it.', innocent: 'Who, me?' };

$('logo').innerHTML = logo();
$('road').innerHTML = scene(false, { w: 1200 }) + `<div class="line">${['stan', 'magda', 'bramble', 'juno', 'duchess', 'pip', 'otto', 'rufus'].map(id => `<div>${shoe(id)}</div>`).join('')}</div>`;

$('cast').innerHTML = NAMES.map(id => `<article class="who"><h3>${CAST[id].name}</h3><small>${CAST[id].kind}</small><button class="big go" data-id="${id}" aria-label="${CAST[id].name}, walking. Tap for the walk">${shoe(id)}</button><p class="say" aria-live="polite"></p><p>${ABOUT[id]}</p><div class="faces">${MOODS6.map(m => `<button data-m="${m}" aria-pressed="false" aria-label="${CAST[id].name}, ${m}"><i>${face(id, m)}</i></button>`).join('')}</div></article>`).join('');
$('cast').querySelectorAll('.who').forEach(w => { const b = w.querySelector('.big'), id = b.dataset.id, say = w.querySelector('.say'), all = w.querySelectorAll('[data-m]');
  const set = m => { all.forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m)); b.classList.toggle('go', !m); b.innerHTML = shoe(id, m || 'neutral', { cls: m ? 'react' : '' }); say.textContent = m ? `${m[0].toUpperCase() + m.slice(1)}: “${SAYS[m]}”` : ''; };
  all.forEach(x => x.onclick = () => set(x.getAttribute('aria-pressed') === 'true' ? '' : x.dataset.m)); b.onclick = () => set(''); });

const SIX = [['rufus', 'Lena'], ['stan', 'Sam'], ['bramble', 'Bramble'], ['pip', 'Pip'], ['otto', 'Otto'], ['magda', 'Magda']];
$('day').innerHTML = `<div class="hd"><span>Day 2 of 5</span><span>Headline 9:00 pm</span></div><div class="km d">1,160 km</div><div style="padding:0 22px;font-weight:700">to Rome</div><div class="sc">${scene()}<div class="wk go">${SIX.map(([id]) => `<div>${shoe(id)}</div>`).join('')}</div></div><div class="low"><div class="goal">Today's goal <span>Hidden. Only you can open it</span></div><button class="btn" style="width:100%" tabindex="-1">Choose your turn</button></div>`;
const T = [['rufus', 'Lena', 'I stayed', ['pip:nervous', 'magda:suspicious']], ['stan', 'Sam', 'I stayed', ['otto:innocent']], ['bramble', 'Bramble', 'I think it\'s Pip', ['pip:shocked', 'magda:laughing', 'stan:smug']], ['pip', 'Pip', 'I stayed', ['bramble:suspicious', 'otto:laughing']], ['otto', 'Otto', 'I trust Lena', ['rufus:innocent']], ['magda', 'Magda', 'I stayed', ['bramble:smug', 'pip:nervous', 'rufus:suspicious']]];
$('talk').innerHTML = `<div style="padding:26px 18px 0"><div class="d" style="font-size:24px">Table Talk, day 2</div><div style="margin-top:6px">Two of you lied. React to anything.</div><div class="rows">${T.map(([id, n, t, r]) => `<div class="row">${fc(id)}<div><b>${n}</b><small>${t}</small></div><div class="rx">${r.map(q => fc(...q.split(':'))).join('')}</div></div>`).join('')}</div></div><div class="low"><button class="btn" style="width:100%" tabindex="-1">Say something</button></div>`;

// Portraits, before and after, then at every size the game uses.
const OLD = { bramble: [42, 66, 166], pip: [40, 54, 154], otto: [56, 62, 154], magda: [46, 66, 166], rufus: [40, 66, 168], juno: [44, 50, 166], stan: [68, 64, 146], duchess: [64, 66, 156] };
$('ports').innerHTML = `<div class="ba">${NAMES.map(id => `<div><span class="fc" style="background:var(--lil)">${face(id, 'neutral', { box: `${OLD[id][0]} ${OLD[id][1]} ${OLD[id][2]} ${OLD[id][2]}` })}</span><small>Before</small>${fc(id)}<small>Now</small>${CAST[id].name}</div>`).join('')}</div><div class="sz">${[[60, 'Choosing a shoe', 'neutral'], [44, 'Beside a name', 'neutral'], [40, 'Reactions', 0]].map(([w, t, m]) => `<div><b>${t}, ${w} pixels</b>${NAMES.map((id, i) => `<span class="fc" style="width:${w}px">${face(id, m || MOODS6[i % 6])}</span>`).join('')}</div>`).join('')}</div>`;
$('blind').innerHTML = BLIND.html(fc);

// The unmasking. Suspense first, and it's the same for everybody.
let who = 'magda', t1, t2;
function play(anim = true) {
  clearTimeout(t1); clearTimeout(t2); const u = $('um'), c = CAST[who]; anim = anim && !still;
  const end = () => { u.innerHTML = `<div class="rays"></div><div class="st">${unmask(who)}</div><div class="tx"><b class="d">It was ${c.name}</b><span>The group reached Rome and named the mole.</span></div>`; const s = u.querySelector('.unmask'); s.style.setProperty('--rx', c.rim[0] + 24 + 'px'); s.style.setProperty('--ry', c.rim[1] + 130 + 'px'); void u.offsetWidth; u.className = 'ph um s2' + (anim ? ' mv' : ''); };
  if (!anim) return end();
  u.className = 'ph um s1'; u.innerHTML = `<div class="rays"></div><div class="st"><svg viewBox="-24 -130 288 356" aria-hidden="true">${shoe(who, 'innocent', { inner: true })}</svg></div><div class="tx"><b class="d">It was…</b><span>&nbsp;</span></div>`;
  t1 = setTimeout(end, 1450);
}
$('pick').innerHTML = NAMES.map(id => `<button data-id="${id}" aria-pressed="${id === who}" aria-label="${CAST[id].name}">${fc(id)}</button>`).join('');
$('pick').querySelectorAll('button').forEach(b => b.onclick = () => { who = b.dataset.id; $('pick').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); play(); });
$('play').onclick = () => play(); play(false);

let mole = false;
function role() {
  $('role').innerHTML = `<div class="flip"><div class="in"><div class="fa f">${shoe('rufus')}</div><div class="fa k">${roleSole(mole)}<div class="txt"><b class="d">${mole ? 'You are the mole' : 'You are innocent'}</b>${mole ? 'Stop the group. Don\'t get named.' : 'Reach Rome. Find the mole.'}</div></div></div><button class="grab" aria-label="Turn your shoe over. Hold, or press Enter"></button></div><div class="ask"><b class="d">Turn your shoe over</b>Hold. Check nobody is looking</div>`;
  const f = $('role').querySelector('.flip'), g = f.querySelector('.grab'); let t; const off = () => { clearTimeout(t); f.classList.remove('on'); };
  g.onpointerdown = e => { e.preventDefault(); t = setTimeout(() => f.classList.add('on'), 300); }; g.onpointerup = g.onpointerleave = g.onpointercancel = g.onblur = off; g.oncontextmenu = e => e.preventDefault();
  g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('on'); } };
}
role(); $('ver').onclick = () => { mole = !mole; $('ver').setAttribute('aria-pressed', mole); $('ver').textContent = mole ? 'Show the innocent version' : 'Show the mole\'s version'; role(); };
$('far').innerHTML = [0, 1].map(m => `<div>${roleSole(m)}</div>`).join('');
$('pr').innerHTML = NAMES.map(id => `<div>${print(id)}${CAST[id].name}</div>`).join('');

$('l1').innerHTML = logo(); $('l2').innerHTML = logo({ ink: '#fff' });
const COL = ['#1f9d55', '#fff', '#2563eb', '#111', '#e11d48', null, '#0ea5e9', '#7c3aed', '#f5f5f5', '#f59e0b', '#334155', '#fff'];
$('ic').innerHTML = [['The mole. Approved', iconMole, 'A face people remember, and it tells the joke: something is in your shoe. It has more detail, so it relies on the nose and eyes when tiny.'], ['The footprint', icon, 'Bolder and simpler, and it survives in one colour best. But it says less about the game, and footprints are common on walking apps.']].map(([t, f, p]) => `<div><h3>${t}</h3><div class="vs">${[['light', 'Normal'], ['dark', 'Dark'], ['tint', 'Tinted'], ['mono', 'Android']].map(([v, l]) => `<div><div class="app" ${v === 'mono' ? 'style="background:#E9DFFC;color:#4B2A63"' : ''}>${f(v)}</div><small>${l}</small></div>`).join('')}</div><p>${p}</p><div class="hs" role="img" aria-label="On a home screen, among other apps">${COL.map(c => c ? `<i style="--c:${c}"></i>` : `<div class="app">${f()}</div>`).join('')}</div></div>`).join('');
$('kb').textContent = `All eight, with every reaction, take about ${SIZE_KB} KB before compression.`;
}
