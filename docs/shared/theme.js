// Light or dark, for every app: setTheme('auto' | 'light' | 'dark'). Returns the one in use.
const dark = matchMedia('(prefers-color-scheme: dark)');
export function setTheme(choice = 'auto') {
  const theme = choice !== 'auto' ? choice : dark.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  return theme;
}
/** The phone switched between light and dark. */
export const onSystemTheme = (fn) => dark.addEventListener('change', fn);
