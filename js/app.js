(function () {
  "use strict";

  var DATA = window.SQL_DATA;
  var LECTURES = DATA.lectures;
  var byId = {};
  LECTURES.forEach(function (l) { byId[l.id] = l; });
  var qTotal = 0, tTotal = 0;
  LECTURES.forEach(function (l) { qTotal += l.questions.length; tTotal += l.tasks.length; });

  var SCHEMA = DATA.schema || { tables: [], foreignKeys: [] };
  var schemaByName = {};
  SCHEMA.tables.forEach(function (t) { schemaByName[t.name] = t; });

  function schemaPanelHtml() {
    var tables = SCHEMA.tables || [];
    if (!tables.length) return "";
    var html = '<details class="schema-panel" id="schemaPanel" open><summary>📊 Схема базы shop_lessons <span class="sch-hint">— таблицы, столбцы, типы и примеры данных. Нажми, чтобы свернуть/развернуть</span></summary><div class="sch-grid">';
    tables.forEach(function (t) {
      html += '<div class="sch-table"><div class="sch-title"><b>' + esc(t.name) + '</b><span class="sch-lab">' + esc(t.label || "") +
        '</span><span class="sch-rows">' + t.rows + ' строк</span></div><ul class="sch-cols">';
      t.columns.forEach(function (c) {
        var tags = "";
        if (c.key === "PRI") tags += ' <span class="kb pk">PK</span>';
        if (c.key === "MUL") tags += ' <span class="kb fk">FK</span>';
        if (c.key === "UNI") tags += ' <span class="kb uni">UNI</span>';
        if (!c.nullable) tags += ' <span class="kb nn">NOT NULL</span>';
        html += '<li><code>' + esc(c.name) + '</code> <span class="sch-type">' + esc(c.type) + '</span>' + tags + '</li>';
      });
      html += '</ul>';
      if (t.samples && t.samples.length) {
        html += '<div class="sch-sample"><span class="sch-slabel">Пример строк:</span>';
        t.samples.forEach(function (row) {
          html += '<div class="sch-srow">' + row.map(function (v, ci) {
            var col = t.columns[ci] ? t.columns[ci].name : ("col" + (ci + 1));
            var val = v === null ? "NULL" : String(v);
            if (val.length > 36) val = val.slice(0, 35) + "…";
            return '<span><code>' + esc(col) + '</code>=' + esc(val) + '</span>';
          }).join(', ') + '</div>';
        });
        html += '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
    var fks = (SCHEMA.foreignKeys || []).map(function (f) {
      var m = /FOREIGN KEY \(`([^`]+)`\) REFERENCES `([^`]+)` \(`([^`]+)`\)/.exec(f.text);
      return m ? f.table + "." + m[1] + " → " + m[2] + "." + m[3] : "";
    }).filter(Boolean);
    if (fks.length) html += '<div class="sch-fk"><b>Связи:</b> ' + esc(fks.join(" · ")) + '</div>';
    html += '<div class="sch-legend">PK — первичный ключ · FK — внешний ключ (ссылка на другую таблицу) · UNI — уникальное значение · NOT NULL — обязательное поле</div></details>';
    return html;
  }

  function taskContextHtml(t) {
    var parts = [];
    var tables = t.tables || [];
    if (tables.length) {
      var colsHtml = tables.map(function (tb) {
        var info = schemaByName[tb];
        if (!info) return '<div class="ctx-col"><b>' + esc(tb) + '</b></div>';
        return '<div class="ctx-col"><b>' + esc(tb) + '</b>: ' + info.columns.map(function (c) { return '<code>' + esc(c.name) + '</code>'; }).join(" ") + '</div>';
      }).join("");
      parts.push('<div class="ctx-tables"><span class="ctx-label">Таблицы из условия:</span> ' +
        tables.map(function (tb) { return '<span class="tchip">' + esc(tb) + '</span>'; }).join(" ") + '</div><div class="ctx-cols">' + colsHtml + '</div>');
    }
    if (t.columns && t.columns.length) {
      parts.push('<div class="ctx-need"><span class="ctx-label">Столбцы из условия:</span> ' +
        t.columns.map(function (c) { return '<code>' + esc(c) + '</code>'; }).join(" ") + '</div>');
    }
    if (t.extra && t.extra.length) {
      parts.push('<div class="ctx-extra">ℹ️ В задании также упоминаются: ' + t.extra.map(function (c) { return '<code>' + esc(c) + '</code>'; }).join(", ") +
        '. В базе shop_lessons таких таблиц/столбцов нет — они создаются или описаны в лекции.</div>');
    }
    if (!tables.length && !(t.columns && t.columns.length) && t.sql && !(t.extra && t.extra.length)) {
      parts.push('<div class="ctx-extra">ℹ️ Таблица не указана явно — смотри полную схему выше и условие задания.</div>');
    }
    return parts.length ? '<div class="task-ctx">' + parts.join("") + '</div>' : "";
  }

  var KEY = "sqlTrainer.v1";
  var state = loadState();
  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");
  var toastTimer = null;

  var quizStore = {};      // key -> quiz session
  var taskAnswers = {};    // key -> text
  var lecTab = {};         // lecture id -> "theory" | "practice"
  var homeSearch = "";

  /* ---------- утилиты ---------- */
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "{}");
      return { q: s.q || {}, t: s.t || {} };
    } catch (e) { return { q: {}, t: {} }; }
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 1700);
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast("Скопировано"); }, function () { fallbackCopy(t); });
    } else fallbackCopy(t);
  }
  function fallbackCopy(t) {
    var ta = document.createElement("textarea");
    ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("Скопировано"); } catch (e) { toast("Не удалось скопировать"); }
    document.body.removeChild(ta);
  }
  function doneQ(lid, idx) { return !!state.q[lid + "#" + idx]; }
  function doneT(lid, t) { return !!state.t[lid + "#" + t.part + t.n]; }
  function markQ(lid, idx) { state.q[lid + "#" + idx] = 1; saveState(); updateHeader(); }
  function markT(lid, t) { state.t[lid + "#" + t.part + t.n] = 1; saveState(); updateHeader(); }
  function lecProgress(l) {
    var dq = 0, dt = 0;
    l.questions.forEach(function (_, i) { if (doneQ(l.id, i)) dq++; });
    l.tasks.forEach(function (t) { if (doneT(l.id, t)) dt++; });
    return { dq: dq, dt: dt, total: l.questions.length + l.tasks.length, done: dq + dt };
  }
  function updateHeader() {
    var sq = 0, st = 0;
    LECTURES.forEach(function (l) {
      l.questions.forEach(function (_, i) { if (doneQ(l.id, i)) sq++; });
      l.tasks.forEach(function (t) { if (doneT(l.id, t)) st++; });
    });
    var el = document.getElementById("globalProgress");
    if (el) el.innerHTML = "<b>" + sq + "</b> / " + qTotal + " вопросов<br><b>" + st + "</b> / " + tTotal + " заданий";
  }
  function setNav(name) {
    document.querySelectorAll("nav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-nav") === name);
    });
  }

  /* ---------- роутер ---------- */
  function route() {
    var hash = location.hash || "#/";
    updateHeader();
    if (hash === "#/" || hash === "" || hash === "#") { setNav("home"); renderHome(); return; }
    if (hash.indexOf("#/l/") === 0) {
      setNav("home");
      var raw = hash.slice(4);
      var qparts = raw.split("?");
      var id = decodeURIComponent(qparts[0]);
      var mtab = (qparts[1] || "").match(/(?:^|&)tab=(\w+)/);
      if (mtab) lecTab[id] = mtab[1] === "practice" ? "practice" : "theory";
      if (byId[id]) renderLecture(id); else { app.innerHTML = '<div class="empty">Лекция не найдена. <a href="#/">К списку</a></div>'; }
      return;
    }
    if (hash === "#/exam") { setNav("exam"); renderExam(); return; }
    if (hash === "#/db") { setNav("db"); renderDb(); return; }
    setNav("home");
    renderHome();
  }

  /* ---------- главная ---------- */
  function renderHome() {
    var html = "" +
      '<section class="hero">' +
        '<h1>Тренажёр по SQL-лекциям</h1>' +
        '<p>42 лекции по MySQL: вопросы с проверкой и разбором, практические задания из конца каждой лекции с подсказками и схемой базы shop_lessons рядом. Ошибки не страшны — можно пробовать сколько угодно.</p>' +
        '<div class="stats"><span>📚 ' + LECTURES.length + ' лекций</span><span>❓ ' + qTotal + ' вопросов</span><span>🛠️ ' + tTotal + ' заданий</span></div>' +
        '<div class="actions"><a class="btn light" href="#/l/1.1">Начать с лекции 1.1</a><a class="btn ghost" href="#/exam">Случайный тест</a><a class="btn ghost" href="#/db">База данных</a></div>' +
      '</section>';
    html += '<div class="searchrow"><input id="search" type="search" placeholder="Поиск лекции по номеру или названию…" value="' + esc(homeSearch) + '"></div><div id="lectureList"></div>';
    app.innerHTML = html;
    var search = document.getElementById("search");
    search.addEventListener("input", function () { homeSearch = search.value; renderList(); });
    renderList();
    function renderList() {
      var q = homeSearch.trim().toLowerCase();
      var blocks = {};
      LECTURES.forEach(function (l) {
        if (q && (l.id + " " + l.title).toLowerCase().indexOf(q) === -1) return;
        (blocks[l.block] = blocks[l.block] || []).push(l);
      });
      var keys = Object.keys(blocks).sort(function (a, b) { return Number(a) - Number(b); });
      var out = "";
      keys.forEach(function (k) {
        out += '<section class="block"><h2>' + esc(DATA.blocks[k] || ("Блок " + k)) + '</h2><div class="grid">';
        blocks[k].forEach(function (l) {
          var pr = lecProgress(l);
          var pct = pr.total ? Math.round(pr.done / pr.total * 100) : 0;
          out += '<a class="lec-card" href="#/l/' + encodeURIComponent(l.id) + '">' +
            '<div class="lec-num">' + esc(l.id) + '</div>' +
            '<div class="lec-body"><div class="lec-title">' + esc(l.title) + '</div>' +
            '<div class="lec-meta">Вопросов: ' + l.questions.length + ' · заданий: ' + l.tasks.length + (pr.done ? ' · пройдено ' + pr.done : '') + '</div>' +
            '<div class="bar"><i style="width:' + pct + '%"></i></div></div></a>';
        });
        out += '</div></section>';
      });
      document.getElementById("lectureList").innerHTML = out || '<div class="empty">Ничего не найдено. Попробуй другой запрос.</div>';
    }
  }

  /* ---------- лекция ---------- */
  function renderLecture(id) {
    var lec = byId[id];
    var tab = lecTab[id] || "theory";
    var pr = lecProgress(lec);
    var html = '<a class="back" href="#/">← Все лекции</a>' +
      '<div class="lec-head"><div class="badge">' + esc(lec.blockName) + '</div><h1>' + esc(lec.id + ". " + lec.title) + '</h1>' +
      (lec.goal ? '<p>' + esc(lec.goal) + '</p>' : '') +
      '<div class="chips"><span class="chip">Вопросов: ' + lec.questions.length + '</span><span class="chip">Заданий: ' + lec.tasks.length + '</span>' +
      '<span class="chip">Верно вопросов: ' + pr.dq + '</span><span class="chip">Выполнено заданий: ' + pr.dt + '</span></div></div>' +
      '<div class="tabs"><button data-tab="theory">Теория</button><button data-tab="practice">Практика</button></div>' +
      '<div id="tabContent"></div>';
    app.innerHTML = html;
    function paintTabs() {
      document.querySelectorAll(".tabs button").forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-tab") === tab);
      });
    }
    paintTabs();
    document.querySelectorAll(".tabs button").forEach(function (b) {
      b.addEventListener("click", function () {
        tab = b.getAttribute("data-tab");
        lecTab[id] = tab;
        paintTabs();
        renderTab();
      });
    });
    function renderTab() {
      var el = document.getElementById("tabContent");
      if (tab === "theory") renderTheory(el, lec);
      else renderPractice(el, lec);
    }
    renderTab();
  }

  /* ---------- теория / квиз ---------- */
  function makeLecQuiz(lec) {
    var idxs = shuffle(lec.questions.map(function (_, i) { return i; })).slice(0, Math.min(10, lec.questions.length));
    return {
      mode: "lec", lecId: lec.id,
      items: idxs.map(function (i) { return { lid: lec.id, idx: i }; }),
      pos: 0, correct: 0, answered: false, selected: null, done: false, orders: {}, wrong: []
    };
  }
  function renderTheory(el, lec) {
    var key = "lec:" + lec.id;
    if (!quizStore[key]) quizStore[key] = makeLecQuiz(lec);
    el.innerHTML = '<div id="quizArea"></div><div id="allQsArea"></div>';
    renderQuiz(document.getElementById("quizArea"), quizStore[key], { lec: lec });
    renderAllQuestions(document.getElementById("allQsArea"), lec);
  }

  function getOrder(quiz, item, q) {
    var k = item.lid + "#" + item.idx;
    if (!quiz.orders) quiz.orders = {};
    if (!quiz.orders[k]) quiz.orders[k] = shuffle(q.opts.map(function (_, i) { return i; }));
    return quiz.orders[k];
  }

  function renderQuiz(root, quiz, ctx) {
    ctx = ctx || {};
    if (quiz.done) { renderQuizResult(root, quiz, ctx); return; }
    var item = quiz.items[quiz.pos];
    var lec = byId[item.lid];
    var q = lec.questions[item.idx];
    var order = getOrder(quiz, item, q);
    var cls = "feedback";
    var fb = "";
    if (quiz.answered) {
      var ok = quiz.selected === q.a;
      cls += " " + (ok ? "good" : "bad");
      fb = (ok ? "✅ Верно!" : "❌ Неверно. Правильный ответ: <b>" + esc(q.opts[q.a]) + "</b>.") +
        (q.explain ? '<div class="hintline">' + esc(q.explain) + "</div>" : "");
    }
    var optsHtml = "";
    order.forEach(function (oi) {
      var oc = "opt";
      if (quiz.answered) {
        if (oi === q.a) oc += " correct";
        else if (oi === quiz.selected) oc += " wrong";
      }
      optsHtml += '<button class="' + oc + '" data-i="' + oi + '"' + (quiz.answered ? " disabled" : "") + '>' + esc(q.opts[oi]) + "</button>";
    });
    var refHtml = ctx.lec ? "" : (q.ref ? '<div class="qref">' + esc(q.ref) + '</div>' : "");
    root.innerHTML =
      '<div class="quiz-top"><span>Вопрос ' + (quiz.pos + 1) + " из " + quiz.items.length + '</span><span>Верно: ' + quiz.correct + " · ошибок: " + quiz.wrong.length + "</span></div>" +
      '<div class="qcard">' + refHtml + '<div class="qtext">' + esc(q.q) + '</div><div class="opts">' + optsHtml + "</div>" +
      '<div class="' + cls + (quiz.answered ? " on" : "") + '" id="qf">' + fb + "</div>" +
      '<div class="qactions">' +
        (quiz.answered ? "" : '<button class="btn sm outline" id="hintBtn">Подсказка</button>') +
        (quiz.answered ? '<button class="btn sm" id="nextBtn">' + (quiz.pos + 1 >= quiz.items.length ? "Показать результат →" : "Дальше →") + "</button>" : "") +
      "</div></div>";

    root.querySelectorAll(".opt").forEach(function (b) {
      b.addEventListener("click", function () {
        if (quiz.answered) return;
        var i = Number(b.getAttribute("data-i"));
        quiz.answered = true; quiz.selected = i;
        if (i === q.a) { quiz.correct++; markQ(item.lid, item.idx); }
        else if (!quiz.wrong.some(function (w) { return w.lid === item.lid && w.idx === item.idx; })) {
          quiz.wrong.push({ lid: item.lid, idx: item.idx });
        }
        renderQuiz(root, quiz, ctx);
      });
    });
    var hb = document.getElementById("hintBtn");
    if (hb) hb.addEventListener("click", function () {
      var f = document.getElementById("qf");
      f.className = "feedback info on";
      f.innerHTML = q.hint ? esc(q.hint) : "Подумай, какой вариант лучше всего соответствует лекции.";
    });
    var nb = document.getElementById("nextBtn");
    if (nb) nb.addEventListener("click", function () {
      quiz.pos++;
      quiz.answered = false; quiz.selected = null;
      if (quiz.pos >= quiz.items.length) quiz.done = true;
      renderQuiz(root, quiz, ctx);
    });
  }

  function renderQuizResult(root, quiz, ctx) {
    var n = quiz.items.length;
    var pct = n ? Math.round(quiz.correct / n * 100) : 0;
    var title = pct >= 80 ? "Отлично! 🎉" : pct >= 50 ? "Хороший результат 👍" : "Есть над чем поработать 💪";
    var html = '<div class="qcard quiz-result"><h2>' + title + '</h2><p>Верных ответов:</p>' +
      '<div class="score">' + quiz.correct + " / " + n + '</div>';
    if (quiz.wrong && quiz.wrong.length) {
      html += '<div class="review"><h3>Разбор ошибок</h3>';
      quiz.wrong.forEach(function (w, i) {
        var L = byId[w.lid], Q = L.questions[w.idx];
        html += '<div class="rv"><div class="rv-q">' + (i + 1) + ". " + esc(Q.q) + (Q.ref ? ' <span class="rv-ref">' + esc(Q.ref) + "</span>" : "") + "</div>" +
          '<div class="rv-a">Правильный ответ: ' + esc(Q.opts[Q.a]) + "</div>" +
          (Q.explain ? '<div class="rv-e">' + esc(Q.explain) + "</div>" : "") + "</div>";
      });
      html += "</div>";
    }
    if (ctx.lec && quiz.mode === "lec") {
      html += '<p>Можно пройти ещё раз — вопросы подберутся заново из ' + ctx.lec.questions.length + ' вопросов лекции.</p>' +
        '<div class="actions"><button class="btn" id="againBtn">Ещё вопросы</button><button class="btn outline" id="toPractice">К практике →</button></div>';
    } else {
      html += '<p>Случайные 15 вопросов из всех лекций.</p><div class="actions"><button class="btn" id="againBtn">Пройти ещё раз</button><a class="btn outline" href="#/">К лекциям</a></div>';
    }
    html += "</div>";
    root.innerHTML = html;
    var again = document.getElementById("againBtn");
    if (again) again.addEventListener("click", function () {
      if (ctx.lec && quiz.mode === "lec") {
        quizStore["lec:" + ctx.lec.id] = makeLecQuiz(ctx.lec);
        renderQuiz(root, quizStore["lec:" + ctx.lec.id], ctx);
        var allq = document.getElementById("allQsArea");
        if (allq) renderAllQuestions(allq, ctx.lec);
      } else {
        startExam();
      }
    });
    var tp = document.getElementById("toPractice");
    if (tp && ctx.lec) tp.addEventListener("click", function () {
      lecTab[ctx.lec.id] = "practice";
      renderLecture(ctx.lec.id);
    });
  }

  function renderAllQuestions(el, lec) {
    var html = '<details class="allqs"><summary>Все вопросы лекции (' + lec.questions.length + ")</summary>";
    lec.questions.forEach(function (q, i) {
      html += '<div class="aq"><div class="q">' + (i + 1) + ". " + esc(q.q) + '</div>' +
        '<div class="ans">Правильный ответ: ' + esc(q.opts[q.a]) + "</div>" +
        (q.explain ? '<div class="hint">' + esc(q.explain) + "</div>" : "") + "</div>";
    });
    html += "</details>";
    el.innerHTML = html;
  }

  /* ---------- практика ---------- */
  function taskKey(lid, t) { return lid + "#" + t.part + t.n; }

  function renderPractice(el, lec) {
    var parts = [
      { code: "A", name: "Часть A", note: "Проверочные задания по материалу лекции. Проверка — по ключевым элементам, подсказки помогут, если что-то не получается." },
      { code: "B", name: "Часть B", note: "Задания для самостоятельной работы. Их тоже можно проверить: ответь текстом или запросом." },
      { code: "C", name: "Часть C", note: "Задания повышенной сложности." }
    ];
    var html = schemaPanelHtml();
    parts.forEach(function (p) {
      var arr = lec.tasks.filter(function (t) { return t.part === p.code; });
      if (!arr.length) return;
      html += '<div class="part-title">' + p.name + ' <span>' + arr.length + '</span></div><div class="part-note">' + p.note + '</div><div class="task-list">';
      arr.forEach(function (t) {
        var key = taskKey(lec.id, t);
        var done = doneT(lec.id, t);
        var val = taskAnswers[key] || "";
        html += '<div class="task-card' + (done ? " done" : "") + '" data-key="' + esc(key) + '">' +
          '<div class="task-head"><span class="task-num">' + t.n + '</span>' +
          (t.sql ? '<span class="tag sql">SQL</span>' : '<span class="tag">ответ</span>') +
          (done ? '<span class="tag done">✓ выполнено</span>' : "") + "</div>" +
          taskContextHtml(t) +
          '<div class="task-text">' + esc(t.text) + "</div>" +
          '<textarea class="answer" placeholder="' + (t.sql ? "Напиши SQL-запрос…" : "Напиши ответ…") + '">' + esc(val) + "</textarea>" +
          '<div class="task-actions"><button class="btn sm" data-act="check">Проверить</button><button class="btn sm outline" data-act="hint">Подсказка</button></div>' +
          '<div class="task-res"></div><div class="task-hint"></div>' +
          "</div>";
      });
      html += "</div>";
    });
    if (!html) html = '<div class="empty">Для этой лекции заданий нет.</div>';
    el.innerHTML = html;

    el.querySelectorAll("textarea.answer").forEach(function (ta) {
      ta.addEventListener("input", function () {
        var card = ta.closest(".task-card");
        taskAnswers[card.getAttribute("data-key")] = ta.value;
      });
    });

    el.querySelectorAll(".task-actions button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".task-card");
        var key = card.getAttribute("data-key");
        var partsKey = key.split("#")[1] || "";
        var part = partsKey.charAt(0);
        var n = Number(partsKey.slice(1));
        var task = lec.tasks.filter(function (x) { return x.part === part && x.n === n; })[0];
        if (btn.getAttribute("data-act") === "hint") { showTaskHint(card, task); return; }
        var ta = card.querySelector("textarea");
        var res = checkTask(task, ta.value);
        var box = card.querySelector(".task-res");
        box.className = "task-res on " + (res.ok ? "good" : "bad");
        box.innerHTML = esc(res.msg);
        if (res.ok) {
          card.classList.add("done");
          if (!card.querySelector(".tag.done")) {
            var tag = document.createElement("span"); tag.className = "tag done"; tag.textContent = "✓ выполнено";
            card.querySelector(".task-head").appendChild(tag);
          }
          markT(lec.id, task);
          renderLectureChips(lec);
        } else if (res.missing && res.missing.length) {
          showTaskHint(card, task);
        }
      });
    });
  }

  function renderLectureChips(lec) {
    var pr = lecProgress(lec);
    var chips = document.querySelectorAll(".lec-head .chips .chip");
    if (chips.length >= 4) {
      chips[2].textContent = "Верно вопросов: " + pr.dq;
      chips[3].textContent = "Выполнено заданий: " + pr.dt;
    }
  }

  function showTaskHint(card, task) {
    var box = card.querySelector(".task-hint");
    var lines = [];
    if (task.sql) {
      if (task.req && task.req.length) {
        lines.push("<b>В решении должны быть:</b><div class=\"reqchips\">" +
          task.req.map(function (r) { return '<span class="reqchip">' + esc(reqLabel(r)) + "</span>"; }).join("") + "</div>");
      } else {
        lines.push("<b>Подсказка:</b> напиши SQL-запрос по условию задания.");
      }
    } else {
      if (task.keys && task.keys.length) lines.push("<b>Постарайся упомянуть:</b> " + esc(task.keys.slice(0, 4).join(", ")));
      else lines.push("<b>Подсказка:</b> ответь своими словами, опираясь на лекцию.");
    }
    if (task.sec) lines.push("<b>Смотри раздел лекции:</b> «" + esc(task.sec) + "»");
    if (task.example) lines.push("<b>Похожий пример из лекции:</b><pre>" + esc(task.example) + "</pre>");
    box.innerHTML = lines.join("<br>");
    box.classList.add("on");
  }

  /* ---------- проверка заданий ---------- */
  var REQ_LABEL = {
    "NOW|CURRENT_TIMESTAMP": "NOW()",
    "YEAR|MONTH|DAY|WEEK|HOUR|DATE_FORMAT": "функции даты",
    "UPPER|LOWER": "UPPER()/LOWER()",
    "REGEXP|RLIKE": "REGEXP",
    "JSON_EXTRACT|JSON_OBJECT|JSON_ARRAY|JSON_LENGTH|JSON_KEYS|JSON_UNQUOTE|JSON_CONTAINS|->>|->": "JSON-функции",
    "START TRANSACTION|BEGIN": "START TRANSACTION",
    "CREATE INDEX|ADD INDEX|ADD FULLTEXT|ADD KEY": "индекс",
    "SET|DECLARE|SELECT INTO": "переменные (SET / DECLARE / SELECT INTO)",
    "DROP TRIGGER|DROP TABLE|DROP PROCEDURE|DROP FUNCTION|DROP INDEX|DROP VIEW": "DROP …",
    "GRANT|CREATE USER": "GRANT / CREATE USER",
    "MATCH|AGAINST": "MATCH … AGAINST",
    "MAX|ORDER BY": "MAX / ORDER BY",
    "MIN|ORDER BY": "MIN / ORDER BY",
    "DISTINCT|GROUP BY": "DISTINCT",
    "SOUNDEX|METAPHONE": "SOUNDEX / METAPHONE",
    "LEVENSHTEIN|EDIT_DISTANCE": "LEVENSHTEIN",
    "INTERSECT|EXCEPT|JOIN": "INTERSECT / EXCEPT / JOIN",
    "CREATE TABLE": "CREATE TABLE",
    "CREATE TRIGGER": "CREATE TRIGGER",
    "CREATE VIEW": "CREATE VIEW",
    "CREATE PROCEDURE": "CREATE PROCEDURE",
    "CREATE FUNCTION": "CREATE FUNCTION",
    "ORDER BY": "ORDER BY",
    "GROUP BY": "GROUP BY",
    "SELECT": "SELECT",
    "AVG": "AVG()", "SUM": "SUM()", "COUNT": "COUNT()", "ROUND": "ROUND()", "CONCAT": "CONCAT()",
    "CHAR_LENGTH|LENGTH": "CHAR_LENGTH()/LENGTH()",
    "SUBSTRING|LEFT|RIGHT|MID": "SUBSTRING()/LEFT()/RIGHT()",
    "NOW": "NOW()", "VERSION": "VERSION()", "MYSQLDUMP": "mysqldump",
    "EXPLAIN": "EXPLAIN", "OVER": "OVER (оконная функция)", "WITH": "WITH"
  };
  function reqLabel(r) {
    return REQ_LABEL[r] || r.split("|")[0];
  }
  function stripComments(s) {
    return s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(--|#)[^\n]*/g, " ");
  }
  function normSql(s) {
    return stripComments(s).replace(/\s+/g, " ").trim().toLowerCase();
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function hasAlt(txt, alt) {
    alt = alt.trim().toLowerCase();
    if (!alt) return true;
    if (alt === "->" || alt === "->>") return txt.indexOf(alt) !== -1;
    if (alt.indexOf(" ") !== -1) {
      var parts = alt.split(/\s+/).map(escapeRe);
      return new RegExp("\\b" + parts.join("\\s+") + "\\b").test(txt);
    }
    if (/^[a-z0-9_]+$/i.test(alt)) return new RegExp("\\b" + escapeRe(alt) + "\\b").test(txt);
    return txt.indexOf(alt) !== -1;
  }
  function balanced(s) {
    var d = 0, inS = false, inD = false, i;
    for (i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === "\\") { i++; continue; }
      if (ch === "'" && !inD) inS = !inS;
      else if (ch === '"' && !inS) inD = !inD;
      else if (!inS && !inD) {
        if (ch === "(") d++;
        else if (ch === ")") { d--; if (d < 0) return "лишняя закрывающая скобка"; }
      }
    }
    if (d !== 0) return "не хватает закрывающей скобки";
    if (inS || inD) return "не закрыта кавычка";
    return "";
  }
  var SQL_CMD = /\b(select|with|create|alter|insert|update|delete|drop|show|explain|set|start|commit|rollback|call|use|grant|revoke)\b/;

  function checkTask(task, answer) {
    var a = (answer || "").trim();
    if (!a) return { ok: false, msg: "Впиши ответ или запрос — и нажми «Проверить»." };
    if (!task.sql) {
      if (a.length < 25) return { ok: false, msg: "Слишком коротко. Добавь пару предложений — и проверь ещё раз." };
      if (task.keys && task.keys.length) {
        var low = a.toLowerCase();
        var found = task.keys.some(function (k) { return low.indexOf(k.slice(0, Math.max(4, k.length - 2))) !== -1; });
        if (!found) return { ok: false, msg: "В ответе не хватает терминов по теме: " + task.keys.slice(0, 3).join(", ") + ". Попробуй объяснить подробнее." };
      }
      return { ok: true, msg: "Ответ принят ✓ Сверься с подсказкой ниже — совпадает ли ход мысли." };
    }
    var raw = stripComments(a);
    var nr = normSql(a);
    if (!SQL_CMD.test(nr)) return { ok: false, msg: "Это задание на SQL. Начни с команды: SELECT, CREATE, INSERT, UPDATE, DELETE, ALTER, SHOW…" };
    var bal = balanced(raw);
    if (bal) return { ok: false, msg: "В запросе ошибка: " + bal + "." };
    var missing = [];
    (task.req || []).forEach(function (req) {
      var alts = req.split("|");
      var ok = alts.some(function (alt) { return hasAlt(nr, alt); });
      if (ok) return;
      if (req.indexOf("REGEXP") !== -1 && /regexp\s+''|regexp\s+""/.test(nr)) { missing.push("непустой шаблон REGEXP"); return; }
      missing.push(reqLabel(req));
    });
    if ((task.req || []).some(function (r) { return r.indexOf("REGEXP") !== -1; }) && /regexp\s+(''|"")/.test(nr)) {
      missing.push("непустой шаблон REGEXP");
    }
    if (missing.length) return { ok: false, msg: "Пока не то. Не хватает: " + missing.join(", ") + ". Загляни в подсказку.", missing: missing };
    return { ok: true, msg: "Верно! Все ключевые элементы на месте. Проверь запрос на базе в MySQL/phpMyAdmin — и задание засчитано." };
  }

  /* ---------- экзамен ---------- */
  function startExam() {
    var all = [];
    LECTURES.forEach(function (l) {
      l.questions.forEach(function (_, i) { all.push({ lid: l.id, idx: i }); });
    });
    var items = shuffle(all).slice(0, Math.min(15, all.length));
    quizStore["exam"] = { mode: "exam", items: items, pos: 0, correct: 0, answered: false, selected: null, done: false, orders: {}, wrong: [] };
    var quizArea = document.getElementById("examArea");
    if (quizArea) renderQuiz(quizArea, quizStore["exam"], { onRestart: startExam });
  }
  function renderExam() {
    app.innerHTML = '<a class="back" href="#/">← На главную</a><div class="lec-head"><div class="badge">Случайный тест</div><h1>15 случайных вопросов</h1><p>Вопросы берутся из всех ' + LECTURES.length + ' лекций. Ответы проверяются сразу, подсказка — по кнопке.</p></div><div id="examArea"></div>';
    startExam();
  }

  /* ---------- база данных ---------- */
  function renderDb() {
    var db = DATA.db;
    var conn = "mysql -h " + db.host + " -P " + db.port + " -u " + db.user + " -p" + db.password + " " + db.name;
    var uri = "mysql://" + encodeURIComponent(db.user) + ":" + encodeURIComponent(db.password) + "@" + db.host + ":" + db.port + "/" + db.name;
    function kv(k, v) {
      return '<div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><button class="copy" data-copy="' + esc(v) + '">копировать</button>';
    }
    var html = '<a class="back" href="#/">← На главную</a>' +
      '<div class="lec-head"><div class="badge">База данных</div><h1>Учебная база shop_lessons</h1><p>Облачная MySQL-база с таблицами категорий, покупателей, сотрудников, товаров, заказов и позиций заказов — та же, что в лекциях.</p></div>' +
      '<div class="dbgrid">' +
      '<div class="dbcard"><h3>Подключение</h3><div class="kv">' +
        kv("Хост", db.host) + kv("Порт", String(db.port)) + kv("Пользователь", db.user) + kv("Пароль", db.password) + kv("База", db.name) +
      '</div><p class="note" style="margin-top:12px">Строка подключения:</p><pre class="block">' + esc(conn) + '</pre>' +
      '<button class="btn sm outline" id="copyConn">Скопировать команду</button> ' +
      '<button class="btn sm outline" id="copyUri">Скопировать URI</button></div>' +
      '<div class="dbcard"><h3>Для phpMyAdmin</h3><p class="note">Бесплатный облачный инстанс не даёт веб-интерфейс phpMyAdmin. Если у тебя есть свой phpMyAdmin (хостинг или Docker из лекции) — импортируй готовый дамп одним файлом:</p>' +
      '<p><a class="btn sm" href="shop_lessons.sql" download>Скачать shop_lessons.sql</a></p>' +
      '<ol class="steps"><li>Открой phpMyAdmin → вкладка «Импорт».</li><li>Выбери файл shop_lessons.sql → «Вперёд».</li><li>Слева появится база shop_lessons (6 таблиц).</li></ol>' +
      '<p class="note" style="margin-top:10px">В дампе: categories (7), users (16), staff (8), products (20), orders (27), order_items (42).</p></div>' +
      '<div class="dbcard"><h3>Как подключиться</h3><ol class="steps">' +
      '<li><b>MySQL Workbench / DBeaver / HeidiSQL</b>: создай подключение с данными слева.</li>' +
      '<li><b>Консоль</b>: скопируй команду выше и запусти, пароль подставится автоматически.</li>' +
      '<li><b>phpMyAdmin в Docker</b>: укажи хост и порт из полей слева, пользователя и пароль — как в лекции «Готовим рабочее место».</li>' +
      '</ol></div>' +
      '<div class="dbcard"><h3>Важно</h3>' +
      '<p class="note warn">Это учебная база: логин и пароль видны всем посетителям сайта, не храни в ней личные данные. Бесплатный инстанс создан на 30 дней (до ' + esc((db.expiresAt || "").slice(0, 10)) + '), потом автоматически удалится. Для своей копии просто импортируй дамп в свой phpMyAdmin.</p>' +
      '<p class="note" style="margin-top:10px">Права у пользователя полные — можно смело тренироваться: CREATE TABLE, DROP, INSERT, UPDATE.</p></div>' +
      '</div>';
    app.innerHTML = html + '<div style="margin-top:20px">' + schemaPanelHtml() + '</div>';
    app.querySelectorAll(".copy").forEach(function (b) {
      b.addEventListener("click", function () { copyText(b.getAttribute("data-copy")); });
    });
    var cc = document.getElementById("copyConn");
    if (cc) cc.addEventListener("click", function () { copyText(conn); });
    var cu = document.getElementById("copyUri");
    if (cu) cu.addEventListener("click", function () { copyText(uri); });
  }

  /* ---------- старт ---------- */
  window.addEventListener("hashchange", route);
  route();
})();
