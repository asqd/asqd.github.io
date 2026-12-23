// Лендинг Kazu: смена оформления и мини-судоку с подсказкой, как в игре.
// Подсказка настоящая: ищет ход на текущем поле и объясняет его теми же словами, что kazu/src/ui/teacher.ts.
(function () {
  var root = document.documentElement, en = root.lang === 'en';
  var L = function (ru, e) { return en ? e : ru; };

  // ---------- оформление ----------
  var PAPER = { nurie: '#F6F5F1', masume: '#FBFBF7', ukabu: '#17131F' };
  function skin(id, save) {
    root.dataset.skin = id;
    document.querySelector('meta[name="theme-color"]').content = PAPER[id];
    document.querySelectorAll('[data-set-skin]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setSkin === id)); });
    if (save) try { localStorage.setItem('kazu-site-skin', id); } catch (_) { /* без хранилища — до перезагрузки */ }
  }
  document.querySelectorAll('[data-set-skin]').forEach(function (b) { b.addEventListener('click', function () { skin(b.dataset.setSkin, true); }); });
  skin(root.dataset.skin || 'nurie');

  // ---------- мини-судоку 6 × 6: «Мини № 9», часть цифр уже поставлена ----------
  var GIVEN = '61....4321.5.5.6....6.1.5.1236....51', SOL = '615342432165154623326514541236263451', DONE = [2, 10, 21, 25, 32];
  var given = GIVEN.split('').map(Number).map(function (d) { return d || 0; }), sol = SOL.split('').map(Number);
  var vals = given.slice(); DONE.forEach(function (i) { vals[i] = sol[i]; });
  var sel = 14, tip = null, won = false;
  var row = function (i) { return Math.floor(i / 6); }, col = function (i) { return i % 6; };
  var box = function (i) { return Math.floor(row(i) / 2) * 2 + Math.floor(col(i) / 3); };
  var all = vals.map(function (_, i) { return i; });
  var sees = function (a, b) { return a !== b && (row(a) === row(b) || col(a) === col(b) || box(a) === box(b)); };
  var can = function (i, d) { return !vals[i] && !all.some(function (j) { return vals[j] === d && sees(i, j); }); };
  var HOUSES = [];
  [['box', box], ['row', row], ['col', col]].forEach(function (k) {
    for (var n = 0; n < 6; n++) HOUSES.push({ kind: k[0], cells: all.filter(function (i) { return k[1](i) === n; }) });
  });
  var IN = { box: L('выделенном прямоугольнике', 'box'), row: L('выделенной строке', 'row'), col: L('выделенном столбце', 'column') };

  var board = document.getElementById('board'), keys = document.getElementById('keys'), demo = document.getElementById('demo'), coach = document.getElementById('coach');
  var hintBtn = document.getElementById('hint'), eraseBtn = document.getElementById('erase');
  function button(text, cls, run) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = cls; if (run) b.addEventListener('click', run); return b; }

  var cells = all.map(function (i) {
    var b = button('', '', function () { tip = null; sel = i; draw(); });
    board.appendChild(b); return b;
  });
  var keyBtns = [1, 2, 3, 4, 5, 6].map(function (d) { var b = button(String(d), '', function () { put(d); }); keys.appendChild(b); return b; });

  /** Ходы, которые выводятся сейчас. Первыми — где в группе больше пустых клеток: там есть что объяснять. */
  function moves() {
    var out = [];
    HOUSES.forEach(function (h) {
      for (var d = 1; d <= 6; d++) {
        var at = h.cells.filter(function (i) { return can(i, d); });
        if (at.length === 1) out.push({ cell: at[0], digit: d, kind: h.kind, band: h.cells, open: h.cells.filter(function (i) { return !vals[i]; }) });
      }
    });
    return out.sort(function (a, b) { return b.open.length - a.open.length; });
  }
  function ask() {
    var wrong = all.filter(function (i) { return vals[i] && vals[i] !== sol[i]; });
    if (wrong.length) tip = { wrong: wrong };
    else {
      var m = moves(); if (!m.length) return;
      tip = m.filter(function (x) { return x.cell === sel; })[0] || m[0];
      // цифры, которые закрывают остальные пустые клетки группы
      tip.by = tip.open.filter(function (i) { return i !== tip.cell; }).map(function (i) { return all.filter(function (j) { return vals[j] === tip.digit && sees(i, j); })[0]; });
      sel = tip.cell;
    }
    draw();
  }
  function put(d) {
    if (won || given[sel]) return;
    vals[sel] = vals[sel] === d ? 0 : d; tip = null;
    won = vals.join('') === SOL;
    draw();
  }
  function erase() { if (won || given[sel]) return; vals[sel] = 0; tip = null; draw(); }
  function again() { vals = given.slice(); won = false; sel = given.indexOf(0); draw(); cells[sel].focus({ preventScroll: true }); }

  function card() {
    demo.classList.toggle('explaining', !!tip || won);
    var title, text, btns;
    if (won) {
      title = L('Готово!', 'Solved!');
      text = L('В игре 40 таких маленьких судоку и ещё 320 на поле 9×9.', 'The game has 40 small puzzles like this one and 320 more on a 9×9 grid.');
      btns = [button(L('Решить с начала', 'Play it again'), 'go', again)];
    } else if (!tip) { coach.replaceChildren(); return; }
    else if (tip.wrong) {
      title = tip.wrong.length > 1 ? L('Здесь ошибки', 'There are mistakes') : L('Здесь ошибка', 'There is a mistake');
      text = L('Красные цифры не сходятся с решением. Сотрите их и продолжайте.', 'The red digits don’t match the solution. Erase them and carry on.');
      btns = [button(L('Стереть', 'Erase'), 'go', function () { tip.wrong.forEach(function (i) { vals[i] = 0; }); tip = null; draw(); })];
    } else {
      var d = tip.digit;
      title = tip.open.length > 1 ? L('Одно место для цифры', 'Only one spot') : L('Последняя клетка', 'The last cell');
      text = tip.open.length > 1
        ? L('В ' + IN[tip.kind] + ' для ' + d + ' осталось одно место. В остальных свободных клетках ' + d + ' даст повтор.', 'Only one spot in the highlighted ' + IN[tip.kind] + ' can hold ' + d + '. Anywhere else would repeat a ' + d + '.')
        : L('В ' + IN[tip.kind] + ' не хватает только ' + d + '.', 'Only ' + d + ' is missing from the highlighted ' + IN[tip.kind] + '.');
      btns = [button(L('Поставить ', 'Place ') + d, 'go', function () { put(d); cells[sel].focus({ preventScroll: true }); }), button(L('Сам поставлю', 'I’ll do it'), '', function () { tip = null; draw(); cells[sel].focus({ preventScroll: true }); })];
    }
    fill(coach, title, text, btns);
  }
  function fill(el, title, text, btns) {
    var b = document.createElement('b'), p = document.createElement('p'), r = document.createElement('div');
    b.textContent = title; p.textContent = text; btns.forEach(function (x) { r.appendChild(x); });
    el.replaceChildren(b, p, r);
  }
  // невидимая карточка с самым длинным текстом держит высоту: подсказки разной длины не двигают страницу
  var spare = document.createElement('div');
  spare.className = 'coach spare'; spare.setAttribute('aria-hidden', 'true');
  fill(spare, L('Одно место для цифры', 'Only one spot'), L('В ' + IN.box + ' для 4 осталось одно место. В остальных свободных клетках 4 даст повтор.', 'Only one spot in the highlighted column can hold 4. Anywhere else would repeat a 4.'),
    [button(L('Поставить 4', 'Place 4'), 'go'), button(L('Сам поставлю', 'I’ll do it'), '')]);
  coach.parentNode.appendChild(spare);

  function draw() {
    var move = tip && !tip.wrong ? tip : null, v = vals[sel];
    cells.forEach(function (b, i) {
      var c = [];
      if (vals[i] && !given[i]) c.push('u');
      if (vals[i] && vals[i] !== sol[i]) c.push('bad');
      else if (move ? move.by.indexOf(i) >= 0 : !won && v && vals[i] === v && i !== sel) c.push('same');
      else if (move ? move.band.indexOf(i) >= 0 : !won && sees(sel, i)) c.push('band');
      if (i === sel && !won) c.push('sel');
      if (move && move.cell === i) c.push('aim');
      b.className = c.join(' ');
      b.textContent = vals[i] || '';
      b.tabIndex = i === sel ? 0 : -1;
      b.setAttribute('aria-label', L('Строка ', 'Row ') + (row(i) + 1) + L(', столбец ', ', column ') + (col(i) + 1) + ', ' + (vals[i] || L('пусто', 'empty')) + (vals[i] && vals[i] !== sol[i] ? L(', ошибка', ', mistake') : ''));
    });
    keyBtns.forEach(function (b, k) { b.disabled = vals.filter(function (x) { return x === k + 1; }).length >= 6 && v !== k + 1; });
    card();
  }

  hintBtn.addEventListener('click', ask);
  eraseBtn.addEventListener('click', erase);
  board.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var step = { ArrowUp: -6, ArrowDown: 6, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      var to = sel + step;
      if (to < 0 || to > 35 || (Math.abs(step) === 1 && row(to) !== row(sel))) to = sel;
      tip = null; sel = to; draw(); cells[sel].focus();
    } else if (/^[1-6]$/.test(e.key)) put(Number(e.key));
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') erase();
    else return;
    e.preventDefault();
  });

  ask(); // страница открывается сразу с объяснённым ходом
})();
