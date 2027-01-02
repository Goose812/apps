// Puts the lessons where the trial can read them: node german/check/build.mjs
import { writeFileSync } from 'node:fs'
import lesson1 from '../phases/1.8/lesson1.mjs'
writeFileSync(new URL('../../docs/german/next/lesson1.js', import.meta.url), `// Written by german/check/build.mjs from german/phases/1.8/lesson1.mjs. Change that.\nexport default ${JSON.stringify(lesson1, null, 1)}\n`)
