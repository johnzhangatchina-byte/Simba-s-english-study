(function () {
  "use strict";

  const CHAR = {
    simba: { name: "辛巴", role: "小队新队员" },
    nilo: { name: "妮萝", role: "电台队长" },
    reed: { name: "里德", role: "探路员" }
  };

  const KNOWN_AUDIO = {
    "audio/p1-w01-mon-0-hello.mp3": 1,
    "audio/p1-w01-tue-0-my-name-is-simba.mp3": 1,
    "audio/p1-w01-wed-0-i-m-ready.mp3": 1,
    "audio/p1-w01-wed-1-we-are-a-team.mp3": 1,
    "audio/p1-w01-wed-2-nice-to-meet-you.mp3": 1,
    "audio/p1-w01-thu-2-let-s-go-together.mp3": 1
  };

  const PHRASES = [
    { id: "p1-w01-wed-fp0", en: "Hello.", zh: "你好。", cue: "对着电台问好", image: "images/hello.webp", audio: "audio/p1-w01-mon-0-hello.mp3" },
    { id: "p1-w01-wed-fp1", en: "Please come in.", zh: "请进。", cue: "请队友进频道", image: "images/home.webp" },
    { id: "p1-w01-wed-fp2", en: "My name is Simba.", zh: "我叫 Simba。", cue: "指向自己", image: "images/name.webp", audio: "audio/p1-w01-tue-0-my-name-is-simba.mp3" },
    { id: "p1-w01-wed-fp3", en: "Nice to meet you.", zh: "很高兴认识你。", cue: "微笑点头", image: "images/meet.webp", audio: "audio/p1-w01-wed-2-nice-to-meet-you.mp3" },
    { id: "p1-w01-wed-fp4", en: "How are you?", zh: "你怎么样？", cue: "微笑询问", image: "images/meet.webp" },
    { id: "p1-w01-wed-fp5", en: "I'm fine, thank you.", zh: "我很好，谢谢。", cue: "点头微笑", image: "images/thank.webp" },
    { id: "p1-w01-wed-fp6", en: "This is my friend.", zh: "这是我的朋友。", cue: "介绍身边的人", image: "images/friends.webp" },
    { id: "p1-w01-wed-fp7", en: "I'm ready.", zh: "我准备好了。", cue: "举手", image: "images/ready.webp", audio: "audio/p1-w01-wed-0-i-m-ready.mp3" },
    { id: "p1-w01-wed-fp8", en: "We are a team.", zh: "我们是一个小队。", cue: "三人站一起", image: "images/team.webp", audio: "audio/p1-w01-wed-1-we-are-a-team.mp3" },
    { id: "p1-w01-wed-fp9", en: "Let's go together.", zh: "我们一起走吧。", cue: "招手前进", image: "images/go.webp", audio: "audio/p1-w01-thu-2-let-s-go-together.mp3" }
  ];

  const SCENES = {
    tent: {
      label: "电台帐篷",
      walls: {
        0: "images/game/fps-tent-radio.webp",
        90: "images/game/fps-tent-door.webp",
        180: "images/game/fps-tent-flap.webp",
        270: "images/game/fps-tent-crates.webp"
      }
    },
    yard: {
      label: "营地院子",
      walls: {
        0: "images/game/fps-yard-center.webp",
        90: "images/game/fps-yard-tent.webp",
        180: "images/game/fps-yard-home.webp",
        270: "images/game/fps-yard-crates.webp"
      }
    }
  };

  const WALL_Z = 1200;
  const NEAR_Z = 420;
  const FAR_Z = 980;
  const TALK_Z = 460;

  const fps = {
    active: false,
    lesson: null,
    practice: false,
    scene: "tent",
    yaw: 0,
    pitch: 0,
    stepIndex: 0,
    phase: "brief",
    talkLine: 0,
    first: "",
    asked: "",
    doneFlags: PHRASES.map(function () { return false; }),
    looked: 0,
    playToken: 0,
    celebrating: false,
    lastRecKind: "",
    actors: {
      nilo: { visible: false, yaw: -80, z: FAR_Z, pose: "idle" },
      reed: { visible: false, yaw: 80, z: FAR_Z, pose: "idle" }
    },
    moving: false,
    idleTimer: 0,
    hintTimer: 0
  };

  function S() { return window.SimbaSquad; }
  function esc(s) {
    if (S() && S().esc) return S().esc(s);
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function lesson() { return fps.lesson; }
  function step() { return STEPS[fps.stepIndex] || null; }
  function phrase() {
    const st = step();
    if (!st || st.phrase == null) return null;
    const p = PHRASES[st.phrase];
    if (p && p.audio && !KNOWN_AUDIO[p.audio]) {
      const copy = Object.assign({}, p);
      delete copy.audio;
      return copy;
    }
    return p || null;
  }
  function isActive() { return !!fps.active; }

  function workingLesson() {
    const base = fps.lesson || {};
    return Object.assign({}, base, {
      titleZh: "认识小队（练）",
      introZh: FPS_INTRO,
      phrases: PHRASES
    });
  }

  const FPS_INTRO = "今天用第一人称在营地里走一走、看一看，练习十句英语。左右滑动就能环顾，点发光的目标或「向前走」靠近队友。靠近了才开始说话。";

  const STEPS = [
    { id: "brief", kind: "brief", title: "新互动试玩", goal: "今天用第一人称，练习十句英语。" },
    { id: "look", kind: "look", scene: "tent", yaw: 0, title: "环顾帐篷", goal: "左右滑动屏幕，把帐篷看一遍。", hint: "用手指左右拖动画面，也可以点左边的箭头。" },
    { id: "radio", kind: "approach", scene: "tent", target: "radio", yaw: 0, title: "找到电台", goal: "转向电台桌，再点「向前走」或点发光的电台。", hint: "转到前面的电台桌，点发光的圆，或点「向前走」。", interactLabel: "拿起对讲机" },
    { id: "p-hello", kind: "talk", scene: "tent", target: "radio", yaw: 0, phrase: 0, npc: "nilo", radio: true, title: "任务 1 · Hello",
      dialogue: [{ who: "nilo", text: "辛巴，这里是妮萝。你能听到吗？先跟我说：Hello." }] },
    { id: "p-comein", kind: "talk", scene: "tent", target: "radio", yaw: 0, phrase: 1, npc: "nilo", radio: true, title: "任务 2 · Please come in",
      dialogue: [{ who: "nilo", text: "很好。现在请我进频道，说：Please come in." }] },
    { id: "choose", kind: "choose", scene: "tent", yaw: 90, title: "出帐篷", goal: "先去找谁？选一个人，走出帐篷。" },
    { id: "p-name", kind: "approach", scene: "yard", target: "first", phrase: 2, npc: "first", title: "任务 3 · My name is Simba",
      goal: "走到队友面前，介绍自己。",
      dialogue: [{ who: "first", text: "你好，辛巴。先告诉我你的名字。" }] },
    { id: "p-nice", kind: "talk", scene: "yard", target: "first", phrase: 3, npc: "first", title: "任务 4 · Nice to meet you",
      dialogue: [{ who: "first", text: "很高兴见到你。跟我说：Nice to meet you." }] },
    { id: "p-how", kind: "talk", scene: "yard", target: "first", phrase: 4, npc: "first", title: "任务 5 · How are you?",
      dialogue: [{ who: "first", text: "再问我一句：How are you?" }] },
    { id: "p-fine", kind: "talk", scene: "yard", target: "first", phrase: 5, npc: "first", title: "任务 6 · I'm fine, thank you",
      dialogue: [{ who: "first", text: "我也问问你。你可以回答：I'm fine, thank you." }] },
    { id: "p-friend", kind: "approach", scene: "yard", target: "second", phrase: 6, npc: "second", title: "任务 7 · This is my friend",
      goal: "走到另一位队友面前，介绍你的朋友。",
      dialogue: [{ who: "second", text: "你好。把你的朋友介绍给我吧。" }] },
    { id: "p-ready", kind: "approach", scene: "yard", target: "gather", phrase: 7, npc: "both", title: "任务 8 · I'm ready",
      goal: "走到院子中间，大家集合。",
      dialogue: [{ who: "nilo", text: "现在站到一起。准备好了就说：I'm ready." }] },
    { id: "p-team", kind: "talk", scene: "yard", target: "gather", phrase: 8, npc: "both", title: "任务 9 · We are a team",
      dialogue: [{ who: "reed", text: "我们一起说：We are a team." }] },
    { id: "p-go", kind: "talk", scene: "yard", target: "gather", phrase: 9, npc: "both", title: "任务 10 · Let's go together",
      dialogue: [{ who: "nilo", text: "好，出发吧。最后一句：Let's go together." }] },
    { id: "done", kind: "done", scene: "yard", yaw: 0, title: "今日完成", goal: "十句都练完了。" }
  ];

  function resolveNpc(id) {
    if (id === "first") return fps.first || "nilo";
    if (id === "second") return fps.first === "reed" ? "nilo" : "reed";
    return id;
  }

  function targetYaw(st) {
    st = st || step();
    if (!st) return fps.yaw;
    const t = st.target;
    if (t === "radio") return 0;
    if (t === "door") return 90;
    if (t === "first") return (fps.first || "nilo") === "nilo" ? -80 : 80;
    if (t === "second") return (fps.first || "nilo") === "nilo" ? 80 : -80;
    if (t === "gather") return 0;
    if (typeof st.yaw === "number") return st.yaw;
    return fps.yaw;
  }

  function angleDiff(a, b) {
    let d = ((a - b + 540) % 360) - 180;
    return d;
  }
  function facingTarget(st, limit) {
    return Math.abs(angleDiff(fps.yaw, targetYaw(st))) <= (limit || 28);
  }

  function popFx(text) {
    const stage = document.getElementById("fps-stage");
    if (!stage) return;
    const el = document.createElement("div");
    el.className = "fps-fx";
    el.textContent = text;
    stage.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 850);
  }

  function radioChirp() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!fps.audioCtx) fps.audioCtx = new Ctx();
      const ctx = fps.audioCtx;
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      g.gain.value = 0.045;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      o.stop(ctx.currentTime + 0.18);
    } catch (e) {}
  }

  function syncState() {
    const api = S();
    if (!api || !api.getState) return;
    const state = api.getState();
    state.view = "game";
    state.lesson = workingLesson();
    const ph = phrase();
    state.phraseIndex = ph ? PHRASES.indexOf(PHRASES.filter(function (x) { return x.id === ph.id; })[0]) : 0;
    if (ph) {
      const i = PHRASES.findIndex(function (x) { return x.id === ph.id; });
      if (i >= 0) state.phraseIndex = i;
    }
  }

  function resetRec() {
    const api = S();
    if (!api) return;
    const state = api.getState();
    const ph = phrase();
    state.view = "game";
    state.lesson = workingLesson();
    state.phraseIndex = ph ? PHRASES.findIndex(function (x) { return x.id === ph.id; }) : 0;
    state.revealZh = false;
    state.lastBlob = (ph && state.recordings && state.recordings[ph.id]) || null;
    if (!state.lastBlob) {
      state.scoreBand = 0;
      state.recMsg = "";
      state.recMsgKind = "";
    }
    state.recOn = false;
    fps.lastRecKind = "";
  }

  function applyWorld() {
    const world = document.getElementById("fps-world");
    if (world) {
      world.style.transform = "rotateX(" + (-fps.pitch).toFixed(2) + "deg) rotateY(" + (-fps.yaw).toFixed(2) + "deg)";
    }
    const needle = document.querySelector(".fps-compass i");
    if (needle) needle.style.transform = "translateX(-50%) rotate(" + fps.yaw.toFixed(1) + "deg)";
    ["nilo", "reed"].forEach(function (id) {
      const slot = document.querySelector('.fps-actor-slot[data-char="' + id + '"]');
      const a = fps.actors[id];
      if (!slot || !a) return;
      slot.hidden = !a.visible;
      slot.style.transform = "rotateY(" + a.yaw + "deg) translateZ(" + (-a.z) + "px) translateY(300px)";
      const btn = slot.querySelector(".fps-actor");
      if (btn) {
        btn.classList.toggle("target", isActorTarget(id));
        btn.classList.toggle("near", a.z <= TALK_Z + 40);
        btn.querySelectorAll("img").forEach(function (img) {
          img.classList.toggle("show", img.getAttribute("data-pose") === (a.pose || "idle"));
        });
      }
    });
    document.querySelectorAll(".fps-hotspot").forEach(function (hs) {
      const id = hs.getAttribute("data-hot");
      const show = shouldShowHotspot(id);
      hs.hidden = !show;
    });
    const go = document.getElementById("fps-go");
    if (go) {
      const st = step();
      const show = fps.phase === "navigate" && st && facingTarget(st, 30);
      go.hidden = !show;
    }
  }

  function isActorTarget(id) {
    const st = step();
    if (!st || (fps.phase !== "navigate" && fps.phase !== "interact")) return false;
    const t = st.target;
    if (t === "first") return id === resolveNpc("first");
    if (t === "second") return id === resolveNpc("second");
    if (t === "gather") return true;
    return false;
  }

  function shouldShowHotspot(id) {
    const st = step();
    if (!st) return false;
    if (fps.phase !== "navigate" && fps.phase !== "look") return id === "radio" && st.radio && fps.scene === "tent";
    if (id === "radio") return fps.scene === "tent" && (st.target === "radio" || st.id === "look");
    if (id === "door") return fps.scene === "tent" && (st.kind === "choose" || st.scene === "yard" || st.target === "door");
    return false;
  }

  function startIdle() {
    if (fps.idleTimer) return;
    fps.idleTimer = setInterval(function () {
      if (!fps.active || fps.phase === "talk" || fps.phase === "listen" || fps.phase === "speak") return;
      ["nilo", "reed"].forEach(function (id) {
        const a = fps.actors[id];
        if (!a.visible || a.z > FAR_Z - 20) return;
        if (Math.random() < 0.45) {
          const prev = a.pose;
          a.pose = id === "nilo" ? (Math.random() < 0.5 ? "radio" : "wave") : "wave";
          applyWorld();
          setTimeout(function () {
            if (a.pose !== "talk" && a.pose !== "thumbs") a.pose = "idle";
            applyWorld();
          }, 900);
        }
      });
    }, 3800);
  }
  function stopIdle() {
    if (fps.idleTimer) { clearInterval(fps.idleTimer); fps.idleTimer = 0; }
  }

  function setScene(name, yaw, done) {
    const next = function () {
      fps.scene = name;
      if (typeof yaw === "number") fps.yaw = yaw;
      fps.pitch = 0;
      layoutActors();
      const api = S();
      if (api && api.render) api.render();
      else { render(); afterRender(); }
      if (done) done();
    };
    const view = document.getElementById("fps-view");
    if (!view) { next(); return; }
    view.style.transition = "opacity 0.22s ease";
    view.style.opacity = "0.15";
    setTimeout(function () {
      next();
      requestAnimationFrame(function () {
        const v = document.getElementById("fps-view");
        if (v) { v.style.opacity = "1"; }
      });
    }, 180);
  }

  function layoutActors() {
    if (fps.scene === "tent") {
      fps.actors.nilo.visible = false;
      fps.actors.reed.visible = false;
      return;
    }
    const st = step();
    const t = st && st.target;
    function place(id, homeYaw, wantNear) {
      const a = fps.actors[id];
      a.visible = true;
      a.yaw = homeYaw;
      if (wantNear) a.z = Math.min(a.z, TALK_Z);
      else if (a.z < FAR_Z - 80 && t !== "gather") {
        /* keep current if already approached */
      } else a.z = FAR_Z;
      a.pose = a.pose || "idle";
    }
    const gather = t === "gather" || (st && st.npc === "both") || fps.phase === "done" || (step() && step().kind === "done");
    if (gather) {
      fps.actors.nilo.visible = true;
      fps.actors.nilo.yaw = -18;
      fps.actors.nilo.z = TALK_Z;
      fps.actors.reed.visible = true;
      fps.actors.reed.yaw = 18;
      fps.actors.reed.z = TALK_Z;
      return;
    }
    place("nilo", -80, t === "first" && resolveNpc("first") === "nilo" || t === "second" && resolveNpc("second") === "nilo");
    place("reed", 80, t === "first" && resolveNpc("first") === "reed" || t === "second" && resolveNpc("second") === "reed");
  }

  function walkActorIn(id, done) {
    const a = fps.actors[id];
    if (!a) { if (done) done(); return; }
    a.visible = true;
    a.pose = "wave";
    const from = a.z > TALK_Z ? a.z : FAR_Z;
    const to = TALK_Z;
    a.z = from;
    const t0 = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - t0) / 700);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      a.z = from + (to - from) * e;
      applyWorld();
      if (t < 1) requestAnimationFrame(tick);
      else {
        a.z = to;
        a.pose = "idle";
        applyWorld();
        if (done) done();
      }
    }
    requestAnimationFrame(tick);
  }

  function lookToward(yaw, done) {
    const from = fps.yaw;
    let delta = angleDiff(yaw, from);
    const t0 = performance.now();
    const dur = Math.min(700, 180 + Math.abs(delta) * 4);
    function tick(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      fps.yaw = from + delta * e;
      applyWorld();
      if (t < 1) requestAnimationFrame(tick);
      else {
        fps.yaw = yaw;
        applyWorld();
        if (done) done();
      }
    }
    requestAnimationFrame(tick);
  }

  function goForward() {
    if (fps.moving || fps.phase === "speak") return;
    const st = step();
    if (!st) return;
    if (fps.phase === "look") return;
    if (st.kind === "choose") {
      /* door */
      return;
    }
    if (!facingTarget(st, 35) && st.target) {
      lookToward(targetYaw(st));
      return;
    }
    if (st.scene && st.scene !== fps.scene) {
      fps.moving = true;
      setScene(st.scene, targetYaw(st), function () {
        fps.moving = false;
        approachCurrent();
      });
      return;
    }
    approachCurrent();
  }

  function approachCurrent() {
    const st = step();
    if (!st) return;
    if (st.kind === "look") return;
    const t = st.target;
    if (t === "radio") {
      fps.phase = "interact";
      const api = S();
      if (api && api.render) api.render();
      return;
    }
    if (t === "first" || t === "second") {
      const id = resolveNpc(t);
      fps.moving = true;
      lookToward(targetYaw(st), function () {
        walkActorIn(id, function () {
          fps.moving = false;
          beginTalk();
        });
      });
      return;
    }
    if (t === "gather") {
      fps.moving = true;
      lookToward(0, function () {
        let left = 2;
        function one() { if (--left <= 0) { fps.moving = false; beginTalk(); } }
        walkActorIn("nilo", one);
        walkActorIn("reed", one);
      });
    }
  }

  function beginTalk() {
    const st = step();
    if (!st) return;
    if (st.kind === "approach" && st.phrase == null && st.id === "radio") {
      fps.phase = "interact";
      const api = S();
      if (api && api.render) api.render();
      return;
    }
    if (st.phrase == null) { nextStep(); return; }
    fps.phase = "talk";
    fps.talkLine = 0;
    const who = resolveNpc(st.npc);
    if (who === "nilo" || who === "reed") {
      if (fps.actors[who]) fps.actors[who].pose = "talk";
    }
    if (who === "both") {
      fps.actors.nilo.pose = "talk";
      fps.actors.reed.pose = "wave";
    }
    hideHint();
    const api = S();
    resetRec();
    if (api && api.render) api.render();
    speakLine();
  }

  function speakLine() {
    const api = S();
    const st = step();
    if (!api || !st || !st.dialogue) return;
    const line = st.dialogue[fps.talkLine];
    if (!line) return;
    const who = resolveNpc(line.who);
    const token = ++fps.playToken;
    const text = line.text;
    api.sayZh(text).then(function () {
      if (token !== fps.playToken) return;
    });
  }

  function advanceTalk() {
    const st = step();
    if (!st || fps.phase !== "talk") return;
    fps.playToken += 1;
    if (st.dialogue && fps.talkLine < st.dialogue.length - 1) {
      fps.talkLine += 1;
      const api = S();
      if (api && api.render) api.render();
      speakLine();
      return;
    }
    beginListen();
  }

  async function beginListen() {
    const api = S();
    const ph = phrase();
    if (!api || !ph) { beginSpeak(); return; }
    fps.playToken += 1;
    const token = fps.playToken;
    fps.phase = "listen";
    const state = api.getState();
    state.revealZh = false;
    syncState();
    if (api.render) api.render();
    try {
      if (api.unlockAudio) api.unlockAudio();
      await api.playModel(ph);
    } catch (e) {}
    if (token !== fps.playToken) return;
    state.revealZh = true;
    if (api.render) api.render();
    try { await api.sayZh(ph.zh); } catch (e2) {}
    if (token !== fps.playToken) return;
    fps.phase = "invite";
    if (api.render) api.render();
  }

  function beginSpeak() {
    const api = S();
    if (!api) return;
    fps.playToken += 1;
    const state = api.getState();
    if (state.recOn) return;
    fps.phase = "speak";
    syncState();
    if (api.render) api.render();
    api.beginSpeakCapture();
  }

  function onRecResult(state) {
    if (fps.phase !== "speak") return;
    if (state.recMsgKind === "ok") {
      const st = step();
      const idx = st && st.phrase != null ? st.phrase : -1;
      if (idx >= 0 && !fps.doneFlags[idx]) {
        radioChirp();
        popFx("★ 好！");
        fps.doneFlags[idx] = true;
        fps.phase = "success";
        fps.celebrating = true;
        ["nilo", "reed"].forEach(function (id) {
          if (fps.actors[id].visible) fps.actors[id].pose = "thumbs";
        });
      }
    } else if (state.recMsgKind === "err") {
      popFx("再试一次");
    }
  }

  function nextStep() {
    const api = S();
    if (api && api.cancelRec) api.cancelRec();
    fps.playToken += 1;
    fps.celebrating = false;
    fps.stepIndex += 1;
    const st = step();
    if (!st || st.kind === "done") {
      finishDay();
      return;
    }
    enterStep();
  }

  function enterStep() {
    const st = step();
    if (!st) { finishDay(); return; }
    fps.talkLine = 0;
    fps.phase = (st.kind === "brief") ? "brief" : (st.kind === "look") ? "look" : (st.kind === "choose") ? "choose" : (st.kind === "talk") ? "talk" : "navigate";
    if (st.kind === "done") { finishDay(); return; }
    if (st.scene && st.scene !== fps.scene) {
      setScene(st.scene, typeof st.yaw === "number" ? st.yaw : targetYaw(st), function () {
        afterEnter();
      });
      return;
    }
    layoutActors();
    afterEnter();
  }

  function afterEnter() {
    const st = step();
    const api = S();
    if (st && st.kind === "talk") {
      beginTalk();
      return;
    }
    if (st && st.kind === "approach" && st.scene === fps.scene && (st.target === "first" || st.target === "second" || st.target === "gather")) {
      /* wait for player to walk, but auto-turn a little */
    }
    resetRec();
    if (api && api.render) api.render();
    else { render(); afterRender(); }
    startIdle();
    armHint();
  }

  function markLessonComplete() {
    const api = S();
    const les = fps.lesson;
    if (!api || !les || fps.practice) return;
    try {
      const p = api.loadProgress();
      if (p && p.completed && !p.completed[les.id]) {
        const at = (api.todayISO && api.todayISO()) || new Date().toISOString().slice(0, 10);
        p.completed[les.id] = { at: at, sticker: les.sticker || "radio" };
        if (api.saveProgress) api.saveProgress(p);
        else {
          try { localStorage.setItem("simba-squad-progress-v1", JSON.stringify(p)); } catch (e) {}
        }
      }
    } catch (e2) {}
  }

  function finishDay() {
    const api = S();
    if (api && api.cancelRec) api.cancelRec();
    fps.playToken += 1;
    fps.phase = "done";
    fps.stepIndex = STEPS.length - 1;
    fps.scene = "yard";
    fps.yaw = 0;
    fps.doneFlags = PHRASES.map(function () { return true; });
    fps.actors.nilo.visible = true;
    fps.actors.nilo.yaw = -18;
    fps.actors.nilo.z = TALK_Z;
    fps.actors.nilo.pose = "thumbs";
    fps.actors.reed.visible = true;
    fps.actors.reed.yaw = 18;
    fps.actors.reed.z = TALK_Z;
    fps.actors.reed.pose = "thumbs";
    markLessonComplete();
    if (api && api.render) api.render();
    const tip = (fps.lesson && fps.lesson.tip) || {};
    if (api && api.sayZh && tip.zh) api.sayZh(tip.zh);
  }

  function armHint() {
    if (fps.hintTimer) clearTimeout(fps.hintTimer);
    fps.hintTimer = setTimeout(function () {
      if (!fps.active) return;
      if (fps.phase === "speak" || fps.phase === "listen" || fps.phase === "talk") return;
      const st = step();
      if (st && st.hint) showHint(st.hint);
    }, 6000);
  }
  function showHint(text) {
    const el = document.getElementById("fps-hint");
    if (el) { el.textContent = text; el.hidden = false; }
  }
  function hideHint() {
    const el = document.getElementById("fps-hint");
    if (el) el.hidden = true;
  }

  function start(les, opts) {
    opts = opts || {};
    fps.active = true;
    fps.lesson = les;
    fps.practice = !!opts.practice;
    fps.scene = "tent";
    fps.yaw = 0;
    fps.pitch = 0;
    fps.stepIndex = 0;
    fps.phase = "brief";
    fps.talkLine = 0;
    fps.first = "";
    fps.asked = "";
    fps.doneFlags = PHRASES.map(function () { return false; });
    fps.looked = 0;
    fps.celebrating = false;
    fps.actors.nilo = { visible: false, yaw: -80, z: FAR_Z, pose: "idle" };
    fps.actors.reed = { visible: false, yaw: 80, z: FAR_Z, pose: "idle" };
    const api = S();
    if (api && api.cancelRec) api.cancelRec();
    document.body.classList.add("game-open", "fps-open");
    document.body.classList.remove("today-open");
    if (api && api.getState) {
      const state = api.getState();
      state.view = "game";
      state.lesson = workingLesson();
      state.phraseIndex = 0;
      state.recordings = {};
      state.lastBlob = null;
      state.recOn = false;
      state.revealZh = false;
    }
    preload();
    if (opts.screen === "play") {
      fps.stepIndex = 1;
      fps.phase = "look";
    }
    if (api && api.setBanner) api.setBanner();
    if (api && api.render) api.render();
    else { render(); afterRender(); }
  }

  function stop() {
    fps.active = false;
    if (lookCleanup) { lookCleanup(); lookCleanup = null; }
    stopIdle();
    if (fps.hintTimer) clearTimeout(fps.hintTimer);
    fps.playToken += 1;
    document.body.classList.remove("fps-open");
  }

  function preload() {
    Object.keys(SCENES).forEach(function (sc) {
      const walls = SCENES[sc].walls;
      Object.keys(walls).forEach(function (k) {
        const img = new Image();
        img.src = walls[k];
      });
    });
    ["nilo", "reed"].forEach(function (id) {
      const poses = id === "nilo" ? ["idle", "talk", "wave", "thumbs", "radio", "portrait"] : ["idle", "talk", "wave", "thumbs", "portrait"];
      poses.forEach(function (p) {
        const img = new Image();
        img.src = "images/game/" + id + "-" + p + ".webp";
      });
    });
    const h = new Image();
    h.src = "images/game/fps-hands-radio.webp";
  }

  function topBar() {
    return '<div class="fps-top"><div class="brand">认识小队（练）</div><div class="top-actions">' +
      '<button type="button" class="icon-btn" data-act="game-today">上一课</button>' +
      '<button type="button" class="icon-btn" data-act="game-year">全年课程</button></div></div>';
  }

  function stampsHtml() {
    let html = '<div class="fps-stamps" aria-label="今日十句">';
    for (let i = 0; i < 10; i++) {
      const st = STEPS.find(function (s) { return s.phrase === i; });
      const now = step() && step().phrase === i;
      html += '<span class="fps-stamp' + (fps.doneFlags[i] ? " done" : (now ? " now" : "")) + '">' +
        (fps.doneFlags[i] ? "★" : (i + 1)) + "</span>";
    }
    return html + "</div>";
  }

  function hudHtml() {
    const st = step() || {};
    const done = fps.doneFlags.filter(Boolean).length;
    const ph = phrase();
    const goal = st.goal || (ph && (fps.phase === "navigate" ? st.hint || ("走近队友，再说：" + ph.en) : "先听、再说：" + ph.en)) || st.hint || "左右滑动，走近目标。";
    return '<div class="fps-hud"><div class="row"><p class="kicker">' + esc(st.title || "新互动试玩") +
      "</p><span>" + done + " / 10</span></div>" +
      '<p class="goal">' + esc(goal) + "</p>" +
      stampsHtml() + "</div>";
  }

  function actorHtml(id) {
    const c = CHAR[id];
    const a = fps.actors[id];
    const poses = id === "nilo" ? ["idle", "talk", "wave", "thumbs", "radio"] : ["idle", "talk", "wave", "thumbs"];
    let html = '<div class="fps-actor-slot" data-char="' + id + '"' + (a.visible ? "" : " hidden") + ">";
    html += '<button type="button" class="fps-actor ' + id + '" data-act="fps-char-' + id + '" aria-label="' + esc(c.name) + '">';
    html += '<span class="who">' + esc(c.name) + "</span>";
    poses.forEach(function (p) {
      html += '<img data-pose="' + p + '" src="images/game/' + id + "-" + p + '.webp" alt="">';
    });
    html += "</button></div>";
    return html;
  }

  function wallsHtml() {
    const sc = SCENES[fps.scene] || SCENES.tent;
    let html = "";
    [0, 90, 180, 270].forEach(function (deg) {
      html += '<div class="fps-wall" style="background-image:url(\'' + sc.walls[deg] +
        '\');transform:rotateY(' + deg + "deg) translateZ(-" + WALL_Z + 'px)"></div>';
    });
    return html;
  }

  function hotspotsHtml() {
    let html = "";
    html += '<div class="fps-hotspot" data-hot="radio" style="transform:rotateY(0deg) translateZ(-780px) translateY(80px)">';
    html += '<button type="button" data-act="fps-hot-radio"><span class="ring"></span><span class="label">电台</span></button></div>';
    html += '<div class="fps-hotspot" data-hot="door" style="transform:rotateY(90deg) translateZ(-820px)">';
    html += '<button type="button" data-act="fps-hot-door"><span class="ring"></span><span class="label">出门</span></button></div>';
    return html;
  }

  function speakPanel() {
    const api = S();
    const state = api.getState();
    let html = "";
    html += '<div class="signal">';
    for (let b = 1; b <= 3; b++) {
      html += '<i class="bar s' + b + (state.scoreBand >= b ? " on" : "") + '"></i>';
    }
    html += "</div>";
    html += '<p class="cue">' + esc(api.speakCue ? api.speakCue() : "点一下开始录音") + "</p>";
    html += '<div class="level-meter" aria-hidden="true"><span class="meter-fill"></span></div>';
    if (state.recOn) html += '<p class="rec-live" role="status">正在录音</p>';
    html += '<button type="button" class="mic' + (state.recOn ? " rec" : "") + '" data-act="mic"' +
      (state.recOn ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" +
      (state.recOn ? "正在录音，再点一下结束" : "开始录音") + "</button>";
    if (state.recMsg) {
      html += '<p class="rec-msg' + (state.recMsgKind === "ok" ? " ok" : (state.recMsgKind === "err" ? " err" : "")) + '">' +
        esc(state.recMsg) + "</p>";
    }
    html += '<div class="row"><button class="secondary" data-act="play"' + (state.recOn ? " disabled" : "") + ">听示范</button>";
    html += '<button class="secondary" data-act="mine"' + (state.lastBlob && !state.recOn ? "" : " disabled") + ">听我的</button>";
    html += '<button class="secondary" data-act="compare"' + (state.lastBlob && !state.recOn ? "" : " disabled") + ">对比听听</button></div>";
    return html;
  }

  function dockHtml() {
    const api = S();
    const state = (api && api.getState && api.getState()) || { revealZh: false };
    const st = step() || {};
    const ph = phrase();
    let html = '<div class="fps-dock" id="fps-dock">';
    if (fps.phase === "brief") {
      html += '<p class="kicker">新互动试玩 · 第一人称</p>';
      html += '<h1 class="fps-title">认识小队（练）</h1>';
      html += '<p class="hint">' + esc(FPS_INTRO) + "</p>";
      html += '<div class="fps-cast">';
      ["simba", "nilo", "reed"].forEach(function (id) {
        const c = CHAR[id];
        html += '<div class="member"><img src="images/game/' + id + '-portrait.webp" alt="' + esc(c.name) + '">' +
          '<div class="nm">' + esc(c.name) + '</div><div class="rl">' + esc(c.role) + "</div></div>";
      });
      html += "</div>";
      html += '<button class="primary" data-act="fps-start">出发</button>';
      html += '<button class="ghost" data-act="game-year">返回课程表</button>';
    } else if (fps.phase === "look") {
      html += '<p class="kicker">环顾营地</p>';
      html += '<p class="hint">左右滑动画面，把帐篷看一遍。也可以点左边的箭头。</p>';
    } else if (fps.phase === "choose") {
      html += '<p class="kicker">先找谁？</p>';
      html += '<p class="hint">走出帐篷，先去见妮萝还是里德？两人会走到你面前。</p>';
      html += '<div class="fps-choice">';
      html += '<button type="button" class="fps-choice-btn" data-act="fps-choose-nilo"><img src="images/game/nilo-portrait.webp" alt="妮萝"><span>先找妮萝</span></button>';
      html += '<button type="button" class="fps-choice-btn" data-act="fps-choose-reed"><img src="images/game/reed-portrait.webp" alt="里德"><span>先找里德</span></button>';
      html += "</div>";
    } else if (fps.phase === "talk") {
      const line = (st.dialogue && st.dialogue[fps.talkLine]) || (st.dialogue && st.dialogue[0]);
      if (line) {
        const who = resolveNpc(line.who);
        const ch = CHAR[who] || CHAR.nilo;
        html += '<div class="fps-dialog" data-act="fps-advance" role="button" aria-label="继续对话">';
        html += '<img class="portrait" src="images/game/' + (who === "both" ? "nilo" : who) + '-portrait.webp" alt="' + esc(ch.name) + '">';
        html += '<div><p class="who-line">' + esc(ch.name) + "<small> " + esc(ch.role) + "</small></p>";
        html += '<p class="line">' + esc(line.text) + "</p>";
        html += '<p class="advance">点这里继续 ▸</p></div></div>';
      }
    } else if (fps.phase === "interact") {
      html += '<p class="kicker">' + esc(st.title || "靠近目标") + "</p>";
      html += '<p class="hint">' + esc(st.interactLabel ? "点「" + st.interactLabel + "」。" : "点一下，靠近目标。") + "</p>";
      html += '<button class="primary" data-act="fps-action">' + esc(st.interactLabel || "靠近") + "</button>";
    } else if (fps.phase === "listen") {
      html += '<p class="kicker">' + esc(st.title || "") + "</p>";
      html += '<p class="phrase">' + esc(ph && ph.en) + "</p>";
      html += '<p class="zh">' + (state.revealZh ? esc(ph && ph.zh) : "正在听英语…") + "</p>";
    } else if (fps.phase === "invite" || fps.phase === "speak" || fps.phase === "success") {
      html += '<p class="kicker">' + esc(st.title || "") + "</p>";
      html += '<p class="phrase">' + esc(ph && ph.en) + "</p>";
      html += '<p class="zh">' + (state.revealZh ? esc(ph && ph.zh) : "先听英语，或点「中文」看意思") + "</p>";
      if (fps.phase === "success") {
        html += '<p class="rec-msg ok" style="text-align:center;font-weight:800">任务完成 ★</p>';
        html += speakPanel();
        const last = st.phrase === 9;
        html += '<button class="primary" data-act="fps-next">' + (last ? "完成今日任务" : "下一句") + "</button>";
      } else if (fps.phase === "speak") {
        html += speakPanel();
      } else {
        html += '<p class="cue">' + esc((ph && ph.cue) || "先听，再说") + "</p>";
        html += '<button class="horn" data-act="play">再听一遍</button>';
        html += '<div class="row"><button class="secondary" data-act="slow">慢速</button>';
        html += '<button class="secondary" data-act="zh">中文</button></div>';
        html += '<button class="primary" data-act="to-speak">我听完了，开始说</button>';
      }
    } else if (fps.phase === "done") {
      const tip = (fps.lesson && fps.lesson.tip) || {};
      html += '<div class="fps-done-art">📡</div>';
      html += '<h1 class="fps-title">认识小队（练） 完成</h1>';
      html += stampsHtml();
      if (tip.titleZh) html += '<p class="kicker" style="margin-top:8px">' + esc(tip.titleZh) + "</p>";
      if (tip.en) html += '<p class="phrase" style="font-size:20px">' + esc(tip.en) + "</p>";
      if (tip.zh) html += '<p class="zh">' + esc(tip.zh) + "</p>";
      html += '<div class="row"><button class="secondary" data-act="play-tip-en">听英语</button>';
      html += '<button class="secondary" data-act="play-tip-zh">听中文</button></div>';
      html += '<button class="primary" data-act="game-continue">下一课</button>';
      html += '<button class="secondary" data-act="fps-again">再玩一次</button>';
      html += '<button class="ghost" data-act="game-year">打开全年课程</button>';
    } else {
      html += '<p class="kicker">' + esc(st.title || "") + "</p>";
      html += '<p class="hint" id="fps-hint-dock">' + esc(st.hint || st.goal || "转向目标，再向前走。") + "</p>";
    }
    html += "</div>";
    return html;
  }

  function render() {
    const app = document.getElementById("app");
    if (!app) return;
    document.body.classList.add("game-open", "fps-open");
    const api = S();
    const state = api ? api.getState() : { recOn: false, recMsgKind: "" };
    if (state && fps.phase === "speak" && !state.recOn) onRecResult(state);
    syncState();
    const st = step() || {};
    const showHands = !!(st.radio && (fps.phase === "talk" || fps.phase === "listen" || fps.phase === "invite" || fps.phase === "speak" || fps.phase === "interact" || fps.phase === "success"));
    let html = "";
    if (api && api.getState && api.getState().banner) html += '<div class="banner">' + esc(api.getState().banner) + "</div>";
    html += '<div class="fps-stage' + (fps.phase === "done" ? " done" : "") + '" id="fps-stage">';
    html += '<div class="fps-view" id="fps-view">';
    html += '<div class="fps-world" id="fps-world">';
    html += wallsHtml();
    html += hotspotsHtml();
    html += actorHtml("nilo") + actorHtml("reed");
    html += "</div></div>";
    html += '<div class="fps-vignette"></div>';
    html += '<div class="fps-hands' + (showHands ? " on" : "") + '"><img src="images/game/fps-hands-radio.webp" alt=""></div>';
    html += topBar();
    if (fps.phase !== "brief") html += hudHtml();
    if (fps.phase !== "brief" && fps.phase !== "done") {
      html += '<div class="fps-compass" aria-hidden="true"><i></i></div>';
      html += '<div class="fps-look-btns">';
      html += '<div class="row"><button type="button" data-act="fps-look-left" aria-label="向左看">◀</button>';
      html += '<button type="button" data-act="fps-look-right" aria-label="向右看">▶</button></div></div>';
      html += '<button type="button" class="fps-go" id="fps-go" data-act="fps-go">向前走</button>';
    }
    html += dockHtml();
    html += "</div>";
    app.innerHTML = html;
  }

  function afterRender() {
    applyWorld();
    bindLook();
    startIdle();
    if (fps.phase === "look" || fps.phase === "navigate") armHint();
  }

  let lookCleanup = null;
  function bindLook() {
    if (lookCleanup) { lookCleanup(); lookCleanup = null; }
    const view = document.getElementById("fps-view");
    if (!view) return;
    let dragging = false, lastX = 0, lastY = 0;
    function down(ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, a, .fps-dock, .fps-top, .fps-look-btns, .fps-go")) return;
      dragging = true;
      view.classList.add("dragging");
      const pt = ev.touches ? ev.touches[0] : ev;
      lastX = pt.clientX;
      lastY = pt.clientY;
    }
    function move(ev) {
      if (!dragging) return;
      const pt = ev.touches ? ev.touches[0] : ev;
      const dx = pt.clientX - lastX;
      const dy = pt.clientY - lastY;
      lastX = pt.clientX;
      lastY = pt.clientY;
      fps.yaw = (fps.yaw - dx * 0.22);
      fps.pitch = Math.max(-8, Math.min(10, fps.pitch + dy * 0.08));
      if (fps.phase === "look") {
        fps.looked += Math.abs(dx);
        if (fps.looked > 220) {
          dragging = false;
          popFx("看清楚了！");
          radioChirp();
          nextStep();
          return;
        }
      }
      applyWorld();
      if (ev.cancelable) ev.preventDefault();
    }
    function up() {
      dragging = false;
      view.classList.remove("dragging");
    }
    view.addEventListener("pointerdown", down);
    view.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    view.addEventListener("touchstart", down, { passive: true });
    view.addEventListener("touchmove", move, { passive: false });
    view.addEventListener("touchend", up);
    lookCleanup = function () {
      view.removeEventListener("pointerdown", down);
      view.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      view.removeEventListener("touchstart", down);
      view.removeEventListener("touchmove", move);
      view.removeEventListener("touchend", up);
    };
  }

  function onAct(act) {
    const api = S();
    const state = api ? api.getState() : null;
    if (act === "game-year" || act === "today-year") {
      stop();
      if (window.GameLesson) window.GameLesson.openHub();
      return true;
    }
    if (act === "game-today") {
      stop();
      if (window.GameLesson) window.GameLesson.goToday();
      return true;
    }
    if (act === "game-continue") {
      stop();
      if (window.GameLesson) window.GameLesson.onAct("game-continue");
      return true;
    }
    if (act === "fps-start") {
      fps.stepIndex = 1;
      enterStep();
      return true;
    }
    if (act === "fps-again") {
      start(fps.lesson, { practice: true });
      return true;
    }
    if (act === "fps-look-left") {
      fps.yaw -= 18;
      if (fps.phase === "look") fps.looked += 80;
      if (fps.phase === "look" && fps.looked > 220) { popFx("看清楚了！"); nextStep(); return true; }
      applyWorld();
      return true;
    }
    if (act === "fps-look-right") {
      fps.yaw += 18;
      if (fps.phase === "look") fps.looked += 80;
      if (fps.phase === "look" && fps.looked > 220) { popFx("看清楚了！"); nextStep(); return true; }
      applyWorld();
      return true;
    }
    if (act === "fps-go" || act === "fps-hot-radio" || act === "fps-hot-door" || act.indexOf("fps-char-") === 0) {
      if (act === "fps-hot-door" && fps.phase === "choose") return true;
      if (act === "fps-hot-radio" && (step() && step().target === "radio")) {
        if (fps.scene !== "tent") setScene("tent", 0, function () { lookToward(0, function () { approachCurrent(); }); });
        else { lookToward(0, function () { approachCurrent(); }); }
        return true;
      }
      if (act.indexOf("fps-char-") === 0) {
        const id = act.slice("fps-char-".length);
        if (fps.phase === "choose") { chooseFirst(id); return true; }
        const st = step();
        if (st && (resolveNpc(st.target) === id || st.target === "gather" || resolveNpc(st.npc) === id)) {
          goForward();
        }
        return true;
      }
      goForward();
      return true;
    }
    if (act === "fps-action") {
      const st = step();
      if (st && st.id === "radio") {
        radioChirp();
        popFx("电台已打开");
        nextStep();
        return true;
      }
      goForward();
      return true;
    }
    if (act === "fps-choose-nilo" || act === "fps-choose-reed") {
      chooseFirst(act === "fps-choose-nilo" ? "nilo" : "reed");
      return true;
    }
    if (act === "fps-advance") {
      advanceTalk();
      return true;
    }
    if (act === "fps-next") {
      if (state && state.recOn) return true;
      const st = step();
      if (st && st.phrase === 9) finishDay();
      else nextStep();
      return true;
    }
    if (act === "play") {
      if (state && state.recOn) return true;
      const ph = phrase();
      if (ph && api && api.playModel) api.playModel(ph, false);
      return true;
    }
    if (act === "slow") {
      if (state && state.recOn) return true;
      const ph = phrase();
      if (ph && api && api.playModel) api.playModel(ph, true);
      return true;
    }
    if (act === "zh") {
      const ph = phrase();
      if (ph && api) {
        const s = api.getState();
        s.revealZh = true;
        if (api.render) api.render();
        if (api.sayZh) api.sayZh(ph.zh);
      }
      return true;
    }
    if (act === "to-speak") {
      beginSpeak();
      return true;
    }
    if (act === "play-tip-en") {
      const tip = fps.lesson && fps.lesson.tip;
      if (tip && api && api.speak) api.speak(tip.en, "en-US", 0.92);
      return true;
    }
    if (act === "play-tip-zh") {
      const tip = fps.lesson && fps.lesson.tip;
      if (tip && api && api.sayZh) api.sayZh(tip.zh);
      return true;
    }
    if (act === "mine") {
      if (state && state.lastBlob && api.playBlob) api.playBlob(state.lastBlob);
      return true;
    }
    if (act === "compare") {
      const ph = phrase();
      if (state && state.lastBlob && ph && api.playCompare) api.playCompare(ph, state.lastBlob);
      return true;
    }
    return false;
  }

  function chooseFirst(who) {
    fps.first = who;
    radioChirp();
    popFx(who === "nilo" ? "先找妮萝！" : "先找里德！");
    fps.stepIndex += 1;
    const yaw = who === "nilo" ? -80 : 80;
    setScene("yard", yaw, function () {
      afterEnter();
    });
  }

  function preview(kind) {
    const api = S();
    const les = (api && api.getData && api.getData().lessons || []).find(function (l) { return l.id === "p1-w01-wed"; });
    start(les || fps.lesson || { id: "p1-w01-wed", titleZh: "认识小队（练）", sticker: "radio", tip: { titleZh: "准备好再出发", en: "Ready means you are listening and looking.", zh: "准备好了，就是在听、也在看。", image: "images/ready.webp" } }, { screen: "play" });
    if (kind === "brief") {
      fps.stepIndex = 0;
      fps.phase = "brief";
    } else if (kind === "look" || kind === "walk" || kind === "fp") {
      fps.stepIndex = 1;
      fps.phase = "look";
      fps.scene = "tent";
      fps.yaw = 25;
    } else if (kind === "choose") {
      fps.stepIndex = STEPS.findIndex(function (s) { return s.id === "choose"; });
      fps.phase = "choose";
      fps.scene = "tent";
      fps.yaw = 90;
    } else if (kind === "talk" || kind === "meet") {
      fps.first = "nilo";
      fps.stepIndex = STEPS.findIndex(function (s) { return s.id === "p-name"; });
      fps.phase = "talk";
      fps.talkLine = 0;
      fps.scene = "yard";
      fps.yaw = -72;
      fps.actors.nilo = { visible: true, yaw: -80, z: TALK_Z, pose: "talk" };
      fps.actors.reed = { visible: false, yaw: 80, z: FAR_Z, pose: "idle" };
    } else if (kind === "record" || kind === "success") {
      fps.first = "nilo";
      fps.stepIndex = STEPS.findIndex(function (s) { return s.id === "p-hello"; });
      fps.phase = "success";
      fps.doneFlags[0] = true;
      fps.scene = "tent";
      fps.yaw = 0;
      if (api && api.getState) {
        api.getState().revealZh = true;
        api.getState().recMsg = "说得清楚，这一句过关了！";
        api.getState().recMsgKind = "ok";
        api.getState().scoreBand = 3;
      }
    } else if (kind === "done" || kind === "tip") {
      fps.phase = "done";
      fps.stepIndex = STEPS.length - 1;
      fps.scene = "yard";
      fps.yaw = 0;
      fps.doneFlags = PHRASES.map(function () { return true; });
      fps.actors.nilo = { visible: true, yaw: -18, z: TALK_Z, pose: "thumbs" };
      fps.actors.reed = { visible: true, yaw: 18, z: TALK_Z, pose: "thumbs" };
    } else if (kind === "yard" || kind === "phone" || kind === "tablet") {
      fps.first = "nilo";
      fps.stepIndex = STEPS.findIndex(function (s) { return s.id === "p-name"; });
      fps.phase = "navigate";
      fps.scene = "yard";
      fps.yaw = -70;
      fps.actors.nilo = { visible: true, yaw: -80, z: 620, pose: "wave" };
      fps.actors.reed = { visible: true, yaw: 80, z: 860, pose: "idle" };
    }
    if (api && api.render) api.render();
    else { render(); afterRender(); }
  }

  window.FpsLesson = {
    start: start,
    stop: stop,
    isActive: isActive,
    render: render,
    afterRender: afterRender,
    onAct: onAct,
    preview: preview,
    phrases: PHRASES,
    finishDay: finishDay
  };
})();
