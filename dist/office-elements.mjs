export function node(tag, text, style) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (style) n.className = style;
  return n;
}
export function photo(p) {
  const n = node('i', null, 'badgePhoto');
  n.style.setProperty('--portrait', (p.style * 100) / 6 + '%');
  n.title = p.name;
  n.setAttribute('aria-hidden', 'true');
  return n;
}
