// Офлайн-игра: зимородок летит между ветками
const gc = $('flappy'), g = gc.getContext('2d');
const COL = { g: '#b8c4c2', k: '#111111', r: '#e8292f', w: '#f2f5f5', t: '#27c3e6', d: '#1479c9' };
const BIRD = ['......gggg......', '.....gggggg.....', '....ggkkkkkk....', '....gwwkwkkrrrrr', '..ttkkwwwwwrrr..',
  '.tttkkkkwwww....', 'tttttkkkwwww....', 'dd.ttttkkwww....', 'dd...tttwww.....', '......wwww......'];
let y, v, pipes, score, frame, state, raf, last;
function reset() { y = 110; v = 0; pipes = []; score = 0; frame = 0; state = 'ready'; }
function flap() {
  if (state === 'over') return reset();
  state = 'play'; v = -3.6;
}
function step() {
  if (state !== 'play') return;
  v += 0.2; y += v;
  if (frame++ % 100 === 0) pipes.push({ x: 320, top: 30 + Math.random() * 100, done: false });
  for (const p of pipes) {
    p.x -= 1.6;
    if (p.x < 84 && p.x + 30 > 52 && (y < p.top || y + 20 > p.top + 80)) state = 'over';
    if (!p.done && p.x + 30 < 52) { p.done = true; score++; }
  }
  pipes = pipes.filter(p => p.x > -40);
  if (y < 0 || y > 204) state = 'over';
  if (state === 'over') localStorage.best = Math.max(score, +localStorage.best || 0);
}
function draw() {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  rect('#9fd8cf', 0, 0, 320, 240);
  for (const p of pipes) for (const [a, h] of [[0, p.top], [p.top + 80, 224 - p.top - 80]]) {
    rect('#6b4a2b', p.x, a, 30, h); rect('#8a6339', p.x + 4, a, 6, h);
    rect('#4f8f3a', p.x - 4, a ? a : h - 8, 38, 8);
  }
  rect('#2f7f96', 0, 224, 320, 16);
  BIRD.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && rect(COL[ch], 52 + i * 2, y + j * 2, 2, 2)));
  g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillStyle = '#14213d';
  g.fillText(`${score}  •  рекорд ${localStorage.best || 0}`, 160, 18);
  if (state !== 'play') g.fillText(state === 'ready' ? 'Пробел или клик: взлететь' : 'Игра окончена. Ещё раз?', 160, 80);
}
// Шаг 60 раз в секунду на любом мониторе; закрытая игра не тратит ресурсы
function loop(now) {
  if ($('game').hidden) return raf = 0;
  for (last = Math.max(last, now - 100); last < now; last += 1000 / 60) step();
  draw(); raf = requestAnimationFrame(loop);
}
function showGame() {
  if (!$('game').hidden) return;
  reset(); $('game').hidden = false; gc.focus(); last = performance.now();
  if (!raf) raf = requestAnimationFrame(loop);
}
const hideGame = () => $('game').hidden = true;
gc.onpointerdown = () => { gc.focus(); flap(); };
gc.onkeydown = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) flap(); } };
$('retry').onclick = () => { hideGame(); cur().view.reload(); };
$('playgame').onclick = () => { $('settings').close(); showGame(); };
['tabs', 'add'].forEach(id => $(id).addEventListener('click', hideGame));
