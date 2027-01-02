// Writes docs/german/next/pictures.js: the drawings the app has so far, by the names lesson 1 calls them. What isn't here yet is a box with words.
// at: how high up what must be seen is, 0 is the top, when there's only room for a strip. node german/draw/pictures.mjs
import { writeFileSync } from 'node:fs'
import { svg, s, k, at, crop } from './wood.mjs'
import { mila, kemal, renate, paul } from './people.mjs'
import { kitchen, gate, door, stairs, doorway, porch } from './places.mjs'
import { ornament, face, SIGN, STAMP, X, BACK, EAR, TICK } from './parts.mjs'
import { inkCss } from './ink.mjs'
const zoom = (list, x, y, z) => crop(at(-x * z, -y * z, z, list), 0, 0, 390, 260)
const P = {
  gate: [gate(), .7], door: [door(), .4], paul: [stairs(), .3], kemal: [doorway(), .45],
  kitchen: [kitchen(1), .5], cloth: [zoom(kitchen(2), 42, 88, 1.85), .6], cloth2: [kitchen(2), .74], cactus: [zoom(kitchen(2), 86, 8, 2.9), .6], mila: [kitchen(3), .45], milaknock: [porch(), .5],
}
P.men = P.kemal
const PICS = Object.fromEntries(Object.entries(P).map(([n, [list, y]]) => [n, { at: y, svg: svg(list, 390, 260) }]))
const FACES = { Renate: face(renate(), 62, 62, .42), Kemal: face(kemal(), 42, 52, .5), Mila: face(mila(), 32, 60, .46), Paul: face(paul(), 44, 42, .47) }
writeFileSync(new URL('../../docs/german/next/pictures.js', import.meta.url), `// Written by german/draw/pictures.mjs. Change that.\nexport const PICS = ${JSON.stringify(PICS)}\nexport const FACES = ${JSON.stringify(FACES)}\nexport const END = ${JSON.stringify(ornament())}\nexport const SIGNS = ${JSON.stringify({ ...SIGN, ...STAMP, x: X, back: BACK, ear: EAR, tick: TICK })}\n`)
writeFileSync(new URL('../../docs/german/next/ink.css', import.meta.url), `/* Written by german/draw/pictures.mjs from ink.mjs */\n${inkCss}\n`)
console.log(Object.entries(PICS).map(([n, x]) => `${n} ${Math.round(x.svg.length / 1024)}`).join(', '), 'kB')
