// The colours of the drawings, by name. docs/german/next/look.css has those of everything else
export const INK = {
  light: { bg: '#EFE3CA', ink: '#2F4A2C', cream: '#FBF2DC', straw: '#E7B75A', terra: '#B4502B', leaf: '#7E9A5B', wood: '#8A5A30', floor: '#C08F55', wall: '#EBCB86', wall2: '#DDB768' },
  dark: { bg: '#35210F', ink: '#1B1209', cream: '#EAD9B2', straw: '#D9A441', terra: '#B5532C', leaf: '#6F8650', wood: '#6B4222', floor: '#8A5A30', wall: '#A97F3C', wall2: '#926B2F' },
};
export const inkCss = Object.entries(INK).map(([m, c]) => `:root[data-theme="${m}"]{${Object.entries(c).map(([k, v]) => `--i-${k}:${v}`).join(';')}}`).join('') + Object.keys(INK.light).map((k) => `.f-${k}{fill:var(--i-${k})}`).join('');
