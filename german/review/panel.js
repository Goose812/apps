export const meta = {
  name: 'german-panel',
  description: 'A panel of reviewers, one job each, judges one step of the German course',
  phases: [{ title: 'Review' }],
}
// args: { step, round, root, files: [..], who: [{ key, job, ask }], note, log }
const A = typeof args === 'string' ? JSON.parse(args) : args
const S = { type: 'object', required: ['verdict', 'rules', 'findings', 'wishes', 'weakest', 'notChecked'], properties: {
  verdict: { enum: ['APPROVE', 'CHANGES'] },
  rules: { type: 'array', description: 'only pass rules that are NOT met or could not be checked', items: { type: 'object', required: ['rule', 'state', 'where'], properties: { rule: { type: 'string' }, state: { enum: ['not met', 'could not check'] }, where: { type: 'string' } } } },
  findings: { type: 'array', items: { type: 'object', required: ['level', 'where', 'what', 'fix'], properties: { level: { enum: ['blocker', 'major', 'minor', 'taste'] }, where: { type: 'string' }, what: { type: 'string' }, fix: { type: 'string', description: 'exact new text or a concrete change' } } } },
  wishes: { type: 'array', maxItems: 3, items: { type: 'object', required: ['wish', 'gives'], properties: { wish: { type: 'string' }, gives: { type: 'string' } } } },
  weakest: { type: 'array', maxItems: 3, items: { type: 'string' } },
  notChecked: { type: 'string' } } }
const out = await parallel(A.who.map((w) => () => agent(
`You are the reviewer "${w.job}" for step ${A.step} of a German course for one adult who speaks Swedish and English. This is round ${A.round}.
Folder: ${A.root} . Read REVIEW.md first ("Rules for reviewers", "The learner", and the part about your own job; no other job's part), then RULES.md, then step ${A.step} in PHASES.md, then:
${A.files.map((f) => `- ${f}`).join('\n')}
${A.round > 1 && w.key !== 'learner' ? `Earlier findings and what came of them are in ${A.log}. Check that yours are really fixed, then look at everything again with fresh eyes.` : w.key === 'learner' ? 'Do not read any log.md, any file with SPOILERS in it unless it is listed above, or any plan that gives away what comes later.' : ''}
${A.note ?? ''}
Your question: ${w.ask}
APPROVE only if there is no blocker and no major left for your job. Do not invent problems to seem thorough, and do not let real ones pass to be kind. Level "blocker" and "major" as REVIEW.md defines them. Wishes are features you'd like to see; only real ones, none is fine.
Read only: change no files, commit nothing, ${w.browser ? 'use one browser only as the brief says and close it, ' : 'start no browser of your own (the scripts in german/review are fine: one at a time, they close it themselves), '}no other agents. Be brief: each finding in at most 60 words, at most 10 findings.`,
  { label: w.key, phase: 'Review', schema: S, agentType: 'general-purpose' }).then((r) => ({ who: w.key, ...r }))))
return out.map((r, i) => r ?? { who: A.who[i].key, verdict: 'NO ANSWER' })
