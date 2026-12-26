// Язык интерфейса: ru, en или как в системе
function localize(n) {
  if (n.nodeType === 3) { n.ru ??= n.data; const v = T(n.ru); if (v !== n.data) n.data = v; return; }
  for (const a of ['title', 'placeholder']) if (n.getAttribute?.(a)) {
    n['ru_' + a] ??= n.getAttribute(a); n.setAttribute(a, T(n['ru_' + a]));
  }
  n.childNodes.forEach(localize);
}
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(localize))).observe(document.body, { childList: true, subtree: true });
$('lang').value = localStorage.lang || 'system';
$('lang').onchange = e => { localStorage.lang = e.target.value; localize(document.body); api.invoke('cfg:lang', uiLang()); };
localize(document.body); api.invoke('cfg:lang', uiLang());

// Салют в полночь
const HELLO = { ru: 'С Новым Годом!', en: 'Happy New Year!', uk: 'З Новим Роком!', kk: 'Жаңа жылыңызбен!', de: 'Frohes neues Jahr!', fr: 'Bonne année !', es: '¡Feliz Año Nuevo!' };
function celebrate() {
  const c = el('canvas', { id: 'party', width: innerWidth, height: innerHeight }), x = c.getContext('2d');
  const sys = navigator.language.slice(0, 2), l = (localStorage.lang || 'system') === 'system' ? sys : localStorage.lang;
  const bits = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height, v: 2 + Math.random() * 4, h: Math.random() * 360 }));
  document.body.append(c);
  const timer = setInterval(() => {
    x.clearRect(0, 0, c.width, c.height);
    for (const b of bits) { b.y = b.y > c.height ? -10 : b.y + b.v; x.fillStyle = `hsl(${b.h} 90% 60%)`; x.fillRect(b.x + Math.sin(b.y / 30) * 12, b.y, 7, 12); }
    x.font = `bold ${Math.min(72, c.width / 13)}px sans-serif`; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = '#14213d'; x.fillStyle = '#f5c542';
    x.strokeText(HELLO[l] || HELLO.en, c.width / 2, c.height / 2); x.fillText(HELLO[l] || HELLO.en, c.width / 2, c.height / 2);
  }, 33);
  setTimeout(() => { clearInterval(timer); c.remove(); }, 12000);
}
let year = new Date().getFullYear();
setInterval(() => { const y = new Date().getFullYear(); if (y > year) celebrate(); year = y; }, 500);
$('testparty').onclick = () => { $('settings').close(); celebrate(); };
