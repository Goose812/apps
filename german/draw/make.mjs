// Makes docs/german/art.js, the paper and wood pictures and the icons from kit.js. Run after changing a drawing: node german/draw/make.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { open } from '../../tests/browser.mjs';
const here = (f) => new URL(f, import.meta.url), out = (f) => new URL(`../../docs/german/${f}`, import.meta.url);
const b = await open();
try {
  await b.goto('german/version.json');
  await b.js('document.body.innerHTML="";document.body.style.margin=0;0');
  await b.js(`${readFileSync(here('kit.js'), 'utf8')};window.art=Object.fromEntries(Object.entries(DRAW).map(([k,v])=>[k,rough(v)]));0`);
  const art = await b.js('window.art');
  writeFileSync(out('art.js'), `// Made by german/draw/make.mjs from german/draw/kit.js. Don't edit here.\nexport const art = ${JSON.stringify(art, null, 1)};\n`);
  for (const [k, v] of Object.entries(art)) process.stdout.write(`${k} ${Math.round(v.length / 102.4) / 10}k  `);

  // Backgrounds: small pictures that repeat without a seam.
  const shot = async (file, w, h, html, scale = 2, format = 'webp') => {
    await b.size(w, h, scale); await b.js(`document.body.innerHTML=${JSON.stringify(html)};document.documentElement.style.background='none';0`); await b.sleep(400);
    writeFileSync(out(file), Buffer.from((await b.cdp('Page.captureScreenshot', { format, ...(format === 'webp' ? { quality: 82 } : {}), clip: { x: 0, y: 0, width: w, height: h, scale: 1 } })).data, 'base64'));
  };
  await shot('paper.webp', 300, 300, `<svg width="300" height="300" style="display:block"><filter id="a" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 .9 0 0 -.36"/></filter><filter id="b" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0134" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .34  0 0 0 0 .10  1.1 0 0 0 -.45"/></filter><rect width="300" height="300" fill="#EFE3CA"/><rect width="300" height="300" filter="url(#b)" opacity=".4"/><rect width="300" height="300" filter="url(#a)"/></svg>`);
  const H = 800, W = 392; let wood = `<rect width="${W}" height="${H}" fill="#35210F"/><g fill="none" stroke="#4C3016" stroke-width="2.2">`;
  for (let k = 0; k < 4; k++) { // four boards, each with a knot that the grain bends around
    const ky = [560, 210, 660, 330][k], kx = k * 98 + [60, 40, 52, 58][k];
    for (let n = 0; n < 9; n++) { const x0 = k * 98 + 8 + n * 10.4; let d = ''; for (let y = 0; y <= H; y += 10) { const T = Math.PI * 2 * y / H, pull = 15 * Math.exp(-(((y - ky) / 46) ** 2)) * Math.sign(x0 - kx || 1) * Math.exp(-Math.abs(x0 - kx) / 26); d += `${d ? 'L' : 'M'}${(x0 + pull + 2.2 * Math.sin(2 * T + k * 2 + n * .5) + .7 * Math.sin(13 * T + n * 2.1 + k) + .5 * Math.sin(29 * T + n * 4.3)).toFixed(1)} ${y}`; } wood += `<path d="${d}"/>`; }
    wood += `<ellipse cx="${kx}" cy="${ky}" rx="6" ry="14"/><ellipse cx="${kx}" cy="${ky}" rx="2" ry="6" fill="#4C3016"/>`;
  }
  wood += `</g><g fill="none" stroke="#1D1107" stroke-width="4">${[0, 98, 196, 294, 392].map((x) => { let d = ''; for (let y = 0; y <= H; y += 10) { const T = Math.PI * 2 * y / H; d += `${d ? 'L' : 'M'}${(x + .8 * Math.sin(9 * T + x % 97) * (x % 392 ? 1 : 0)).toFixed(1)} ${y}`; } return `<path d="${d}"/>`; }).join('')}</g>`;
  await shot('wood.webp', W, H, `<svg width="${W}" height="${H}" style="display:block">${wood}</svg>`, 1.5);

  // The icon: the Heinzelmännchen on straw yellow.
  const col = { ink: '#2F4A2C', skin: '#E9BE93', cream: '#FBF0D8', terra: '#B4502B', straw: '#E7B75A', dark: '#33240F', beard: '#CDBE98' };
  const face = art.gnome.replace(/<svg[^>]*>|<\/svg>/g, '').replace(/class="(?:f-(\w+)|f0) ?(?:s-(\w+))?"/g, (_, f, s) => `fill="${f ? col[f] : 'none'}"${s ? ` stroke="${col[s]}" stroke-linecap="round" stroke-linejoin="round"` : ''}`);
  const icon = (size, r = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="#E7B75A"/><g transform="translate(${256 - 46 * size} ${272 - 64 * size}) scale(${size})">${face}</g></svg>`;
  writeFileSync(out('icons/icon.svg'), icon(3.7, 96) + '\n');
  for (const [f, px, svg] of [['icon-192', 192, icon(3.7, 96)], ['icon-512', 512, icon(3.7, 96)], ['icon-maskable-512', 512, icon(2.9)], ['apple-touch-icon', 180, icon(3.5)]]) {
    await b.cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await shot(`icons/${f}.png`, px, px, svg.replace('<svg ', `<svg style="display:block" width="${px}" height="${px}" `), 1, 'png');
  }
  await b.cdp('Emulation.setDefaultBackgroundColorOverride', {});
  // A sheet with everything, to look at. Not part of the app.
  if (process.argv[2]) {
    const css = Object.entries({ ...col, leaf2: '#3E6B3A', brick: '#8E3B1E', must: '#D99A2B', plum: '#7A3B52', sky: '#E7B75A', disc: '#F3D68E', dom: '#2F4A2C', domcut: '#E7B75A', river: '#4B7A78', twig: '#6B4222', bg: '#EFE3CA', hop1: '#A9B657', hop2: '#C3C873', hopline: '#2F4A2C', line: '#2F4A2C', now: '#B4502B', peach: '#EFC18F', dterra: '#7E2F15', petal: '#F6DCD0' }).map(([k, v]) => `.f-${k}{fill:${v}}.s-${k}{stroke:${v}}`).join('');
    await b.size(1240, 1000, 1); await b.js(`document.body.innerHTML=${JSON.stringify(`<style>.f0{fill:none}path{stroke-linecap:round;stroke-linejoin:round}${css}body{background:#EFE3CA}div{display:flex;flex-wrap:wrap;gap:14px;padding:10px}svg{height:200px;max-width:280px}</style><div>${Object.entries(art).slice(18).map((x) => x[1]).join('')}</div>`)};0`); await b.sleep(300);
    writeFileSync(process.argv[2], Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  }
  if (b.errors.length) console.log(b.errors);
} finally { await b.close(); }
