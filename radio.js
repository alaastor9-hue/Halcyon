// Радио из открытого каталога radio-browser.info
const audio = new Audio();
let station = read('station', null), mine = read('radios', []), dev = [], found = [];
audio.volume = +(localStorage.volume ?? 0.6); $('vol').value = audio.volume;
async function find(query) {
  for (const host of ['de1', 'de2', 'fi1']) try {
    const r = await fetch(`https://${host}.api.radio-browser.info/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=30&${query}`, { signal: AbortSignal.timeout(6000) });
    return (await r.json()).filter(s => !s.hls && /^https?:/.test(s.url_resolved)).map(s => ({ name: s.name.trim(), url: s.url_resolved }));
  } catch {}
  return null;
}
function play(s) {
  if (!s) return openRadio();
  station = s; localStorage.station = JSON.stringify(s);
  audio.src = s.url; $('now').textContent = s.name; $('play').textContent = '⏸';
  audio.play().catch(e => { if (e.name !== 'AbortError') stop('Не удалось включить станцию'); });
}
// Пауза обрывает поток, поэтому после «продолжить» играет прямой эфир
function stop(msg) {
  audio.pause(); audio.removeAttribute('src'); audio.load();
  $('play').textContent = '▶'; if (msg) $('now').textContent = msg;
}
$('play').onclick = () => audio.getAttribute('src') ? stop() : play(station);
$('mute').onclick = () => { audio.muted = !audio.muted; $('mute').textContent = audio.muted ? '🔇' : '🔊'; };
$('vol').oninput = e => { audio.volume = localStorage.volume = e.target.value; if (audio.muted) $('mute').click(); };
const rows = list => list.map(s => {
  const saved = mine.some(m => m.url === s.url);
  return el('div', { className: 'row' }, el('button', { textContent: '▶ ' + s.name, onclick: () => play(s) }),
    el('button', { textContent: saved ? '★' : '☆', onclick: () => {
      mine = saved ? mine.filter(m => m.url !== s.url) : [...mine, s];
      localStorage.radios = JSON.stringify(mine); favRadio();
      if (found.length) $('found').replaceChildren(...rows(found));
    } }));
});
function favRadio() {
  $('mine').replaceChildren(...rows(mine));
  $('dev').replaceChildren(...rows(dev));
}
async function openRadio() {
  $('radio').hidden = false; favRadio();
  // Станции разработчиков: radio.json и новогодние с 1 декабря по 14 января
  const d = new Date(), holiday = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 14);
  dev = [...DEV_RADIOS, ...(holiday ? (await find('tag=christmas&limit=5') || []).slice(0, 5) : [])];
  favRadio();
}
$('radiobtn').onclick = () => $('radio').hidden ? openRadio() : $('radio').hidden = true;
$('rfind').onsubmit = async e => {
  e.preventDefault();
  const q = encodeURIComponent($('rq').value.trim());
  let list = await find('name=' + q);
  if (list && !list.length) list = await find('tag=' + q);
  found = list || [];
  $('found').replaceChildren(...(list?.length ? rows(list) : [el('p', { textContent: list ? 'Ничего не найдено' : 'Радио недоступно. Проверьте интернет.' })]));
};
$('tabs').addEventListener('click', () => $('radio').hidden = true);
$('add').addEventListener('click', () => $('radio').hidden = true);
$('now').textContent = station?.name || 'Выберите станцию';
