// The drawings. Runs in Chrome (see make.mjs), which turns every shape into a plain path with a slightly rough edge, as if cut in wood.
// Colours are names (fill="terra"); the app's style.css decides what they look like in light and dark.
const g = (x, y, r, s, inner) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;
const p = (d, fill, stroke, w = 2) => `<path d="${d}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;
const c = (x, y, r, fill, stroke, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;
const e = (x, y, rx, ry, fill, stroke, w = 2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;

const hop = (() => { let o = ''; for (let row = 5; row >= 0; row--) { const y = row * 8, n = [2, 3, 3, 3, 2, 1][row]; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 9; o += p(`M${x - 7} ${y}q-1 14 7 19q8-5 7-19z`, (i + row) % 2 ? 'hop1' : 'hop2', 'hopline', 1.3); } } return p('M0-9V2', '', 'hopline', 2.4) + o; })();
const leaf = (f) => p('M0 0C-10-4-26-4-32 8C-22 10-20 14-22 22C-34 22-38 34-34 46C-24 42-16 42-10 46C-10 58-4 66 0 72C4 66 10 58 10 46C16 42 24 42 34 46C38 34 34 22 22 22C20 14 22 10 32 8C26-4 10-4 0 0z', f) + p('M0 2V64M0 22L-24 12M0 22L24 12M0 40L-26 38M0 40L26 38', '', 'bg', 2);
const barley = (f, n = 7) => { let o = p('M0 0Q4 60 0 130', '', f, 3); for (let i = 0; i < n; i++) { const y = i * 11; for (const d of [-1, 1]) o += p(`M0 ${y + 14}q${d * 13}-5 ${d * 11}-20q${-d * 12} 4 ${-d * 11} 20z`, f, 'sky', 1) + p(`M${d * 11} ${y - 5}l${d * 9}-24`, '', f, 1.3); } return o; };
const dom = p('M6 190V88l5-5V58l6-6L28 2l11 50l6 6v25l5 5v14l15-22l15 22V88l5-5V58l6-6l11-50l11 50l6 6v25l5 5v102z', 'dom') + p('M28 24v22M23 60v18M33 60v18M102 24v22M97 60v18M107 60v18M17 96v80M39 96v80M91 96v80M113 96v80M28 92v84M102 92v84M54 126v50M76 126v50', '', 'domcut', 2.4) + c(65, 118, 7, '', 'domcut', 2.4) + p('M58 190v-30q7-14 14 0v30M65 150v40', '', 'domcut', 2.4);
const flower = (f) => [...Array(8)].map((_, i) => `<g transform="rotate(${i * 45})">${p('M0-5Q-9-16 0-25Q9-16 0-5z', f)}</g>`).join('') + c(0, 0, 6.5, 'must') + c(0, 0, 2.4, 'dark');
const sprig = (() => { let o = p('M0 0Q6-34 0-70', '', 'ink', 3); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) o += p(`M2 ${-8 - i * 13}q${d * 15}-3 ${d * 19}-16q${-d * 16} 0 ${-d * 19} 16z`, 'ink'); return o; })();
const blatt = (f) => p('M0 0Q26-26 62 0Q26 26 0 0z', f) + p('M6 0H54M18 0l9-9M18 0l9 9M32 0l8-7M32 0l8 7', '', 'cream', 1.8);
const arch = 'M40 318V150Q40 24 195 24T350 150V318z'.replace('T350 150', 'Q350 24 350 150');

const DRAW = {
  scene: [390, 346, p(arch, 'sky') + c(195, 138, 82, 'disc') + [...Array(13)].map((_, i) => { const a = Math.PI + i * Math.PI / 12; return p(`M${195 + 92 * Math.cos(a)} ${138 + 92 * Math.sin(a)}L${195 + 112 * Math.cos(a)} ${138 + 112 * Math.sin(a)}`, '', 'disc', 3); }).join('')
    + `<g transform="translate(122 76) scale(1.12 1.15)">${dom}</g>` + p('M40 290Q120 270 195 288Q270 306 350 284V318H40z', 'river') + p('M60 300q12-7 24 0q12 7 24 0M160 304q12-7 24 0q12 7 24 0M262 300q12-7 24 0q12 7 24 0', '', 'cream', 2.6)
    + g(62, 168, -6, .98, barley('terra')) + g(86, 196, 5, .8, barley('brick')) + g(330, 168, 6, .98, barley('terra')) + g(306, 196, -5, .8, barley('brick')) + p(arch, '', 'line', 6)
    + g(46, 316, -40, .9, sprig) + g(344, 316, 40, .9, sprig) + g(44, 316, 0, .95, flower('terra')) + g(346, 316, 0, .95, flower('terra')) + g(40, 66, 0, .8, flower('plum')) + g(350, 66, 0, .8, flower('plum')) + g(40, 108, 180, .5, sprig) + g(350, 108, 180, .5, sprig)],
  vine: [390, 24, p('M-5 14Q90-4 195 10Q300 22 395 6', '', 'ink', 3.5)],
  hop: [46, 78, g(23, 14, 0, .95, hop)],
  leaf: [34, 34, g(17, 4, 0, .36, leaf('ink'))],
  garland: [390, 80, p('M-4 16Q96 34 196 16Q296-2 396 16', '', 'ink', 3.5) + [28, 104, 182, 260, 338].map((x, i) => g(x, 18, i % 2 ? 12 : -14, .5, leaf(i % 2 ? 'ink' : 'leaf2')) + g(x + 36, 22, 0, .78, hop)).join('')],
  flower: [52, 52, g(26, 26, 0, 1, flower('terra'))],
  flower2: [52, 52, g(26, 26, 0, 1, flower('plum'))],
  flower3: [52, 52, g(26, 26, 0, 1, flower('straw'))],
  gnome: [92, 128, g(0, 6, 0, 1, p('M14 120Q8 74 46 72Q84 74 78 120z', 'ink') + c(46, 58, 19, 'skin') + p('M24 62q-4 42 22 50q26-8 22-50q-8 9-14 5q-8-5-16 0q-7 4-14-5z', 'cream') + p('M19 50Q26 22 50-4Q72 22 74 50Q46 38 19 50z', 'terra') + p('M31 38l8-16M46 36V12M60 38l-7-18', '', 'straw', 2) + c(39, 56, 2.4, 'dark') + c(53, 56, 2.4, 'dark') + c(46, 63, 4.5, 'terra') + p('M36 84v24M46 96v20M56 84v24', '', 'beard', 2))],
  cap: [74, 74, p([...Array(42)].map((_, i) => { const a = i / 42 * Math.PI * 2, r = i % 2 ? 34 : 30; return `${i ? 'L' : 'M'}${37 + r * Math.cos(a)} ${37 + r * Math.sin(a)}`; }).join('') + 'z', 'now') + c(37, 37, 23, '', 'cream', 1.4)],
  der: [24, 24, c(12, 12, 9, 'now')], die: [24, 24, p('M12 2L22 21H2z', 'now')], das: [24, 24, p('M3 3H21V21H3z', 'now')],
  sound: [28, 28, p('M3 10H9L16 4V24L9 18H3z', 'now') + p('M20 10Q23 14 20 18M23 6Q29 14 23 22', '', 'now', 2.2)],
  back: [28, 28, p('M17 5L8 14L17 23', '', 'now', 3.2)], ok: [28, 28, p('M4 15L11 22L24 6', '', 'now', 4)], no: [28, 28, p('M6 6L22 22M22 6L6 22', '', 'now', 4)], close: [28, 28, p('M6 6L22 22M22 6L6 22', '', 'now', 2.6)],
  // Pictures for words, all 200 × 150
  apple: [260, 200, g(-10, 0, 0, 1, p('M270-6Q220 40 180 48Q120 60 60 40', '', 'twig', 9) + p('M180 48q4 18 0 30', '', 'twig', 5) + [[100, 46, 150], [138, 52, 20], [222, 36, 165], [84, 42, 60]].map(([x, y, r], i) => g(x, y, r, 1, blatt(i % 2 ? 'leaf2' : 'ink'))).join('') + g(-10, -6, 0, 1, p('M190 92C170 76 128 84 128 130C128 170 156 200 174 200C181 200 184 197 190 197C196 197 199 200 206 200C224 200 252 170 252 130C252 84 210 76 190 92z', 'terra') + p('M146 110q-8 20-1 44M158 104q-9 26 0 58', '', 'peach', 3) + p('M232 128q3 28-14 52M222 120q4 28-10 50', '', 'dterra', 2.4)) + g(60, 40, 0, .6, [0, 1, 2, 3, 4].map((i) => `<g transform="rotate(${i * 72})">${p('M0-4Q-16-20 0-34Q16-20 0-4z', 'petal', 'terra', 2)}</g>`).join('') + c(0, 0, 8, 'must')))],
  house: [200, 150, p('M16 146V62L44 26L72 62V146z', 'terra') + p('M72 146V44H80V34H90V24H110V34H120V44H128V146z', 'must') + p('M128 146V58L156 18L184 58V146z', 'ink') + p('M28 76h10v14h-10zM50 76h10v14h-10zM28 102h10v14h-10zM50 102h10v14h-10zM86 60h10v14h-10zM104 60h10v14h-10zM86 84h10v14h-10zM104 84h10v14h-10zM140 70h10v14h-10zM162 70h10v14h-10zM140 96h10v14h-10zM162 96h10v14h-10z', 'cream') + p('M38 146V126h13V146zM92 146V116q8-10 16 0V146zM150 146V122h13V146z', 'dark') + p('M6 147H194', '', 'line', 4)],
  book: [200, 150, p('M100 44Q62 22 18 34V124Q62 112 100 134Q138 112 182 124V34Q138 22 100 44z', 'terra') + p('M100 40Q66 20 28 30V112Q66 102 100 124Q134 102 172 112V30Q134 20 100 40z', 'cream') + p('M100 42V122', '', 'line', 3) + p('M40 46Q66 40 88 52M40 62Q66 56 88 68M40 78Q66 72 88 84M40 94Q66 88 88 100M112 52Q134 40 160 46M112 68Q134 56 160 62M112 84Q134 72 160 78', '', 'line', 2) + g(136, 98, 0, .5, flower('terra'))],
  cup: [200, 150, e(96, 132, 70, 11, 'ink') + p('M44 58H148Q148 126 112 130H80Q44 126 44 58z', 'terra') + p('M146 70Q178 66 174 90Q170 112 138 108', '', 'terra', 8) + e(96, 58, 52, 11, 'cream') + e(96, 59, 43, 8, 'dark') + p('M54 88Q96 100 142 88', '', 'straw', 3) + p('M62 100l6 6l6-6l6 6l6-6l6 6l6-6l6 6l6-6l6 6l6-6l6 6', '', 'straw', 2.4) + p('M76 40q-10-12 0-20q8-8 0-16M98 40q-10-12 0-20q8-8 0-16M120 40q-10-12 0-20q8-8 0-16', '', 'line', 2.4)],
  bread: [200, 150, p('M20 96Q14 46 66 42H138Q186 46 180 96Q178 124 150 124H50Q22 124 20 96z', 'must') + p('M58 56Q74 74 62 104M92 52Q110 74 96 108M126 52Q146 74 130 106', '', 'cream', 6) + p('M30 96Q26 60 60 54M36 112Q52 118 76 117', '', 'dterra', 2.4) + p('M6 128H194', '', 'twig', 7)],
  beer: [200, 150, p('M76 30H124L120 136H80z', 'must') + p('M72 34Q66 18 82 16Q88 4 101 11Q114 3 120 15Q136 18 128 34Q122 46 112 38Q104 50 94 40Q82 48 72 34z', 'cream') + p('M90 56V122M110 62V118', '', 'disc', 3) + c(100, 78, 2.6, 'disc') + c(97, 98, 2.2, 'disc') + c(103, 112, 2, 'disc') + e(100, 138, 44, 8, 'cream', 'line', 2.4) + g(34, 66, -20, .55, barley('terra', 5)) + g(166, 66, 20, .55, barley('terra', 5))],
  milk: [200, 150, p('M84 18H116V40Q132 54 132 72V136H68V72Q68 54 84 40z', 'cream', 'line', 3) + p('M80 10H120V24H80z', 'terra') + p('M70 88H130V120H70z', 'ink') + p('M84 98q4-8 10 0q6 8 12 0q6-8 12 0M84 110q4-8 10 0q6 8 12 0q6-8 12 0', '', 'cream', 2.2) + p('M38 138H162', '', 'line', 4) + g(40, 116, 0, .62, flower('plum')) + g(160, 116, 0, .62, flower('terra'))],
  dog: [200, 150, p('M52 84Q56 64 84 66L128 68Q146 40 160 42L190 62Q188 74 170 74Q160 82 154 92V138H142L138 104Q110 112 84 104L78 138H64L66 104Q54 98 52 84z', 'brick') + p('M56 82Q34 76 30 46', '', 'brick', 8) + p('M150 44Q136 50 138 74Q150 76 156 58z', 'dterra') + c(167, 56, 2.6, 'cream') + c(189, 63, 4, 'tyre') + p('M138 88Q146 94 156 88', '', 'straw', 5) + p('M76 78Q92 74 104 78M84 88Q100 84 114 88', '', 'straw', 2.2) + p('M14 140H186', '', 'line', 4)],
  cat: [200, 150, p('M70 138Q62 86 90 60H118Q142 88 132 138z', 'plum') + p('M130 132Q172 134 164 98Q160 84 150 92', '', 'plum', 8) + p('M78 34L82 8L97 22H110L125 8L129 34Q134 66 104 68Q73 66 78 34z', 'plum') + c(94, 40, 3.2, 'straw') + c(114, 40, 3.2, 'straw') + p('M100 50H108L104 55z', 'cream') + p('M90 52L66 46M90 57L66 60M118 52L142 46M118 57L142 60', '', 'line', 1.6) + p('M92 90V134M104 94V134M116 90V134', '', 'cream', 2) + p('M30 140H176', '', 'line', 4)],
  car: [200, 150, p('M14 110V86Q16 76 40 74L62 48Q66 42 76 42H120Q130 42 136 50L152 74Q184 76 186 92V110z', 'ink') + p('M72 52H94V74H56zM102 52H120L136 74H102z', 'cream') + c(54, 112, 18, 'tyre') + c(150, 112, 18, 'tyre') + c(54, 112, 7, 'straw') + c(150, 112, 7, 'straw') + p('M22 92H180', '', 'straw', 2.4) + c(180, 86, 5, 'straw') + p('M6 131H194', '', 'line', 4)],
  sun: [200, 150, [...Array(16)].map((_, i) => `<g transform="translate(100 75) rotate(${i * 22.5})">${p(i % 2 ? 'M0-44L5-58L0-66L-5-58z' : 'M-7-42L0-72L7-42z', i % 2 ? 'terra' : 'must')}</g>`).join('') + c(100, 75, 36, 'must') + c(88, 68, 3, 'dark') + c(112, 68, 3, 'dark') + p('M84 82Q100 98 116 82', '', 'dark', 3) + c(78, 80, 5, 'terra') + c(122, 80, 5, 'terra')],
  letter: [200, 150, p('M24 34H176V126H24z', 'cream', 'line', 3.5) + p('M24 34L100 92L176 34', '', 'line', 3.5) + p('M26 124L80 76M174 124L120 76', '', 'line', 2.4) + c(100, 92, 14, 'terra') + g(100, 92, 0, .4, flower('straw'))],
  table: [200, 150, p('M14 60H186V76H14z', 'twig') + p('M34 76H48L44 138H34zM152 76H166V138H156z', 'twig') + p('M58 60V70H142V60z', 'terra') + p('M62 70l8 12l8-12l8 12l8-12l8 12l8-12l8 12l8-12l8 12l8-12', 'terra') + g(84, 30, 0, .5, p('M-16 0H16L12 56H-12z', 'ink')) + g(84, 18, 0, .6, flower('plum')) + p('M110 40H126L124 60H112z', 'must') + p('M109 40Q118 30 127 40z', 'cream') + p('M6 139H194', '', 'line', 4)],
  bed: [200, 150, p('M14 138V30H28V138zM172 138V62H186V138z', 'twig') + p('M28 84H172V112H28z', 'twig') + p('M30 62Q52 50 74 64V86H30z', 'cream', 'line', 2.4) + p('M66 84Q70 62 100 62H172V98H66z', 'terra') + g(96, 80, 0, .5, flower('straw')) + g(126, 80, 0, .5, flower('straw')) + g(154, 80, 0, .5, flower('straw')) + p('M6 139H194', '', 'line', 4)],
};
const ICON = '<rect width="512" height="512" fill="#E7B75A"/>';

// Smooth noise, the same every time.
const hash = (x, y, k) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
const noise = (x, y, k) => { const ix = Math.floor(x), iy = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - ix), v = s(y - iy), m = (a, b, t) => a + (b - a) * t; return m(m(hash(ix, iy, k), hash(ix + 1, iy, k), u), m(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), u), v); };
const shake = (x, y, a) => [x + a * (noise(x * .09, y * .09, 1) + .6 * noise(x * .24, y * .24, 2)), y + a * (noise(x * .09, y * .09, 3) + .6 * noise(x * .24, y * .24, 4))];

/** One drawing as rough paths. */
function rough([w, h, inner]) {
  const host = document.createElement('div'); host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`; document.body.append(host);
  const svg = host.firstChild, amp = w < 60 ? .5 : 1.25, n = (v) => String(+v.toFixed(1)).replace(/^(-?)0\./, '$1.'); let out = '';
  for (const el of [...svg.querySelectorAll('path,circle,ellipse')]) {
    const m = el.getCTM(), scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), a = (k) => +el.getAttribute(k);
    const rx = a('rx') || a('r'), ry = a('ry') || a('r');
    const whole = el.tagName === 'path' ? el.getAttribute('d') : `M${a('cx') - rx} ${a('cy')}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
    let d = '';
    for (const part of whole.split(/(?=M)/)) {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'path'); t.setAttribute('d', part); el.parentNode.append(t);
      const len = t.getTotalLength(), count = Math.max(Math.round(len * scale / (w < 60 ? 2 : 3.6)), len * scale < 8 ? 6 : 4), shut = /z\s*$/i.test(part); let lx, ly;
      // corners are kept: every command's end point is a sample too
      const at = new Set([...Array(count + 1)].map((_, i) => i / count * len)); const cmds = part.match(/[a-zA-Z][^a-zA-Z]*/g);
      for (let i = 1; i < cmds.length; i++) { t.setAttribute('d', cmds.slice(0, i + 1).filter((x) => !/z/i.test(x)).join('')); at.add(Math.min(t.getTotalLength(), len)); }
      t.setAttribute('d', part);
      const pts = [...at].sort((p1, p2) => p1 - p2).filter((v, i, all) => !i || (v - all[i - 1]) * scale > .7);
      pts.forEach((l, i) => { const q = t.getPointAtLength(l), [x, y] = shake(m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f, amp); if (!i) { lx = +x.toFixed(1); ly = +y.toFixed(1); d += `M${n(lx)} ${n(ly)}l`; } else { const dx = +(x - lx).toFixed(1), dy = +(y - ly).toFixed(1); lx += dx; ly += dy; const b = n(dy); d += `${/[l ]$/.test(d) || dx < 0 ? '' : ' '}${n(dx)}${dy < 0 ? '' : ' '}${b}`; } });
      if (shut) d += 'z'; t.remove();
    }
    const f = el.getAttribute('fill'), s = el.getAttribute('stroke');
    out += `<path class="${[f !== 'none' ? `f-${f}` : 'f0', s ? `s-${s}` : ''].filter(Boolean).join(' ')}"${s ? ` stroke-width="${n(a('stroke-width') * scale)}"` : ''} d="${d}"/>`;
  }
  host.remove();
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${out}</svg>`;
}
