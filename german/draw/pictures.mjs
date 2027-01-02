// Writes docs/german/next/pictures.js: the drawings the app has so far, by the names lesson 1 calls them. What isn't here yet is a box with words.
// at: how high up what must be seen is, 0 is the top, when there's only room for a strip. node german/draw/pictures.mjs
import { writeFileSync } from 'node:fs'
import { svg, s, k, at, crop } from './wood.mjs'
import { mila, kemal, renate, paul } from './people.mjs'
import { kitchen, gate, door, stairs, doorway, porch } from './places.mjs'
import { MORE, WORDS } from './lesson1.mjs'
import { AROUND, AT } from './around.mjs'
import { ornament, hops, face, SIGN, STAMP, SHARE, ADD, DOTS, X, BACK, EAR, TICK } from './parts.mjs'
import { inkCss } from './ink.mjs'
const zoom = (list, x, y, z) => crop(at(-x * z, -y * z, z, list), 0, 0, 390, 260)
const P = {
  gate: [gate(), .7], gate2: [[...gate(), ...at(196, 254, 1, [...s('straw', 'M-46 0L-46 -34L46 -34L46 0z'), ...s('cream', 'M-50 -32L-50 -50L50 -50L50 -32z'), ...k('ink', 'M-50 -31L50 -31', 3, { blunt: .8 })])], .7], door: [door(), .42], paul: [stairs(), .45], kemal: [doorway(), .45],
  kitchen: [kitchen(1), .5], cloth: [zoom(kitchen(2), 42, 88, 1.85), .9], cloth2: [kitchen(2), .74], cactus: [zoom(kitchen(2), 86, 8, 2.9), .6], mila: [kitchen(3), .45], milaknock: [porch(true), .5],
  ...Object.fromEntries(Object.entries({ street: .06, stairs: .4, grinder: .42, grinderoff: .42, dooropen: .42, paulback: .55, paulglove: .46, paulparcel: .62, hands: .68, men: .35, playring: .55, play: .7, playring2: .7, hall: .4, hall2: .36, paulring: .5, paulgame: .85, miladoor: .42, bells: .28 }).map(([n, y]) => [n, [MORE[n](), y]])), ...Object.fromEntries(Object.entries(AROUND).map(([n, f]) => [n, [n === 'wuff' ? zoom(f(), 42, 108, 1.85) : f(), AT[n] ?? .92]])), cloth3: [zoom(MORE.cloth3(), 42, 108, 1.85), .92],
}
WORDS.gate2 = [[196, 217, 15, 'LOTTE', 'middle']]
const PICS = Object.fromEntries(Object.entries(P).map(([n, [list, y]]) => [n, { at: y, svg: svg(list, 390, 260), ...(WORDS[n] ? { words: WORDS[n] } : {}) }]))
const FACES = { Renate: face(renate(), 62, 62, .42), Kemal: face(kemal(), 42, 52, .5), Mila: face(mila(), 32, 60, .46), Paul: face(paul(), 44, 42, .47) }
writeFileSync(new URL('../../docs/german/next/pictures.js', import.meta.url), `// Written by german/draw/pictures.mjs. Change that.\nexport const PICS = ${JSON.stringify(PICS)}\nexport const FACES = ${JSON.stringify(FACES)}\nexport const END = ${JSON.stringify(ornament())}\nexport const HOPS = ${JSON.stringify([0, 2].map(hops))}\nexport const SIGNS = ${JSON.stringify({ ...SIGN, ...STAMP, share: SHARE, add: ADD, dots: DOTS, x: X, back: BACK, ear: EAR, tick: TICK })}\n`)
writeFileSync(new URL('../../docs/german/next/ink.css', import.meta.url), `/* Written by german/draw/pictures.mjs from ink.mjs */\n${inkCss}\n`)
console.log(Object.entries(PICS).map(([n, x]) => `${n} ${Math.round(x.svg.length / 1024)}`).join(', '), 'kB')
