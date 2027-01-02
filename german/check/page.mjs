// Writes a lesson as a page to read: node german/check/page.mjs german/phases/1.8/lesson1.mjs
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const file = resolve(process.argv[2]), { default: L } = await import(pathToFileURL(file))
const KIND = { scene: 'Scene', words: 'New words', rule: 'The rule', end: 'The end', do: 'Do it', catch: 'Catch it', order: 'In order', build: 'Build', gap: 'Fill in', write: 'Write what you hear', reply: 'Answer', say: 'Say it first', turn: 'Turn it round', lie: 'Find the lie' }
const list = (o) => Object.entries(o ?? {}).filter(([, v]) => v).map(([k, v]) => `*${k}* ${v}`).join(' · '), one = (r) => r.split('|').map((x) => (x[0] === '~' ? `… ${x.slice(1)} …` : x[0] === '?' ? `${x.slice(1)}?` : x)).join(' / ')
const react = (r) => (Array.isArray(r) ? r.map((x) => `${x.if}: ${x.then}`).join(' · ') : r)
const step = (s, at) => [
  `### ${at} ${KIND[s.k]}${s.ear ? ' · by ear' : ''}${s.r ? ' · the rule' : ''}${s.me ? ' · true about you' : ''}`,
  s.at && `*Picture: ${s.at}${s.after ? `, and ${s.after} when it's answered` : ''}*`,
  s.en, s.k === 'rule' && `${L.rule.text}\n\nSmaller: ${L.rule.more}`,
  s.sit && `**${s.sit}**`, s.de && `> ${s.who}${s.form && s.form !== 'du' ? ` (${s.form})` : ''}: *${s.de}*${s.ear || s.heardFirst || s.fast || s.hide ? ' (sound only)' : ''}${s.sound ? `\n> Also heard: ${s.sound}` : ''}`,
  s.show && `On the screen: ${s.show}`, s.how, s.means && `New: ${list(s.means)}`, list(s.tr) && `Explained under it: ${list(s.tr)}`,
  s.pick && `Choose: ${s.pick.join(' · ')}`, s.tiles && `Tiles: ${s.tiles.join(' · ')}`,
  s.do && `**→ ${s.do}**`,
  s.ok && `- Right: ${s.ok.map((o) => `*${o}*`).join(' / ')}`,
  s.deaf && `- If they had said *${s.deaf.said ?? 'it in another order'}*, right would be *${s.deaf.ok}*`,
  s.too && `- Right too, with German you haven't had: ${s.too.map((o) => `*${o}*`).join(' / ')}`,
  s.wrong && Object.entries(s.wrong).map(([k, v]) => `- ${k} → ${v}`).join('\n'),
  s.hint && `- After a wrong pick: ${s.hint}${s.free ? ' (Not a miss.)' : ''}`,
  ...[...(s.but ?? [])].map((b) => `- ${one(b.if)} → ${b.say}`), ...[...(s.slips ?? [])].map((b) => `- ${one(b.if)} → ${b.say}`),
  s.react && `- Then: ${react(s.react)}`,
  s.again && `- Once more, if it was missed${s.again.at ? ` (picture: ${s.again.at})` : ''}: ${[s.again.sit, s.again.de && `${s.again.who}: *${s.again.de}*`, s.again.show, s.again.do].filter(Boolean).join(' ')} → ${s.again.ok.map((o) => `*${o}*`).join(' / ')}`,
].filter(Boolean).map((x) => (x.startsWith('- ') ? x : `\n${x}\n`)).join('\n')
writeFileSync(file.replace(/\.mjs$/, '.md'), `# ${L.id} ${L.title}

Written by german/check/page.mjs from ${file.split(/[\\/]/).pop()}. Change that. The general mistakes at the end count in every task, after its own.

- **For tonight** *${L.tonight}* ${L.when}
- **Before** ${L.before}
- **Now** ${L.now}
- **Left open** ${L.open}
- **New to use** ${L.new.join(' · ')}
- **To recognise** ${L.know.join(' · ')}

## The pictures
${Object.entries(L.pics).map(([k, v]) => `- **${k}:** ${v}${L.strip?.[k] ? ` *With the keyboard open: ${L.strip[k]}.*` : ''}`).join('\n')}

On the word cards: ${Object.entries(L.drawn).map(([k, v]) => `*${k}* ${v}`).join(' · ')}. The other words have none.

${L.parts.map((p, i) => `## Part ${i + 1}\n${p.map((s, j) => step(s, `${i + 1}.${j + 1}`)).join('\n\n')}`).join('\n\n')}

## Mistakes that can come anywhere
${L.common.map((b) => `- ${b.about ? `(where you talk about ${b.about === 'me' ? 'yourself' : 'the other one'}) ` : ''}${one(b.if)} → ${b.say}`).join('\n')}

## The right phrase in the wrong place
${Object.entries(L.does).map(([k, v]) => `- *${k}* ${v} Then what to do, once more.`).join('\n')}
`.replace(/\n{3,}/g, '\n\n'))
