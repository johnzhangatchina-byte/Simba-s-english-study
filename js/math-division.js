(function () {
  "use strict";

  const STORE = "simba-division-progress-v1";
  const DATA_URL = "data/division-lessons.json";
  const $app = document.getElementById("app");

  const state = {
    data: null,
    view: "home", // home | lesson | explain | done
    lesson: null,
    index: 0,
    oral: { active: "q", q: "", r: "" },
    vert: null,
    spot: { stage: "judge" }, // judge | fix
    status: "",
    statusKind: "",
    message: "",
    showExplain: false,
    lastOk: false,
    advancing: false
  };

  const PRAISE = ["太棒了！", "对了！", "完全正确！", "算得很清楚！", "真会想！"];
  const RETRY = ["再想一想。", "差一点点，再试一次。", "看看口诀，再试一次。", "还不对，再来一次。"];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultProgress() {
    return { v: 1, completed: {}, current: null };
  }

  function loadProgress() {
    try {
      const p = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!p || typeof p !== "object") return defaultProgress();
      p.completed = p.completed || {};
      return p;
    } catch (e) {
      return defaultProgress();
    }
  }

  function saveProgress(p) {
    localStorage.setItem(STORE, JSON.stringify(p));
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function lessonById(id) {
    return (state.data.lessons || []).find(function (l) { return l.id === id; }) || null;
  }

  function nextIncomplete() {
    const p = loadProgress();
    const lessons = state.data.lessons || [];
    for (let i = 0; i < lessons.length; i++) {
      if (!p.completed[lessons[i].id]) return lessons[i];
    }
    return null;
  }

  function resumeIndex(lesson) {
    const p = loadProgress();
    if (p.current && p.current.dayId === lesson.id) {
      const n = Math.max(0, Math.min(p.current.index || 0, lesson.items.length));
      return n;
    }
    return 0;
  }

  function rememberPosition() {
    if (!state.lesson) return;
    const p = loadProgress();
    p.current = { dayId: state.lesson.id, index: state.index };
    saveProgress(p);
  }

  function markDayComplete() {
    const p = loadProgress();
    p.completed[state.lesson.id] = { at: todayISO() };
    if (p.current && p.current.dayId === state.lesson.id) p.current = null;
    saveProgress(p);
  }

  function typeLabel(item) {
    if (item.type === "oral") return "口算";
    if (item.type === "vertical") return "笔算竖式";
    if (item.type === "spot") return "找一找";
    return "练习";
  }

  function kindHint(item) {
    const k = item.kind || "";
    if (k.indexOf("mid") === 0 || k.indexOf("spot-mid") === 0) return "留意中间会不会商 0";
    if (k.indexOf("end") === 0 || k.indexOf("spot-end") === 0) return "留意末尾会不会商 0";
    if (k.indexOf("leading") === 0) return "先看首位够不够除";
    if (k === "table") return "可以想乘法口诀";
    if (k === "spot-ok") return "先判断对不对";
    return "";
  }

  /* ---------- long division session ---------- */

  function askMessage(sess) {
    const p = sess.partial;
    const d = sess.divisor;
    if (sess.expected === 0 && p === 0) {
      return "把 0 拉下来，0 除以 " + d + " 还是 0，这一位商几？";
    }
    if (sess.expected === 0) {
      return p + " 不够除以 " + d + "，这一位先商几占位？";
    }
    if (sess.extendNote) {
      return sess.extendNote + p + " 里面最多有几个 " + d + "？";
    }
    return p + " 里面最多有几个 " + d + "？";
  }

  function startVertical(dividend, divisor) {
    const sess = {
      digits: String(dividend).split("").map(Number),
      dividend: dividend,
      divisor: divisor,
      i: -1,
      partial: 0,
      started: false,
      qDigits: [],
      lines: [],
      phase: "ask",
      expected: null,
      tries: 0,
      message: "",
      extendNote: "",
      remainder: 0,
      highlight: [0, 0],
      brought: -1
    };
    advanceToAsk(sess);
    return sess;
  }

  function advanceToAsk(sess) {
    const notes = [];
    while (sess.i + 1 < sess.digits.length) {
      sess.i += 1;
      const d = sess.digits[sess.i];
      sess.partial = sess.partial * 10 + d;
      if (sess.qDigits.length) sess.brought = sess.i;
      const isLast = sess.i === sess.digits.length - 1;
      if (!sess.started && sess.partial < sess.divisor && !isLast) {
        notes.push(sess.partial + " 不够除以 " + sess.divisor + "，再看下一位。");
        continue;
      }
      sess.expected = Math.floor(sess.partial / sess.divisor);
      sess.phase = "ask";
      sess.tries = 0;
      sess.extendNote = notes.join("");
      sess.highlight = firstPartialRange(sess);
      sess.message = askMessage(sess);
      return;
    }
    sess.phase = "done";
    sess.remainder = sess.partial;
  }

  function firstPartialRange(sess) {
    const end = sess.i;
    let width = String(sess.partial).length;
    if (sess.partial === 0) width = 1;
    let start = end - width + 1;
    if (start < 0) start = 0;
    return [start, end];
  }

  function submitVertDigit(sess, n) {
    if (sess.phase !== "ask") return { ok: false, done: sess.phase === "done" };
    if (n !== sess.expected) {
      sess.tries += 1;
      let msg = RETRY[Math.min(sess.tries - 1, RETRY.length - 1)];
      if (sess.tries >= 2) msg += " " + askMessage(sess);
      if (sess.tries >= 3) {
        msg = "想一想 " + sess.divisor + " 的乘法口诀，哪一句最接近 " + sess.partial + "？";
      }
      if (sess.tries >= 4) {
        const prod = sess.expected * sess.divisor;
        msg = sess.divisor + "×" + sess.expected + "=" + prod + "，所以这一位商 " + sess.expected + "。再填一次吧。";
      }
      sess.message = msg;
      return { ok: false, done: false };
    }
    const prod = n * sess.divisor;
    const rem = sess.partial - prod;
    sess.qDigits.push({ index: sess.i, value: n });
    sess.lines.push({ kind: "prod", value: prod, endIndex: sess.i });
    sess.lines.push({ kind: "rule", endIndex: sess.i, width: Math.max(String(prod).length, String(sess.partial).length) });
    sess.lines.push({ kind: "diff", value: rem, endIndex: sess.i });
    sess.partial = rem;
    sess.started = true;
    sess.brought = -1;
    if (sess.i === sess.digits.length - 1) {
      sess.phase = "done";
      sess.remainder = rem;
      const q = sess.qDigits.map(function (x) { return x.value; }).join("").replace(/^0+(?=\d)/, "") || "0";
      sess.message = rem
        ? ("完成了！商是 " + q + "，余数是 " + rem + "。")
        : ("完成了！商是 " + q + "，没有余数。");
      sess.highlight = null;
      return { ok: true, done: true };
    }
    advanceToAsk(sess);
    return { ok: true, done: false };
  }

  function quotientOf(sess) {
    const s = sess.qDigits.map(function (x) { return x.value; }).join("");
    return parseInt(s, 10) || 0;
  }

  function digitCells(value, endIndex, cols) {
    const s = String(value);
    const cells = [];
    for (let c = 0; c < cols; c++) {
      const posFromEnd = endIndex - c;
      const idxInS = s.length - 1 - posFromEnd;
      // Wait, that's wrong. endIndex is the dividend column (0-based) where the last digit of value sits.
      // Column c should show s[s.length - 1 - (endIndex - c)] if that index is in range.
      const off = endIndex - c;
      const si = s.length - 1 - off;
      cells.push(si >= 0 && si < s.length ? s[si] : "");
    }
    return cells;
  }

  function renderVertical(sess) {
    const n = sess.digits.length;
    const cols = n; // dividend columns
    const qMap = {};
    sess.qDigits.forEach(function (q) { qMap[q.index] = q.value; });
    const askIndex = sess.phase === "ask" ? sess.i : -1;
    const hl = sess.highlight;

    let html = '<div class="vdiv-wrap"><div class="vdiv" style="grid-template-columns: 1.4em repeat(' + n + ', 1.15em)">';

    // quotient row
    html += '<div class="cell qcell"></div>';
    for (let c = 0; c < n; c++) {
      const cls = "cell qcell" + (c === askIndex ? " ask" : "");
      const val = Object.prototype.hasOwnProperty.call(qMap, c) ? qMap[c] : (c === askIndex ? "" : "");
      html += '<div class="' + cls + '">' + (val === "" || val == null ? "" : esc(val)) + "</div>";
    }

    // divisor + dividend
    html += '<div class="cell divisor-cell">' + esc(sess.divisor) + "</div>";
    for (let c = 0; c < n; c++) {
      const corner = c === 0 ? " corner-cell" : " bar-cell";
      const hlCls = (hl && c >= hl[0] && c <= hl[1] && sess.phase === "ask") ? " hl" : "";
      html += '<div class="cell' + corner + hlCls + '">' + esc(sess.digits[c]) + "</div>";
    }

    sess.lines.forEach(function (line, li) {
      if (line.kind === "rule") {
        html += '<div class="cell"></div>';
        for (let c = 0; c < n; c++) {
          const start = line.endIndex - line.width + 1;
          const on = c >= start && c <= line.endIndex;
          html += '<div class="cell' + (on ? " rule" : "") + '"></div>';
        }
        return;
      }
      const cells = digitCells(line.value, line.endIndex, n);
      html += '<div class="cell"></div>';
      // If this is the last diff line and a digit was brought down, show it
      const isLastDiff = line.kind === "diff" && li === sess.lines.length - 1;
      for (let c = 0; c < n; c++) {
        let v = cells[c];
        let extra = "";
        if (isLastDiff && sess.brought === c && sess.phase === "ask") {
          v = sess.digits[c];
          extra = " brought";
        } else if (isLastDiff && sess.phase === "ask" && sess.partial > 0) {
          // show already-written remainder digits plus brought down
        }
        const hlCls = (isLastDiff && hl && c >= hl[0] && c <= hl[1] && sess.phase === "ask") ? " hl" : "";
        html += '<div class="cell' + extra + hlCls + '">' + (v === "" ? "" : esc(v)) + "</div>";
      }
    });

    html += "</div></div>";
    return html;
  }

  /* ---------- speech ---------- */

  function speakText(text) {
    if (!text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------- views ---------- */

  function logoSvg() {
    return '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">' +
      '<rect x="6" y="8" width="40" height="48" rx="6" fill="#fff" stroke="#e16b2e" stroke-width="2.5"/>' +
      '<path d="M14 20h24M14 30h24M14 40h16" stroke="#f0c48a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="46" cy="46" r="14" fill="#2a8f73"/>' +
      '<text x="46" y="52" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">÷</text>' +
      "</svg>";
  }

  function topBar(rightHtml) {
    return '<div class="top"><div class="brand-wrap">' + logoSvg() +
      '<div class="brand">数学·除法专项<small>三年级 · 除数是一位数</small></div></div>' +
      (rightHtml || '<a class="link-back" href="index.html">返回英语课</a>') +
      "</div>";
  }

  function mnemonicBar(lesson) {
    const text = (lesson && lesson.mnemonic) || "";
    if (!text) return "";
    return '<div class="mnemonic"><p>' + esc(text) + "</p>" +
      (window.speechSynthesis ? '<button type="button" class="speak-btn" data-act="speak">读口诀</button>' : "") +
      "</div>";
  }

  function homeView() {
    const p = loadProgress();
    const lessons = state.data.lessons || [];
    const done = lessons.filter(function (l) { return p.completed[l.id]; }).length;
    const next = nextIncomplete();
    const currentId = (p.current && p.current.dayId) || (next && next.id) || (lessons[0] && lessons[0].id);
    let html = topBar();
    html += '<div class="hero">';
    html += "<h1>辛巴的除法小课程</h1>";
    html += '<p class="sub">每天一课，一共 10 天。重点练习三种容易出错的除法：首位不够除、商的中间带 0、商的末尾带 0。</p>';
    html += '<div class="progress-bar" aria-hidden="true"><span style="width:' + Math.round((done / lessons.length) * 100) + '%"></span></div>';
    html += '<p class="meta">已完成 ' + done + " / " + lessons.length + " 天</p>";
    if (next) {
      html += '<button type="button" class="primary" data-act="continue">';
      html += (p.current && p.current.dayId === next.id && (p.current.index || 0) > 0) ? "继续今天的练习" : ("开始第 " + next.day + " 天：" + esc(next.title));
      html += "</button>";
    } else {
      html += '<p class="sub" style="margin-top:14px">10 天都完成了！可以点下面任意一天再练一遍。</p>';
    }
    html += '<div class="day-grid" role="list">';
    lessons.forEach(function (l) {
      const isDone = !!p.completed[l.id];
      const isCur = l.id === currentId && !isDone;
      html += '<button type="button" class="day-cell' + (isDone ? " done" : "") + (isCur ? " current" : "") +
        '" data-act="open-' + esc(l.id) + '" role="listitem">';
      html += '<span class="n">' + (isDone ? "★" : l.day) + "</span>";
      html += '<span class="l">第' + l.day + "天</span></button>";
    });
    html += "</div></div>";
    html += '<div class="card" style="margin-top:16px"><h2>给家长</h2>';
    html += '<p class="sub">这是独立的数学除法练习页，不会改写英语课的进度。题目都经过验算。建议先按 1 到 10 天的顺序学，做完可以回来复习。</p></div>';
    return html;
  }

  function explainModal(lesson) {
    let html = '<div class="modal-bg" data-act="close-explain"><div class="modal" data-stop="1">';
    html += "<h2>" + esc(lesson.explainTitle || "今天怎么算") + "</h2>";
    html += '<p class="meta">' + esc(lesson.focusLabel || "") + "</p>";
    html += '<div class="explain"><ol>';
    (lesson.explainSteps || []).forEach(function (s) {
      html += "<li>" + esc(s) + "</li>";
    });
    html += "</ol></div>";
    if (lesson.example && lesson.example.dividend) {
      html += '<p class="sub" style="margin-top:14px">看一个例子：' +
        lesson.example.dividend + " ÷ " + lesson.example.divisor;
      const q = Math.floor(lesson.example.dividend / lesson.example.divisor);
      const r = lesson.example.dividend % lesson.example.divisor;
      html += " = " + q + (r ? (" …… " + r) : "") + "。</p>";
    }
    html += mnemonicBar(lesson);
    html += '<button type="button" class="primary" data-act="close-explain">我知道了</button>';
    html += "</div></div>";
    return html;
  }

  function numberPad(opts) {
    opts = opts || {};
    const showOk = opts.showOk !== false;
    let html = '<div class="pad" role="group" aria-label="数字键盘">';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) {
      html += '<button type="button" data-act="digit-' + n + '">' + n + "</button>";
    });
    html += '<button type="button" class="pad-del" data-act="del">删除</button>';
    html += '<button type="button" data-act="digit-0">0</button>';
    if (showOk) html += '<button type="button" class="pad-ok" data-act="ok">确定</button>';
    else html += '<button type="button" class="pad-ok" data-act="ok">确定</button>';
    html += "</div>";
    return html;
  }

  function oralFields(item) {
    const o = state.oral;
    let html = '<div class="fields">';
    html += '<div class="field"><span>商</span><button type="button" class="blank' +
      (o.active === "q" ? " on" : "") + '" data-act="focus-q">' + esc(o.q || " ") + "</button></div>";
    if (item.askRemainder) {
      html += '<div class="field"><span>余数</span><button type="button" class="blank' +
        (o.active === "r" ? " on" : "") + '" data-act="focus-r">' + esc(o.r === "" ? " " : o.r) + "</button></div>";
    }
    html += "</div>";
    return html;
  }

  function practiceView() {
    const lesson = state.lesson;
    const item = lesson.items[state.index];
    const total = lesson.items.length;
    let html = topBar('<button type="button" class="icon-btn" data-act="home">课程表</button>');
    html += '<div class="card feedback-host" id="work-card">';
    html += '<div class="problem-head"><span class="kicker">第 ' + lesson.day + " 天 · " +
      esc(typeLabel(item)) + '</span><span class="counter">' + (state.index + 1) + " / " + total + "</span></div>";
    html += "<h2>" + esc(lesson.title) + "</h2>";
    html += '<p class="meta">' + esc(lesson.focusLabel) + (kindHint(item) ? " · " + esc(kindHint(item)) : "") + "</p>";
    html += '<div class="toolbar">';
    html += '<button type="button" data-act="open-explain">看讲解</button>';
    html += "</div>";
    html += mnemonicBar(lesson);

    html += '<div class="practice-grid"><div class="work">';

    if (item.type === "oral") {
      html += '<p class="prompt">请口算，用下面的键盘填写答案</p>';
      html += '<p class="expr">' + item.dividend + " ÷ " + item.divisor + " = ？</p>";
      html += oralFields(item);
    } else if (item.type === "vertical") {
      html += '<p class="prompt">请按竖式一步一步填商</p>';
      html += '<p class="expr">' + item.dividend + " ÷ " + item.divisor + "</p>";
      html += renderVertical(state.vert);
      html += '<p class="hint">' + esc(state.vert.message || "") + "</p>";
    } else if (item.type === "spot") {
      html += '<div class="spot-card">';
      html += '<p class="prompt">请当小侦探，先看看这个答案对不对</p>';
      const shownQ = item.wrongQuotient;
      const shownR = item.wrongRemainder || 0;
      html += '<p class="wrong-ans">' + item.dividend + " ÷ " + item.divisor + " = " + shownQ +
        (item.askRemainder || shownR ? (" …… " + shownR) : "") + "</p>";
      if (state.spot.stage === "judge") {
        html += '<p class="spot-note">这是别人算出的答案。你觉得对不对？</p>';
        html += '<div class="choice">';
        html += '<button type="button" class="yes" data-act="spot-yes">是对的</button>';
        html += '<button type="button" class="no" data-act="spot-no">不对</button>';
        html += "</div>";
      } else {
        html += '<p class="spot-note">请写出正确的商' + (item.askRemainder ? "和余数" : "") + "。</p>";
        html += oralFields(item);
      }
      html += "</div>";
    }

    const st = state.status ? '<p class="status ' + esc(state.statusKind) + '">' + esc(state.status) + "</p>" : '<p class="status"></p>';
    html += st;

    if (state.lastOk) {
      html += '<button type="button" class="primary" data-act="next">下一题</button>';
    }

    html += "</div>"; // work

    const needPad = item.type === "oral" || item.type === "vertical" || (item.type === "spot" && state.spot.stage === "fix");
    if (needPad && !state.lastOk) {
      html += '<div class="pad-wrap">' + numberPad({ showOk: item.type !== "vertical" || true }) + "</div>";
    }

    html += "</div></div>";

    if (state.showExplain) html += explainModal(lesson);
    return html;
  }

  function doneView() {
    const lesson = state.lesson;
    const lessons = state.data.lessons || [];
    const next = lessons[lesson.day] || null; // day is 1-based, array 0-based: lessons[day] is next
    let html = topBar('<button type="button" class="icon-btn" data-act="home">课程表</button>');
    html += '<div class="card done-hero">';
    html += '<div class="big">★</div>';
    html += "<h1>第 " + lesson.day + " 天完成了</h1>";
    html += '<p class="sub">今天的题都做完了！给自己点个赞。</p>';
    html += '<div class="stars" aria-hidden="true">★★★★★</div>';
    html += mnemonicBar(lesson);
    html += '<p class="meta">记住这句口诀，下次遇见同样的题就不会漏写 0，也不会把商写错位。</p>';
    if (next) {
      html += '<button type="button" class="primary" data-act="open-' + esc(next.id) + '">进入第 ' +
        next.day + " 天：" + esc(next.title) + "</button>";
    } else {
      html += '<p class="sub" style="margin-top:14px">十天小课程全部完成，真棒！</p>';
    }
    html += '<button type="button" class="secondary" data-act="retry-day">再练一遍今天</button>';
    html += '<button type="button" class="ghost" data-act="home">回到课程表</button>';
    html += "</div>";
    return html;
  }

  function render() {
    if (!state.data) return;
    let html = "";
    if (state.view === "home") html = homeView();
    else if (state.view === "done") html = doneView();
    else html = practiceView();
    $app.innerHTML = html;
    bind();
    if (state.lastOk) {
      const card = document.getElementById("work-card");
      if (card) {
        card.classList.add("bounce");
        burstStars(card);
      }
    }
  }

  function burstStars(host) {
    const marks = ["★", "✦", "✶"];
    for (let i = 0; i < 5; i++) {
      const el = document.createElement("span");
      el.className = "star-fly";
      el.textContent = marks[i % marks.length];
      el.style.left = 40 + Math.random() * 20 + "%";
      el.style.top = 16 + Math.random() * 20 + "%";
      el.style.setProperty("--dx", (Math.random() * 80 - 40) + "px");
      el.style.animationDelay = (i * 40) + "ms";
      host.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1100);
    }
  }

  function shakeWork() {
    const card = document.getElementById("work-card");
    if (!card) return;
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
  }

  function bind() {
    $app.querySelectorAll("[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        if (btn.closest && btn.closest("[data-stop]") && ev.currentTarget.getAttribute("data-act") === undefined) return;
        ev.stopPropagation();
        onAct(btn.getAttribute("data-act"), ev);
      });
    });
    const bg = $app.querySelector(".modal-bg");
    if (bg) {
      bg.addEventListener("click", function (ev) {
        if (ev.target === bg) onAct("close-explain");
      });
    }
  }

  function startLesson(lesson, fromStart) {
    state.lesson = lesson;
    state.index = fromStart ? 0 : resumeIndex(lesson);
    if (state.index >= lesson.items.length) {
      state.view = "done";
      render();
      return;
    }
    state.view = "lesson";
    state.showExplain = fromStart || state.index === 0 && !loadProgress().completed[lesson.id];
    if (fromStart) {
      const p = loadProgress();
      p.current = { dayId: lesson.id, index: 0 };
      saveProgress(p);
      state.index = 0;
    }
    setupItem();
    render();
  }

  function setupItem() {
    const item = state.lesson.items[state.index];
    state.oral = { active: "q", q: "", r: "" };
    state.spot = { stage: "judge" };
    state.status = "";
    state.statusKind = "";
    state.lastOk = false;
    state.advancing = false;
    if (item.type === "vertical") {
      state.vert = startVertical(item.dividend, item.divisor);
    } else {
      state.vert = null;
    }
    rememberPosition();
  }

  function praise() {
    return PRAISE[Math.floor(Math.random() * PRAISE.length)];
  }

  function markCorrect(extra) {
    state.lastOk = true;
    state.status = praise() + (extra ? " " + extra : "");
    state.statusKind = "ok";
  }

  function markWrong(msg) {
    state.lastOk = false;
    state.status = msg || RETRY[0];
    state.statusKind = "bad";
    render();
    shakeWork();
  }

  function parseNum(s) {
    if (s === "" || s == null) return null;
    if (!/^\d+$/.test(s)) return null;
    return parseInt(s, 10);
  }

  function checkOral(item) {
    const q = parseNum(state.oral.q);
    if (q == null) {
      markWrong("先写出商。");
      return;
    }
    let r = 0;
    if (item.askRemainder) {
      r = parseNum(state.oral.r);
      if (r == null) {
        markWrong("这题还有余数，请把余数也写上。没有余数就写 0。");
        return;
      }
    }
    if (q === item.quotient && r === (item.askRemainder ? item.remainder : 0)) {
      let extra = "商是 " + item.quotient;
      if (item.askRemainder || item.remainder) extra += "，余数是 " + item.remainder + "。";
      else extra += "。";
      markCorrect(extra);
      render();
      return;
    }
    let msg = "再算一算。";
    if (q !== item.quotient && String(item.quotient).length !== String(q).length) {
      msg = "再看看商的位数对不对，中间或末尾有没有漏写 0。";
    } else if (item.askRemainder && q === item.quotient && r !== item.remainder) {
      msg = "商是对的，再看看余数。余数要比除数小。";
    }
    markWrong(msg);
  }

  function shownIsCorrect(item) {
    if (item.isCorrectShown) return true;
    const wr = item.wrongRemainder || 0;
    return item.wrongQuotient === item.quotient && wr === item.remainder;
  }

  function onSpotJudge(yes) {
    const item = state.lesson.items[state.index];
    const okShown = shownIsCorrect(item);
    if (yes && okShown) {
      markCorrect("这个答案是对的。");
      render();
      return;
    }
    if (!yes && !okShown) {
      state.spot.stage = "fix";
      state.status = (item.wrongNote || "对，这里有问题。") + " 请写出正确的答案。";
      state.statusKind = "ok";
      state.oral = { active: "q", q: "", r: "" };
      render();
      return;
    }
    if (yes && !okShown) {
      markWrong("再看看商的位数。中间或末尾会不会漏写了 0？");
      return;
    }
    markWrong("再算一遍，也许这个答案是对的。");
  }

  function goNext() {
    if (state.index + 1 >= state.lesson.items.length) {
      markDayComplete();
      state.view = "done";
      render();
      return;
    }
    state.index += 1;
    setupItem();
    render();
  }

  function addDigit(d) {
    const item = state.lesson.items[state.index];
    if (state.lastOk) return;
    if (item.type === "vertical") {
      const res = submitVertDigit(state.vert, d);
      if (res.ok && res.done) {
        const q = item.quotient;
        const r = item.remainder;
        let extra = "商是 " + q + (r ? "，余数是 " + r + "。" : "。");
        markCorrect(extra);
        render();
        return;
      }
      if (res.ok) {
        state.status = "对，继续下一位。";
        state.statusKind = "ok";
        render();
        return;
      }
      state.status = state.vert.message;
      state.statusKind = "bad";
      render();
      shakeWork();
      return;
    }
    const field = state.oral.active === "r" ? "r" : "q";
    const cur = state.oral[field];
    if (cur.length >= 6) return;
    state.oral[field] = cur + String(d);
    render();
  }

  function delDigit() {
    const item = state.lesson.items[state.index];
    if (state.lastOk || item.type === "vertical") return;
    const field = state.oral.active === "r" ? "r" : "q";
    state.oral[field] = String(state.oral[field] || "").slice(0, -1);
    render();
  }

  function onAct(act, ev) {
    if (!act) return;
    if (act === "home") {
      state.view = "home";
      state.lesson = null;
      render();
      return;
    }
    if (act === "continue") {
      const p = loadProgress();
      let les = null;
      if (p.current && p.current.dayId) les = lessonById(p.current.dayId);
      if (!les) les = nextIncomplete() || state.data.lessons[0];
      startLesson(les, false);
      return;
    }
    if (act === "open-explain") {
      state.showExplain = true;
      render();
      return;
    }
    if (act.indexOf("open-day-") === 0) {
      const id = act.slice(5);
      const les = lessonById(id);
      if (!les) return;
      const p = loadProgress();
      const fromStart = !p.current || p.current.dayId !== id;
      startLesson(les, fromStart);
      return;
    }
    if (act === "retry-day") {
      startLesson(state.lesson, true);
      return;
    }
    if (act === "close-explain") {
      state.showExplain = false;
      render();
      return;
    }
    if (act === "speak") {
      const text = (state.lesson && state.lesson.mnemonic) || "";
      speakText(text);
      return;
    }
    if (act === "focus-q") { state.oral.active = "q"; render(); return; }
    if (act === "focus-r") { state.oral.active = "r"; render(); return; }
    if (act.indexOf("digit-") === 0) {
      addDigit(parseInt(act.slice(6), 10));
      return;
    }
    if (act === "del") { delDigit(); return; }
    if (act === "ok") {
      if (state.lastOk) { goNext(); return; }
      const item = state.lesson.items[state.index];
      if (item.type === "vertical") {
        // ignore; digits submit immediately; 确定 can also be unused
        return;
      }
      checkOral(item);
      return;
    }
    if (act === "next") { goNext(); return; }
    if (act === "spot-yes") { onSpotJudge(true); return; }
    if (act === "spot-no") { onSpotJudge(false); return; }
  }

  function boot() {
    fetch(DATA_URL).then(function (res) {
      if (!res.ok) throw new Error("bad status");
      return res.json();
    }).then(function (data) {
      state.data = data;
      if ("serviceWorker" in navigator && window.isSecureContext) {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      }
      render();
    }).catch(function () {
      $app.innerHTML = '<div class="card"><h1>还没有打开课程</h1>' +
        '<p class="sub">请用浏览器打开这个网页，并确认 data/division-lessons.json 和页面在一起。如果是在电脑上，请先启动本地网页服务，不要只双击打开文件。</p>' +
        '<p class="meta"><a href="index.html">返回英语课</a></p></div>';
    });
  }

  boot();
})();
