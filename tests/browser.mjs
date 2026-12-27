// Drives the installed Chrome (headless, throwaway profile) with real clicks and typing. No packages needed.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCS = fileURLToPath(new URL('../docs/', import.meta.url));
export const SHOTS = fileURLToPath(new URL('../screenshots/', import.meta.url));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** `change` can alter a file on its way to the browser: { 'dela/config.js': (text) => text } */
export async function open({ lang = 'en-GB', change = {} } = {}) {
  const server = http.createServer(async (req, res) => {
    let p = path.join(DOCS, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(path.normalize(DOCS))) return res.writeHead(403).end();
    if (p.endsWith(path.sep)) p += 'index.html';
    try { let body = await readFile(p); const alter = change[path.relative(DOCS, p).replaceAll('\\', '/')]; if (alter) body = alter(body.toString()); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const profile = await mkdtemp(path.join(tmpdir(), 'dela-test-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-features=BackForwardCache', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--lang=${lang}`, ...(process.env.CHROME_ARGS?.split(' ') ?? []), 'about:blank'], { stdio: 'ignore' });
  let port;
  for (let i = 0; i < 100 && !port; i++) { await sleep(100); port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]; }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let n = 0; const waiting = new Map(); const errors = []; const listeners = {};
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { waiting.get(d.id)(d); waiting.delete(d.id); }
    listeners[d.method]?.(d.params);
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(`${d.params.entry.text} ${d.params.entry.url ?? ''}`);
  };
  const cdp = (method, params = {}) => new Promise((ok, no) => { const id = ++n; waiting.set(id, (d) => (d.error ? no(new Error(d.error.message)) : ok(d.result))); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Log.enable'); await cdp('Network.enable');
  await cdp('Emulation.setLocaleOverride', { locale: lang });
  await cdp('Network.setUserAgentOverride', { userAgent: (await cdp('Browser.getVersion')).userAgent, acceptLanguage: lang });

  const b = {
    base, errors, cdp, sleep, on(method, fn) { listeners[method] = fn; },
    async size(width, height, scale = 2) { await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 700 }); },
    async scheme(value) { await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }); },
    async goto(p) { await cdp('Page.navigate', { url: base + p }); await sleep(500); },
    async js(code) { const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; },
    async click(sel, text) {
      const pos = await b.js(`(async()=>{const all=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.getClientRects().length&&(${JSON.stringify(text ?? null)}===null||e.textContent.trim().includes(${JSON.stringify(text ?? '')})));
        const el=all[0]; if(!el) return null; el.scrollIntoView({block:'center',behavior:'instant'}); await new Promise(r=>requestAnimationFrame(r));
        const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y); return {x,y,ok:el.contains(hit)||hit?.contains(el)}})()`);
      if (!pos) throw new Error(`nothing to click: ${sel} ${text ?? ''}`);
      if (!pos.ok) throw new Error(`covered by something else: ${sel} ${text ?? ''}`);
      for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: pos.x, y: pos.y, button: 'left', clickCount: 1 });
      await sleep(80);
    },
    async type(sel, text) { await b.click(sel); await b.js(`document.querySelector(${JSON.stringify(sel)}).select?.()`); await cdp('Input.insertText', { text }); await sleep(30); },
    async pick(sel, value) { await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(80); },
    text: () => b.js(`document.body.innerText.replace(/[\\u00a0\\u202f]/g,' ')`),
    async shot(name, full = false) {
      await mkdir(SHOTS, { recursive: true });
      const o = { format: 'png' };
      if (full) { const s = (await cdp('Page.getLayoutMetrics')).cssContentSize; o.captureBeyondViewport = true; o.clip = { x: 0, y: 0, width: s.width, height: s.height, scale: 1 }; }
      await writeFile(name.endsWith('.png') ? path.join(DOCS, name) : path.join(SHOTS, `${name}.png`), Buffer.from((await cdp('Page.captureScreenshot', o)).data, 'base64'));
    },
    async close() { await Promise.race([cdp('Browser.close').catch(() => {}), sleep(3000)]); chrome.kill(); server.closeAllConnections(); server.close(); await sleep(800); await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {}); },
  };
  return b;
}
