// Counts the contrast of the look, in light and dark (rule 44). node german/check/colours.mjs
import { readFileSync } from 'node:fs'
import { INK } from '../draw/ink.mjs'
const css = readFileSync(new URL('../../docs/german/next/look.css', import.meta.url), 'utf8')
const read = (sel) => Object.fromEntries([...css.slice(css.indexOf(sel), css.indexOf('}', css.indexOf(sel))).matchAll(/--([\w]+): (#[\dA-F]{6})/gi)].map((m) => [m[1], m[2]]))
const light = read(':root {'), SET = { light: { ...light, ...pre(INK.light) }, dark: { ...light, ...read(':root[data-theme=dark] {'), ...pre(INK.dark) } }
function pre(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [`i-${k}`, v])) }
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0)
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
// The paper and the wood have a pattern: the darkest and the lightest spot in them count too
const GROUND = { light: ['#EADCC0', '#DFCDAA'], dark: ['#241508', '#472C13'] }
const TEXT = [['text', 'bg'], ['text', 'face'], ['text', 'mark'], ['soft', 'bg'], ['soft', 'face'], ['title', 'bg'], ['on', 'main'], ['soft', 'mark'], ['right', 'face'], ['wrong', 'face'], ['der', 'face'], ['die', 'face'], ['das', 'face'], ['der', 'bg'], ['die', 'bg'], ['das', 'bg']]
const SHAPE = [['edge', 'bg'], ['edge', 'face'], ['edge', 'mark'], ['soft', 'bg'], ['soft', 'face'], ['right', 'bg'], ['wrong', 'bg'], ['main', 'bg'], ['i-ink', 'i-wall'], ['i-ink', 'i-floor'], ['i-ink', 'i-cream'], ['i-ink', 'i-straw'], ['i-ink', 'i-leaf'], ['i-cream', 'i-terra'], ['i-cream', 'i-ink']]
let bad = 0
for (const [mode, c] of Object.entries(SET)) for (const [list, least] of [[TEXT, 4.5], [SHAPE, 3]]) for (const [a, b] of list) for (const g of b === 'bg' ? GROUND[mode] : [c[b]]) { const r = contrast(c[a], g); if (r < least) { bad++; console.log(`${mode}: ${a} on ${b} ${g}: ${r.toFixed(2)}, and ${least} is the least`) } }
// The three colours of der, die and das are far from each other and from every other colour, also for somebody who sees less red or green
const lab = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), f = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), X = f((.4124 * r + .3576 * g + .1805 * b) / .9505), Y = f(.2126 * r + .7152 * g + .0722 * b), Z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)] }
const far = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]))
for (const [mode, c] of Object.entries(SET)) for (const g of ['der', 'die', 'das']) for (const [k, v] of Object.entries(c)) if (k !== g && !['text', 'on'].includes(k) && far(c[g], v) < 20) { bad++; console.log(`${mode}: ${g} looks like ${k} (${far(c[g], v).toFixed(0)})`) }
console.log(bad ? `${bad} to fix` : 'every colour can be seen')
