const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
const still = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (a, b) => a + Math.random() * (b - a);

// One flap turning over: squash, swap the letter at the midpoint, open again.
function flip(cell, ch) {
  if (still.matches) { cell.textContent = ch; return; }
  cell.classList.remove('f');
  void cell.offsetWidth;
  cell.classList.add('f');
  setTimeout(() => { cell.textContent = ch; }, 80);
  setTimeout(() => cell.classList.remove('f'), 180);
}

function buildBoard(board) {
  const cells = [];
  const rowFor = {};
  // The rows are written in the HTML; the script only animates them.
  board.querySelectorAll('.row').forEach((row, ri) => {
    rowFor[row.hash.slice(1)] = row;
    const mine = [];
    row.querySelectorAll('b').forEach((b, i) => {
      const cell = { b, ch: b.textContent || ' ', delay: ri * 5 + i };
      cells.push(cell);
      if (cell.ch !== ' ') mine.push(cell);
    });
    // Quirk: a hovered row turns its flaps over once, left to right.
    let busy = false;
    row.addEventListener('pointerenter', (e) => {
      if (busy || e.pointerType !== 'mouse' || still.matches) return;
      busy = true;
      mine.forEach((c, i) => setTimeout(() => flip(c.b, c.ch), i * 14));
      setTimeout(() => { busy = false; }, mine.length * 14 + 900);
    });
  });

  // The row for the project last jumped to stays amber, so it is lit when the visitor comes back to the board.
  function mark() {
    const id = location.hash.slice(1);
    Object.keys(rowFor).forEach((k) => rowFor[k].classList.toggle('on', k === id));
  }
  addEventListener('hashchange', mark);
  mark();

  // The board settles once on arrival, the way a real one does.
  if (!still.matches) {
    cells.forEach(({ b, ch, delay }) => {
      if (ch === ' ') return;
      let turns = 6 + (delay % 9);
      b.textContent = '';
      setTimeout(function turn() {
        if (turns-- <= 0) { b.textContent = ch; return; }
        b.textContent = DRUM[(Math.random() * DRUM.length) | 0];
        setTimeout(turn, 55);
      }, delay * 22);
    });
  }

  // Quirk: every so often one flap sticks a letter short, then catches up.
  const letters = cells.filter((c) => c.ch !== ' ');
  (function idle() {
    setTimeout(() => {
      if (!document.hidden && !still.matches) {
        const c = letters[(Math.random() * letters.length) | 0];
        if (c.b.offsetParent) {
          const at = DRUM.indexOf(c.ch);
          flip(c.b, DRUM[(at + DRUM.length - 1) % DRUM.length]);
          setTimeout(() => flip(c.b, c.ch), rand(450, 1100));
        }
      }
      idle();
    }, rand(9000, 24000));
  })();
}

// Quirk: the board keeps Santa Barbara time and turns over on the minute.
function buildClock(el) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hour12: false });
  const cells = [...'00:00'].map((ch) => { const b = document.createElement('b'); b.textContent = ch; el.append(b); return b; });
  function tick() {
    const now = fmt.format(new Date());
    el.setAttribute('aria-label', 'Local time in Santa Barbara, ' + now);
    [...now].forEach((ch, i) => { if (cells[i].textContent !== ch) flip(cells[i], ch); });
    setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
  }
  tick();
}

buildBoard(document.getElementById('board'));
buildClock(document.getElementById('clock'));
