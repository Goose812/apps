// For parts.html. Written by german/draw/parts.mjs
const b = document.getElementById('turn'), r = document.documentElement
b.onclick = () => { const d = r.dataset.theme === 'light'; r.dataset.theme = d ? 'dark' : 'light'; b.textContent = d ? 'See it on paper' : 'See it on wood' }
if (location.hash.includes('bare')) document.body.classList.add('bare')
if (location.hash.includes('dark')) b.click()
