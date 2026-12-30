// Trust No Sole: every sound, made in code by Claude with the browser's own audio. No samples, nothing to license.
// A sound never knows a role. The four moments call these by name from one fixed list of cues.
const SOUND = (() => {
  const N = (c, d) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); let s = 7; for (let i = 0; i < x.length; i++) { s = (s * 16807) % 2147483647; x[i] = s / 1073741823.5 - 1; } return b; };
  const env = (c, t, a, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
  const osc = (c, o, t, f, d, v, { type = 'sine', to, a = .004 } = {}) => { const s = c.createOscillator(), g = env(c, t, a, d, v); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + a + d); s.connect(g).connect(o); s.start(t); s.stop(t + a + d + .03); return s; };
  const noise = (c, o, t, d, v, { type = 'bandpass', f = 1000, to, q = 1, a = .003 } = {}) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = env(c, t, a, d, v); s.buffer = N(c, a + d + .05); k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (to) k.frequency.exponentialRampToValueAtTime(to, t + a + d); s.connect(k).connect(g).connect(o); s.start(t); return s; };
  const brass = (c, o, t, f, d, v, to) => { const k = c.createBiquadFilter(); k.type = 'lowpass'; k.Q.value = 5; k.frequency.setValueAtTime(260, t); k.frequency.linearRampToValueAtTime(1500, t + .09); k.frequency.linearRampToValueAtTime(420, t + d); k.connect(o); return [0, 5, -6].map(x => osc(c, k, t, f * (1 + x / 1000), d, v, { type: 'sawtooth', a: .02, to })); };
  return {
    tick: (c, o, t, p = 1) => [osc(c, o, t, 1500 * p, .035, .34), osc(c, o, t, 760 * p, .06, .46, { type: 'triangle' })],
    step: (c, o, t, p = 1) => [osc(c, o, t, 150 * p, .09, .5, { to: 60 }), noise(c, o, t, .05, .2, { f: 700 * p })],
    whoosh: (c, o, t) => [noise(c, o, t, .34, .7, { f: 300, to: 2400, q: 1.4, a: .1 })],
    flip: (c, o, t) => [noise(c, o, t, .22, .32, { f: 400, to: 2600, q: 1.2, a: .09 }), osc(c, o, t + .3, 128, .22, .7, { to: 62 }), noise(c, o, t + .3, .06, .35, { f: 1300 })],
    bell: (c, o, t) => [1, 2.01, 2.98, 4.18, 5.43].map((k, i) => osc(c, o, t, 196 * k, 2.2 / (1 + i * .6), .3 / (1 + i * .9))),
    slam: (c, o, t, p = 1) => [osc(c, o, t, 190 * p, .2, .7, { to: 70 }), noise(c, o, t, .09, .4, { f: 1500 }), ...brass(c, o, t, 98 * p, .3, .09)],
    creak: (c, o, t) => [0, .13, .24, .42, .5].map((x, i) => osc(c, o, t + x, 260 + i * 34, .09, .1, { type: 'sawtooth', to: 330 + i * 30 })),
    boom: (c, o, t) => [osc(c, o, t, 120, 1.3, .95, { to: 28 }), noise(c, o, t, 1.2, .8, { type: 'lowpass', f: 2600, to: 90 }), noise(c, o, t, .12, .5, { f: 3200 }), ...[.3, .42, .57, .66, .84].map((x, i) => noise(c, o, t + x, .07, .16, { f: 900 + i * 260, q: 5 }))],
    pop: (c, o, t, p = 1) => [osc(c, o, t, 340 * p, .09, .5, { to: 680 * p })],
    zip: (c, o, t, p = 1) => [noise(c, o, t, .07, .55, { f: 1500 * p, to: 3000 * p, q: 5, a: .02 }), osc(c, o, t + .06, 520 * p, .04, .15, { type: 'triangle' })],
    knot: (c, o, t) => [noise(c, o, t, .1, .35, { f: 2600, to: 900, q: 3 }), osc(c, o, t + .05, 330, .1, .35, { to: 170 }), osc(c, o, t + .16, 660, .2, .2), osc(c, o, t + .24, 990, .3, .16)],
    roll: (c, o, t, d = 2.6) => Array.from({ length: Math.round(d * 19) }, (_, i) => noise(c, o, t + i / 19, .06, .16 + .5 * i / (d * 19), { f: 260 + i * 5, q: 1.200 })),
    arrive: (c, o, t) => [262, 330, 392, 523].flatMap((f, i) => brass(c, o, t + i * .11, f, i === 3 ? .9 : .2, .07)),
    short: (c, o, t) => [[233, .26], [220, .26], [208, .26], [196, .9]].flatMap(([f, d], i) => brass(c, o, t + i * .25, f, d, .08, i === 3 ? 150 : 0)),
    burst: (c, o, t) => [osc(c, o, t, 420, .12, .5, { to: 1300 }), osc(c, o, t + .05, 110, .6, .8, { to: 45 }), noise(c, o, t, .4, .5, { type: 'lowpass', f: 5000, to: 300 }), ...[196, 247, 294, 370].flatMap(f => brass(c, o, t + .1, f, 1.300, .055))],
  };
})();
// One output for all: a little headroom and a limiter, so nothing jumps out of a quiet room.
const soundOut = c => { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = .75; k.threshold.value = -14; k.ratio.value = 8; k.attack.value = .003; g.connect(k).connect(c.destination); return g; };
