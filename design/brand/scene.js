// The country between here and Rome. One drawing, coloured by the clock.
function scene(night = false, { cls = '', w = 400 } = {}) {
  const c = night ? { sky: '#2A1238', far: '#3A1D4D', mid: '#4B2A63', near: '#5D3A86', road: '#7A56A8', bit: '#CDB6F5', sun: '#FFF3E0' } : { sky: '#CDB6F5', far: '#BDA1EE', mid: '#A888E2', near: '#9270D2', road: '#FFFFFF', bit: '#FFFFFF', sun: '#FFF3E0' };
  const hill = (x, y, s, f) => `<path d="M${x - 70 * s} ${y + 200}V${y + 70 * s}C${x - 70 * s} ${y + 20 * s} ${x - 40 * s} ${y} ${x} ${y}S${x + 74 * s} ${y + 24 * s} ${x + 70 * s} ${y + 70 * s}V${y + 200}Z" fill="${f}"/>`;
  let o = ''; for (let x = 0; x < w; x += 400) o += `<g transform="translate(${x} 0)">${hill(60, 92, 1.1, c.far)}${hill(205, 70, .9, c.far)}${hill(345, 104, 1.2, c.far)}${x + 400 < w ? "" : `<g fill="${c.bit}"><path d="M176 70H234V44Q234 40 230 40H180Q176 40 176 44Z"/><g fill="${c.far}">${[182, 195, 208, 221].map(k => `<path d="M${k} 66V54a4.500 4.500 0 0 1 9 0V66Z"/>`).join('')}</g></g>`}${hill(0, 138, 1, c.mid)}${hill(140, 126, 1.15, c.mid)}${hill(290, 142, 1.1, c.mid)}${hill(400, 138, 1, c.mid)}<path d="M112 128h20v-26l-10 -14l-10 14z" fill="${c.bit}"/></g>`;
  // The nearest hills go on last, or each stretch covers the one before.
  for (let x = 0; x < w; x += 400) o += `<path transform="translate(${x} 0)" d="M0 206Q100 182 200 200T401 206V300H0Z" fill="${c.near}"/>`;
  return `<svg viewBox="0 0 ${w} 300" preserveAspectRatio="xMidYMax slice" class="${cls}" aria-hidden="true"><rect width="${w}" height="300" fill="${c.sky}"/><circle cx="${w * .78}" cy="42" r="22" fill="${c.sun}"/>${night ? `<circle cx="${w * .78 + 9}" cy="37" r="19" fill="${c.sky}"/>` : ''}${o}<rect y="248" width="${w}" height="52" fill="${c.road}"/></svg>`;
}
