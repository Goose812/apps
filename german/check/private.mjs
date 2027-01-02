// Nothing about a person may leave this computer: the repo is public. Looks for the name of whoever is logged in, e-mail addresses and paths on a PC,
// in what is about to be published: every commit that isn't on main yet, and every file that isn't committed.
// node german/check/private.mjs      The name is read from the computer, so it doesn't have to stand here
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { userInfo } from 'node:os'
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 })
const words = new RegExp([`\\b${userInfo().username}\\b`, String.raw`[A-Z]:[/\\]+Users[/\\]`, String.raw`[\w.+-]+@(?!users\.noreply\.github\.com|anthropic\.com)[\w-]+\.(com|se|de|net|org)\b`].join('|'), 'i')
const out = []
for (const [what, text] of [...git('rev-list', 'origin/main..HEAD').split('\n').filter(Boolean).map((c) => [c.slice(0, 7), git('show', '--format=%B', c)]), ['not committed', git('diff', 'HEAD') + git('ls-files', '--others', '--exclude-standard').split('\n').filter((f) => /\.(md|mjs|js|json|txt|html|css)$/.test(f)).map((f) => `\n+++ b/${f}\n${readFileSync(f, 'utf8')}`).join('')]]) {
  let file = ''; for (const l of text.split('\n')) { if (l.startsWith('+++ ')) file = l.slice(6); else if (!l.startsWith('-') && words.test(l)) out.push(`${what} ${file}: ${l.trim().slice(0, 60)}…`) }
}
console.log(out.join('\n') || 'nothing private'); process.exit(out.length ? 1 : 0)
