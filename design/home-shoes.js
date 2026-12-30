// The six shoes on Home. A mock-up waiting for approval, no app code. The approved screens aren't changed.
{
const $ = s => document.querySelector(s), put = (s, h) => { $(s).innerHTML = h; };
// The same six as in How to play: you and five bots. All in the plain, neutral mood, so nobody looks guilty.
// [shoe, across, up, place in a single row]. Across and up are in shoe widths. The back three come first, so the front three overlap them.
const SIX = [['bramble', -.58, .45, -1.5], ['pip', .02, .45, .5], ['magda', .58, .45, 2.5], ['otto', .03, -.04, -.5], ['rufus', -.6, -.04, -2.5], ['juno', .6, -.04, 1.5]];
const crew = n => `<div class="crew" aria-hidden="true"><div class="bg">${place('calais', { night: n })}</div><div class="g6">${SIX.map(([id, x, y, i]) => `<div style="--x:${x};--y:${y};--i:${i}">${shoe(id)}</div>`).join('')}</div></div>`;
// The approved Home of milestone m, with the picture in place of the empty strip at its end.
const END = '<div style="height:26px;flex:none"></div>';
const home = (n, m) => { const h = homeAt(n, m); if (!h.endsWith(END)) throw Error('Home has changed'); return h.slice(0, -END.length) + crew(n); };
const draw = (n, m, cls = '') => phone({ id: 'home', name: 'Home', nat: 'day', html: () => home(n, m), t: '6:20' }, { night: n, cls });
const fig = (n, m, cls, cap) => `<figure class="${cls.includes('large') ? 'lg' : ''}">${draw(n, m, cls)}<figcaption>${cap}</figcaption></figure>`, both = (m, cls, cap) => fig(false, m, cls, `${cap}, day`) + fig(true, m, cls, `${cap}, night`);
const V = { m: '2', t: '', x: '', z: '' }, show = () => put('#live', draw(!!V.t, +V.m, `${V.x} ${V.z}`.trim()));
const choice = (el, k, name, list) => { const box = $(el); box.innerHTML = `<b>${name}</b>` + list.map(([v, l]) => `<button class="c" data-v="${v}" aria-pressed="${v === V[k]}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; box.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); V[k] = b.dataset.v; show(); }; };
choice('#v-m', 'm', 'Home in', [['2', 'Milestone 2'], ['4', '4'], ['5', '5'], ['6', '6']]);
choice('#v-t', 't', 'Time', [['', 'Day'], ['1', 'Night']]);
choice('#v-x', 'x', 'Text', [['', 'Normal'], ['huge', 'Largest']]);
choice('#v-z', 'z', 'Phone', [['', 'Normal'], ['small', 'Small'], ['large', 'Large']]);
show();
put('#s-size', both(2, '', 'Normal phone') + both(2, 'small', 'Small phone') + both(2, 'large', 'Large phone'));
put('#s-text', both(2, 'huge', 'Normal phone') + both(2, 'huge small', 'Small phone') + both(2, 'huge large', 'Large phone'));
put('#s-later', [[4, 'Postcards'], [5, 'Five-day trip'], [6, 'Trip with friends']].map(([m, x]) => both(m, '', `Milestone ${m}: ${x}`)).join(''));
put('#s-later2', [4, 5, 6].map(m => fig(false, m, 'small', `Milestone ${m}, small phone`) + fig(false, m, 'large', `Milestone ${m}, large phone`)).join(''));
put('#lg', logo({ ink: '#2A1238', sole: '#E3A867' }));
}
