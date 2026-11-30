/* 카페인영어 CafeInEnglish — 퀴즈 · 오답노트 · 필사 · 출력
   페이지마다 <script id="page-data" type="application/json"> 에 데이터가 들어 있어요. */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const L = ["A", "B", "C", "D", "E"];
  const DATA = (() => { try { return JSON.parse($("#page-data").textContent); } catch (e) { return {}; } })();

  /* ---------- 저장소 (방문자 브라우저에만 저장, 로그인 없음) ---------- */
  function makeStore(K) {
    let mem = {};
    const load = () => { try { const r = localStorage.getItem(K); return r ? JSON.parse(r) : {}; } catch (e) { return mem; } };
    const save = d => { mem = d; try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} };
    return { load, save };
  }
  const wrongDB = makeStore("cafein_wrong_v1");
  const copyDB = makeStore("cafein_copy_v1");
  const wrong = {
    all: () => wrongDB.load(),
    add(id, snap, picked) { const d = wrongDB.load(); const c = d[id]; d[id] = { ...snap, picked, count: (c ? c.count : 0) + 1, at: Date.now() }; wrongDB.save(d); },
    remove(id) { const d = wrongDB.load(); delete d[id]; wrongDB.save(d); },
    clear() { wrongDB.save({}); }
  };

  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800);
  }
  function routineDot() {
    let r = null, st = false;
    try { const s = JSON.parse(localStorage.getItem("ky_today_v1")) || {}, k = new Date((Math.floor((Date.now() / 1000 + 9 * 3600) / 86400)) * 864e5).toISOString().slice(0, 10); r = (s.days || {})[k]; st = (s.stamps || []).indexOf(k) > -1; } catch (e) {}
    const room = $(".room"); if (!room) return;
    let d = $(".rt-dot", room);
    const need = !st && !(r && r.l && r.s && r.r);
    if (need && !d) { d = document.createElement("span"); d.className = "rt-dot"; d.title = "오늘의 한 잔 루틴이 남았어요"; room.appendChild(d); }
    if (!need && d) d.remove();
  }
  document.addEventListener("ky-routine", routineDot);
  // 오른쪽 아래 + 버튼: 스크롤하는 동안 숨기고, 멈추면 다시 보이기 (메뉴가 열려 있을 땐 그대로)
  (function fabScroll() {
    const fab = $("#fab"); if (!fab) return;
    let t;
    addEventListener("scroll", () => {
      const m = $(".fab-main", fab); if (m && m.getAttribute("aria-expanded") === "true") return;
      fab.classList.add("fab-hide"); clearTimeout(t); t = setTimeout(() => fab.classList.toggle("fab-hide", top()), 600);
    }, { passive: true });
    // 폰 첫 화면(맨 위)에서는 버튼을 가리지 않게 숨겨 두고, 조금이라도 내리면 나타나요
    const top = () => innerWidth < 600 && scrollY < 120;
    fab.classList.toggle("fab-hide", top());
  })();
  // 홈: 루틴을 해 본 사람은 '내 진도' 카드, 처음이면 목표 고르기
  (function homeGoal() {
    const gp = $("#gp"); if (!gp) return;
    window.__gpOrig = gp.outerHTML;
    gp.addEventListener("click", e => { const a = e.target.closest("[data-goal]"); if (a && window.gtag) gtag("event", "goal_pick", { goal: a.dataset.goal, from: "home" }); });
    let s = null; try { s = JSON.parse(localStorage.getItem("ky_today_v1")) || null; } catch (e) {}
    const p = s && s.prog; if (!p || !(s.learned || []).length) return;
    const ICON = { talk: "speech-balloon", travel: "airplane", work: "laptop", life: "world-map", daily: "hot-beverage" }[p.src] || "hot-beverage";
    const img = $(".gp-c img", gp).getAttribute("src").replace(/icons\/[a-z-]+\.webp/, "icons/" + ICON + ".webp");
    const pct = p.t ? Math.round(p.n / p.t * 100) : 0;
    const todayKey = new Date((Math.floor((Date.now() / 1000 + 9 * 3600) / 86400)) * 864e5).toISOString().slice(0, 10);
    const doneToday = p.day === todayKey && p.done;
    const C2 = 2 * Math.PI * 19, arc = Math.max(pct, p.n ? 4 : 0) / 100 * C2;
    const ring = `<span class="gp-ring${doneToday ? " done" : ""}" aria-hidden="true"><svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="19" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="4"/><circle cx="22" cy="22" r="19" fill="none" stroke="#CDEB5B" stroke-width="4" stroke-linecap="round" stroke-dasharray="${arc.toFixed(1)} ${C2.toFixed(1)}" transform="rotate(-90 22 22)"/></svg>${doneToday ? '<svg class="ck" viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "<b>" + p.n + "</b>"}</span>`;
    gp.innerHTML = `<a class="gp-me" href="/notes/#routine">${ring}<span class="gp-t"><span class="gp-top"><b>${esc(p.name)}${p.streak ? " · 연속 " + p.streak + "일" : ""}</b></span><small><span class="gp-pre">${doneToday ? "오늘 도장 완료" : "오늘 말할 문장이 기다려요"}</span><span class="gp-cm">${p.t}개 중 ${p.n}개 말해 봄</span><span class="gp-sw" role="button" tabindex="0">다른 목표 고르기</span></small></span><span class="gp-sw gp-sw2" role="button" tabindex="0">목표 바꾸기 ⇄</span><span class="gp-bar"><i style="width:${Math.max(pct, p.n ? 3 : 0)}%"></i></span><span class="gp-cnt">${p.t}개 중 ${p.n}개 말해 봄</span><span class="gp-go">${doneToday ? "기록 보기 ✓" : p.n ? "이어서 말하기 →" : "첫 문장 시작 →"}</span></a>`;
    const html0 = gp.dataset.orig;
    const swGo = e => { e.preventDefault(); e.stopPropagation(); const w = gp.closest(".hm2"); if (w) w.classList.add("one"); location.href = "/#gp"; gp.outerHTML = window.__gpOrig; };
    $$(".gp-sw", gp).forEach(s => { s.onclick = swGo; s.onkeydown = e => { if (e.key === "Enter" || e.key === " ") swGo(e); }; });  // 카드(링크) 안에 있어도 이동 대신 목표 고르기로
  })();
  setTimeout(routineDot, 0);
  (() => {  // 화면 모드: 자동(시스템) · 라이트 · 다크 (2026-11-19)
    const d = document.documentElement, mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
    const pcq = window.matchMedia ? matchMedia("(min-width: 900px)") : null;  // PC는 항상 라이트 (2026-11-19)
    const get = () => { try { return localStorage.getItem("theme") || "auto"; } catch (e) { return "auto"; } };
    const apply = () => {
      const t = get(); d.classList.toggle("dark", (t === "dark" || (t === "auto" && !!mq && mq.matches)));
      const dl = document.getElementById("dark-css");  // 다크 CSS 파일: 고른 모드에 맞춰 받기
      if (dl) dl.media = t === "dark" ? "all" : t === "light" ? "not all" : "(prefers-color-scheme: dark)";  // 2026-11-26: PC도 라이트·다크
      const tc = document.querySelector('meta[name="theme-color"]'), top = $(".top");
      if (tc) tc.content = top ? getComputedStyle(top).backgroundColor : (d.classList.contains("dark") ? "#101012" : "#FFFFFF");
      $$(".th-seg button").forEach(b => { const on = b.dataset.th === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      // 모드 바꾼 직후 휴대폰 아래 탭이 이전 색으로 남는 문제: 탭 줄을 한 번 다시 그리기 (2026-11-26)
      const tb = $(".tabbar"), rp = () => { if (!tb) return; tb.style.display = "none"; void tb.offsetHeight; tb.style.display = ""; };
      requestAnimationFrame(() => requestAnimationFrame(rp)); setTimeout(rp, 350);
      // 아래 탭·위쪽 칸의 움직이는 선택 표시(.glide)는 처음 색을 복사해 두므로, 모드를 바꿀 때마다 다시 칠하게 알려요 (2026-12-01)
      const th = () => document.dispatchEvent(new Event("cafe-theme")); requestAnimationFrame(() => requestAnimationFrame(th)); setTimeout(th, 350);
    };
    const set = t => { try { t === "auto" ? localStorage.removeItem("theme") : localStorage.setItem("theme", t); } catch (e) {} apply(); };
    if (mq) (mq.addEventListener ? mq.addEventListener("change", apply) : mq.addListener(apply));
    if (pcq) (pcq.addEventListener ? pcq.addEventListener("change", apply) : pcq.addListener(apply));
    $$(".th-seg button").forEach(b => { b.onclick = () => set(b.dataset.th); });
    // 상단 달·해 버튼: 누를 때마다 반대 모드. 고른 모드가 시스템과 같아지면 다시 '자동'(시스템 따라가기)으로 (2026-11-20)
    $$(".theme-btn").forEach(b => { b.onclick = () => { const nd = !d.classList.contains("dark"), sys = !!mq && mq.matches; set(nd === sys ? "auto" : (nd ? "dark" : "light")); }; });
    apply();
  })();
  (() => { const tp = $(".top"); if (!tp) return; const f = () => tp.classList.toggle("scrolled", scrollY > 4); addEventListener("scroll", f, { passive: true }); f(); })();  // 휴대폰 알약 헤더: 내리면 위쪽이 배경색으로 흐려짐
  function updateBadge() {
    const n = Object.keys(wrong.all()).length;
    $$("#nav-badge,.tab-badge").forEach(b => { b.hidden = !n; b.textContent = n > 99 ? "99+" : n; });
    $$(".js-notes-count").forEach(x => { x.textContent = n || ""; x.dataset.n = n; });
    if (typeof alignNav === "function") alignNav();
  }

  /* ---------- 퀴즈 엔진 (글 퀴즈 / 오답 다시 풀기 공용) ---------- */
  function runQuiz(el, items, opt) {
    let i = 0, score = 0, graduated = 0, newWrong = 0;
    const review = opt.mode === "review";

    function render() {
      const d = items[i], n = items.length;
      el.innerHTML = `<div class="cq">
        <div class="cq-head"><span class="chip ${review ? "tip" : "expr"}">${review ? "오답 다시 풀기" : "오늘의 퀴즈"}</span><span class="cq-step">${i + 1} / ${n}</span></div>
        <div class="cq-bar"><i style="width:${(i / n) * 100}%"></i></div>
        <p class="cq-q">${esc(d.q)}</p><p class="cq-sub">${esc(d.sub || "")}</p>
        <div class="cq-opts">${d.options.map((t, k) => `<button class="cq-opt" data-k="${k}"><b>${L[k]}</b><span>${esc(t)}</span></button>`).join("")}</div>
        <div class="fb"></div></div>`;
      $$(".cq-opt", el).forEach(b => b.onclick = () => pick(+b.dataset.k));
    }

    function pick(k) {
      const d = items[i], right = k === d.answer;
      $$(".cq-opt", el).forEach((b, j) => { b.disabled = true; b.classList.add(j === d.answer ? "ok" : j === k ? "bad" : "dim"); });
      let extra = "";
      if (right) {
        score++;
        if (review) { wrong.remove(d.id); graduated++; extra = `<div class="saved" style="color:var(--ok)">오답노트에서 졸업했어요!</div>`; }
      } else {
        const snap = { q: d.q, sub: d.sub, options: d.options, answer: d.answer, explain: d.explain, mnemonic: d.mnemonic, tag: d.tag,
          postTitle: d.postTitle || DATA.title, postUrl: d.postUrl || DATA.url, cat: d.cat || DATA.cat, catName: d.catName || DATA.catName };
        wrong.add(d.id, snap, k); newWrong++;
        extra = `<div class="saved">오답노트에 저장했어요. 나중에 다시 풀 수 있어요.</div>`;
      }
      updateBadge();
      const last = i === items.length - 1;
      $(".fb", el).innerHTML = `
        <div class="cq-fb ${right ? "ok" : "bad"}">
          <strong>${right ? "정답이에요!" : `아쉬워요! 정답은 ${L[d.answer]}`}</strong>${esc(d.explain)}
          <div class="mn"><b class="lbl">연상법</b> ${esc(d.mnemonic)}</div>${extra}
        </div>
        <button class="btn primary next" style="margin-top:12px">${last ? "결과 보기" : "다음 문제 →"}</button>`;
      const nx = $(".next", el);
      nx.onclick = () => { i++; i < items.length ? render() : result(); };
      nx.focus({ preventScroll: true });
    }

    function result() {
      const n = items.length, perfect = score === n;
      if (review) {
        const left = Object.keys(wrong.all()).length;
        el.innerHTML = `<div class="cq"><div class="cq-result">
          
          <div class="cq-score">${graduated}개 졸업!</div>
          <p class="cq-msg">${left ? `아직 ${left}개가 남았어요. 연상법을 한 번 더 읽고 다시 도전해 보세요.` : "오답노트를 모두 졸업했어요. 대단해요!"}</p>
          <div class="cq-cta">
            <a class="btn primary" href="/notes/">오답노트로 돌아가기</a>
            <a class="btn ghost" href="/">새 표현 배우러 가기</a>
            ${DATA.kakao ? `<a class="btn kakao" href="${DATA.kakao}" target="_blank" rel="noopener">매일 아침 표현 하나, 카톡으로 받기<img class="kk-ic" src="/assets/kakao-talk.png" alt="" width="24" height="22"></a>` : ""}
          </div></div></div>`;
        return;
      }
      const links = (DATA.links || []).map(l => `<a href="${l.href}"><span class="en">${esc(l.en || l.label)}</span><span class="ko">${esc(l.ko || "")}</span><span class="ar" aria-hidden="true">→</span></a>`).join("");
      el.innerHTML = `<div class="cq"><div class="cq-result">
        
        <div class="cq-score">${n}문제 중 ${score}개 정답</div>
        <p class="cq-msg">${perfect ? "완벽해요! 이제 이 표현은 완전히 내 거예요." : `틀린 ${newWrong}문제는 오답노트에 모아뒀어요. 연상법으로 다시 복습해 보세요.`}</p>
        <div class="cq-cta">
          ${newWrong ? `<a class="btn primary" href="/notes/">내 공부방에서 복습하기 (${Object.keys(wrong.all()).length})</a>` : ""}
          ${links ? `<p class="nx-h">NEXT · 이어서 배우기</p><div class="nx">${links}</div>` : ""}
          ${DATA.kakao ? `<a class="btn kakao" href="${DATA.kakao}" target="_blank" rel="noopener">매일 아침 표현 하나, 카톡으로 받기<img class="kk-ic" src="/assets/kakao-talk.png" alt="" width="24" height="22"></a>` : ""}
        </div>
        <button class="btn danger again">다시 풀어보기</button>
      </div></div>`;
      $(".again", el).onclick = () => { i = 0; score = 0; newWrong = 0; render(); };
    }
    render();
  }

  /* ---------- 오답노트 페이지 ---------- */
  // 오답노트: 문제부터 떠올리기 → 눌러서 정답·해설·발음 → 이 문제 다시 풀기 / 복습에 담기
  let wnOpen = {}, AMAP = null;
  const amapLoad = () => AMAP ? Promise.resolve(AMAP) : fetch("/assets/amap.json").then(r => r.json()).then(m => (AMAP = m)).catch(() => (AMAP = {}));
  const agoTxt = t => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? "오늘" : d === 1 ? "어제" : d + "일 전"; };
  const hasEn = t => /[A-Za-z]{2,}/.test(t || "");
  // 복습에 담을 문장 고르기: 빈칸 문제는 빈칸을 채운 영어 문장, 정답이 영어 문장이면 그 문장, 정답이 한국어 뜻이면 문제 속 영어 표현
  function keepOf(d) {
    const ans = (d.options || [])[d.answer] || "", q = d.q || "";
    if (d.sub && d.sub.includes("___") && hasEn(d.sub)) return { en: d.sub.replace(/_{2,}/, ans).replace(/\s+/g, " ").trim(), ko: "빈칸 채우기: " + d.sub };
    if (hasEn(ans)) return { en: ans, ko: q };
    const m = q.match(/["“']([^"”']*[A-Za-z][^"”']*)["”']/) || q.match(/([A-Za-z][A-Za-z' ,.?!]{2,}[A-Za-z.?!])/);
    return m ? { en: m[1].trim(), ko: ans } : null;
  }
  const WSPK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  function renderNotes(root) {
    const data = wrong.all();
    const ids = Object.keys(data).sort((a, b) => data[b].count - data[a].count || data[b].at - data[a].at);
    if (!ids.length) {
      root.innerHTML = `<div class="empty"><p>오답노트가 비어 있어요.<br>퀴즈에서 틀린 문제가 여기에 자동으로 모여요.</p></div>
        <a class="btn primary" href="/category/expr/">글 읽고 퀴즈 풀러 가기</a>`;
      return;
    }
    const tagCount = {}, tagUrl = {};
    ids.forEach(id => { const t = data[id].tag || "기타"; tagCount[t] = (tagCount[t] || 0) + data[id].count; tagUrl[t] = data[id].postUrl; });
    const weak = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0][0];
    const S = (() => { try { return JSON.parse(localStorage.getItem("ky_today_v1")) || {}; } catch (e) { return {}; } })(), srs = S.srs || {};
    const card = id => {
      const d = data[id], open = !!wnOpen[id], ans = (d.options || [])[d.answer] || "", mine = (d.options || [])[d.picked] || "";
      const kt = keepOf(d), keepable = !!kt, kept = keepable && !!srs[kt.en];
      const au = AMAP && (AMAP[ans] || (kt && AMAP[kt.en]));
      return `<div class="wc" data-id="${esc(id)}"><div class="wc-m"><div class="tg">${d.catName ? `<span>${esc(d.catName)}</span>` : ""}${d.tag ? `<span>${esc(d.tag)}</span>` : ""}</div><span><em>${d.count}번 틀림</em> · ${agoTxt(d.at || Date.now())}</span></div>
<p class="wc-k">먼저 떠올려 보세요</p><p class="wc-q">${esc(d.q)}${d.sub && d.sub.includes("___") ? `<br><span class="wc-sub">${esc(d.sub)}</span>` : ""}</p>
${open ? `<div class="wc-a"><div class="mine"><b>내가 고른 답</b><span>${esc(mine)}</span></div><div class="right"><b>정답</b><span>${esc(ans)}</span>${au ? `<button type="button" class="rt-spk" data-wn="play" data-a="${au}" aria-label="정답 발음 듣기">${WSPK}</button>` : ""}</div></div>
<div class="wc-why">${d.explain ? `<p>${esc(d.explain)}</p>` : ""}${d.mnemonic ? `<p><b class="lbl">연상법</b>${esc(d.mnemonic)}</p>` : ""}</div>`
        : `<button type="button" class="wc-open" data-wn="open"><i>?</i>눌러서 정답 확인하기</button>`}
<div class="wc-b${keepable ? "" : " one"}"><button type="button" class="k" data-wn="retry">이 문제 다시 풀기</button>${keepable ? `<button type="button" data-wn="keep"${kept ? " disabled class=\"on\"" : ""}>${kept ? "✓ 복습에 담김" : "복습에 담기"}</button>` : ""}</div>
<a class="wc-src" href="${esc(d.postUrl || "/category/expr/")}">원래 글 다시 보기${d.postTitle || d.title ? " · " + esc(d.postTitle || d.title) : ""}</a></div>`;
    };
    root.innerHTML = `<div class="wns"><p class="wns-t">다시 풀 문제 <b>${ids.length}개</b> · 자주 틀린 유형 <b>${esc(weak)}</b>${tagUrl[weak] ? ` · <a href="${tagUrl[weak]}">관련 글</a>` : ""}</p><button type="button" class="wns-go retry">${ids.length}문제 다시 풀기</button></div>
      <div class="review"></div>
      <div class="note-list wl${ids.length > 1 ? " two" : ""}">${ids.map(card).join("")}</div>
      <button class="btn danger clear">오답노트 전체 비우기</button>`;
    if (!AMAP) amapLoad().then(() => { if (root.isConnected && $(".wl", root)) renderNotes(root); });
    const startQuiz = list => {
      $(".wns", root).hidden = true; $(".note-list", root).hidden = true; $(".clear", root).hidden = true;
      runQuiz($(".review", root), list.map(id => ({ id, ...data[id] })), { mode: "review" });
      $(".review", root).scrollIntoView({ block: "start", behavior: "smooth" });
    };
    $(".retry", root).onclick = () => startQuiz(ids);
    $(".note-list", root).onclick = ev => {
      const b = ev.target.closest("[data-wn]"); if (!b) return;
      const id = b.closest(".wc").dataset.id, d = data[id], act = b.dataset.wn;
      if (act === "open") { wnOpen[id] = 1; try { window.gtag && gtag("event", "wrong_reveal"); } catch (e) {} renderNotes(root); return; }
      if (act === "play") { new Audio(b.dataset.a).play().catch(() => {}); return; }
      if (act === "retry") { startQuiz([id]); return; }
      if (act === "keep") {
        const kt = keepOf(d); if (!kt) return; const DAY = Math.floor((Date.now() / 1000 + 9 * 3600) / 86400);
        let T; try { T = JSON.parse(localStorage.getItem("ky_today_v1")) || {}; } catch (e) { T = {}; }
        T.srs = T.srs || {};
        if (!T.srs[kt.en]) T.srs[kt.en] = { st: 0, due: DAY + 1, en: kt.en, ko: kt.ko, a: (AMAP && AMAP[kt.en]) || "", p: d.postUrl || "", t: (d.postTitle || d.title || "").slice(0, 40), at: DAY };
        try { localStorage.setItem("ky_today_v1", JSON.stringify(T)); } catch (e) {}
        try { window.gtag && gtag("event", "wrong_keep"); } catch (e) {}
        toast("내일 오늘의 복습에서 다시 만나요"); renderNotes(root);
      }
    };
    // 실수로 다 지우지 않게: 한 번 누르면 확인 문구로 바뀌고, 3초 안에 한 번 더 눌러야 비워져요
    const clr = $(".clear", root); let armed = 0;
    clr.onclick = () => {
      if (!armed) { armed = setTimeout(() => { armed = 0; clr.classList.remove("armed"); clr.textContent = "오답노트 전체 비우기"; }, 3000); clr.classList.add("armed"); clr.textContent = `정말 ${ids.length}문제를 다 지울까요? 한 번 더 누르면 비워져요`; return; }
      clearTimeout(armed); wrong.clear(); updateBadge(); renderNotes(root); toast("오답노트를 비웠어요");
    };
  }

  /* ---------- 사유의 문장: 필사 · 빈칸 복기 · 나의 한 줄 ---------- */
  const norm = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, "");
  const copy = {
    all: () => copyDB.load(),
    rec(id, snap, patch) { const d = copyDB.load(); const c = d[id] || { count: 0, best: 0 }; d[id] = { ...c, ...snap, ...patch(c), at: Date.now() }; copyDB.save(d); }
  };

  function copyMode(pane, q, id, snap) {
    pane.innerHTML = `<textarea placeholder="위 영어 문장을 보면서 그대로 따라 써 보세요"></textarea>
      <div class="row"><button class="btn primary check">채점하기</button></div><div class="res"></div>`;
    $(".check", pane).onclick = () => {
      const src = q.en.split(/\s+/), a = src.map(norm);
      const b = $("textarea", pane).value.split(/\s+/).map(norm).filter(Boolean);
      const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
      for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      const hit = new Set(); let i = 0, j = 0;
      while (i < a.length && j < b.length) { if (a[i] === b[j]) { hit.add(i); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
      const acc = Math.round(hit.size / a.length * 100), extra = Math.max(0, b.length - hit.size);
      copy.rec(id, snap, c => ({ count: c.count + 1, best: Math.max(c.best, acc) }));
      try { window.gtag && gtag("event", "copy_done", { acc }); } catch (e) {}
      $(".res", pane).innerHTML = `
        <div class="diff">${src.map((w, k) => `<span class="w ${hit.has(k) ? "hit" : "miss"}">${esc(w)}</span>`).join(" ")}</div>
        <div class="acc">${acc === 100 ? "완벽해요! 필사 노트에 담았어요." : `정확도 ${acc}% · 빨간 단어를 다시 확인해 보세요${extra ? ` (불필요한 단어 ${extra}개)` : ""}`}</div>`;
    };
  }

  function blankMode(pane, q) {
    const left = [...q.blanks];
    const parts = q.en.split(/(\s+)/).map(tok => {
      const k = left.findIndex(bw => norm(tok) === bw);
      if (k < 0) return esc(tok);
      const ans = left.splice(k, 1)[0];
      const tail = tok.slice(tok.toLowerCase().indexOf(ans) + ans.length);
      return `<input class="blank" data-a="${ans}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="빈칸">${esc(tail)}`;
    });
    pane.innerHTML = `<div class="blanks">${parts.join("")}</div>
      <div class="row"><button class="btn primary check">확인하기</button><button class="btn ghost hint">힌트 (첫 글자)</button></div><div class="res"></div>`;
    const inputs = $$("input.blank", pane);
    $(".hint", pane).onclick = () => inputs.forEach(n => { if (!n.value) n.placeholder = n.dataset.a[0] + "…"; });
    $(".check", pane).onclick = () => {
      let ok = 0;
      inputs.forEach(n => { const g = norm(n.value) === n.dataset.a; n.classList.toggle("ok", g); n.classList.toggle("bad", !g); if (g) ok++; });
      try { window.gtag && gtag("event", "blank_done", { ok, n: inputs.length }); } catch (e) {}
      $(".res", pane).innerHTML = `<div class="acc">${ok === inputs.length ? "전부 떠올렸어요! 이제 이 문장은 내 거예요." :
        `${inputs.length}개 중 ${ok}개 · 빨간 칸을 다시 떠올려 보세요 (정답: ${inputs.filter(n => !n.classList.contains("ok")).map(n => n.dataset.a).join(", ")})`}</div>`;
    };
  }

  function initThink() {
    const rec = copy.all();
    $$(".quote[data-i]").forEach(card => {
      const q = DATA.quotes[+card.dataset.i], id = card.dataset.id, pane = $(".pane", card);
      const snap = { en: q.en, ko: q.ko, title: DATA.title, speaker: DATA.speaker, url: DATA.url };
      const modes = { copy: () => copyMode(pane, q, id, snap), blank: () => blankMode(pane, q) };
      $$(".tabs button", card).forEach(b => b.onclick = () => { $$(".tabs button", card).forEach(x => x.classList.toggle("on", x === b)); modes[b.dataset.mode](); });
      const note = $("textarea.note", card);
      if (rec[id] && rec[id].note) note.value = rec[id].note;
      $(".save-note", card).onclick = () => { copy.rec(id, snap, () => ({ note: note.value.trim() })); try { window.gtag && gtag("event", "note_save", { from: "think" }); } catch (e) {} toast("나의 한 줄을 저장했어요"); };
      modes.copy();
      const wb = $(".qwr", card), wr = $(".qwr-b", card);
      if (wb && wr) {
        const tog = o => { wr.hidden = !o; wb.setAttribute("aria-expanded", String(o)); wb.classList.toggle("open", o); };
        wb.onclick = () => tog(wr.hidden);
        if (rec[id] && (rec[id].note || rec[id].count)) tog(true);  // 써 둔 기록이 있으면 펼쳐서 보여 줘요
      }
    });
  }

  // 필사 노트: 한국어 보고 떠올리기 → 눌러서 영어 확인·듣기 → 나의 한 줄 → 복습에 담기 (카드 하나에서)
  const gaE = (n, p) => { try { window.gtag && gtag("event", n, p || {}); } catch (e) {} };
  const SPK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const KDAY = () => Math.floor((Date.now() / 1000 + 9 * 3600) / 86400);
  const tdLoad = () => { try { return JSON.parse(localStorage.getItem("ky_today_v1")) || {}; } catch (e) { return {}; } };
  const tdSave = v => { try { localStorage.setItem("ky_today_v1", JSON.stringify(v)); } catch (e) {} };
  let cnOpen = {}, cnEdit = null, cnAudio = null;
  function renderCopyNotes(root) {
    const d = copy.all(), ids = Object.keys(d).sort((a, b) => d[b].at - d[a].at);
    $("#copy-count") && ($("#copy-count").textContent = ids.length);
    if (!ids.length) {
      root.innerHTML = `<div class="empty"><p>아직 필사한 문장이 없어요.<br>사유의 문장을 따라 쓰면 여기에 나만의 문장집이 쌓여요.</p></div><a class="btn primary cn-go" href="/category/think/">사유의 문장 보러 가기</a>`;
      $(".cn-top", root.parentNode)?.remove();
      return;
    }
    const QA = DATA.qa || {}, srs = tdLoad().srs || {};
    const kept = ids.filter(id => srs[d[id].en]).length;
    const md = t => { const x = new Date(t + 9 * 3600e3); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`; };
    let top = $(".cn-top", root.parentNode);
    if (!top) { top = document.createElement("div"); top.className = "cn-top"; root.before(top); }
    const allOpen = ids.every(id => cnOpen[id]);
    top.innerHTML = `<span>문장 <b>${ids.length}개</b>${kept ? ` · 복습에 담긴 문장 <b>${kept}개</b>` : ""}</span><button type="button" class="cn-all">${allOpen ? "전체 가리기" : "전체 보기"}</button>`;
    root.innerHTML = ids.map(id => {
      const r = d[id], open = !!cnOpen[id], a = QA[r.en], k = !!srs[r.en];
      const meta = [r.count ? `필사 ${r.count}회` : "", r.at ? md(r.at) : ""].filter(Boolean).join(" · ");
      const my = cnEdit === id
        ? `<div class="cn-my ed"><b class="lbl">나의 한 줄</b><textarea rows="2" maxlength="200" placeholder="떠오른 생각을 한 줄 남겨 보세요">${esc(r.note || "")}</textarea><button type="button" data-cn="save">저장</button></div>`
        : `<div class="cn-my${r.note ? "" : " none"}"><b class="lbl">나의 한 줄</b><span>${r.note ? esc(r.note) : "떠오른 생각을 한 줄 남겨 보세요"}</span><button type="button" data-cn="edit">${r.note ? "수정" : "쓰기"}</button></div>`;
      return `<div class="cn" data-id="${esc(id)}"><div class="cn-m"><b>${esc(r.speaker || r.title || "")}</b><span>${meta}</span></div>
<p class="cn-k">한국어를 보고 영어로 떠올려 보세요</p><p class="cn-ko">${esc(r.ko)}</p>
${open ? `<div class="cn-en"><p>${esc(r.en)}</p>${a ? `<button type="button" class="rt-spk" data-cn="play" data-a="${a}" aria-label="원어민 발음 듣기">${SPK}</button>` : ""}</div>`
        : `<button type="button" class="cn-en hid" data-cn="open"><span class="ph"><i>?</i>눌러서 영어 문장 확인하기</span></button>`}
${my}
<div class="cn-a"><button type="button" class="k${k ? " on" : ""}" data-cn="keep"${k ? " disabled" : ""}>${k ? "✓ 복습에 담김" : "복습에 담기"}</button><a class="g" href="${esc(r.url || "/category/think/")}">다시 필사하기</a></div></div>`;
    }).join("");
    if (!root.dataset.bound) {
      root.dataset.bound = 1;
      root.addEventListener("click", ev => {
        const b = ev.target.closest("[data-cn]"); if (!b) return;
        const card = b.closest(".cn"), id = card.dataset.id, r = copy.all()[id]; if (!r) return;
        const act = b.dataset.cn;
        if (act === "open") { cnOpen[id] = 1; gaE("copy_reveal"); renderCopyNotes(root); const a = (DATA.qa || {})[r.en]; if (a) { cnAudio && cnAudio.pause(); cnAudio = new Audio(a); cnAudio.play().catch(() => {}); } return; }
        if (act === "play") { cnAudio && cnAudio.pause(); cnAudio = new Audio(b.dataset.a); cnAudio.play().catch(() => {}); gaE("copy_listen"); return; }
        if (act === "edit") { cnEdit = id; renderCopyNotes(root); const t = $(`.cn[data-id="${CSS.escape(id)}"] textarea`, root); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } return; }
        if (act === "save") { const t = $("textarea", card); copy.rec(id, {}, () => ({ note: t.value.trim(), at: r.at })); cnEdit = null; gaE("note_save", { from: "notes" }); toast("나의 한 줄을 저장했어요"); renderCopyNotes(root); return; }
        if (act === "keep") {
          const S = tdLoad(); S.srs = S.srs || {};
          if (!S.srs[r.en]) S.srs[r.en] = { st: 0, due: KDAY() + 1, en: r.en, ko: r.ko, a: (DATA.qa || {})[r.en] || "", p: r.url || "", t: (r.title || "").slice(0, 40), at: KDAY() };
          tdSave(S); gaE("copy_keep"); toast("내일 오늘의 복습에서 다시 만나요"); renderCopyNotes(root); return;
        }
      });
      root.parentNode.addEventListener("click", ev => {
        if (!ev.target.closest(".cn-all")) return;
        const all = Object.keys(copy.all()), open = all.every(i => cnOpen[i]);
        cnOpen = {}; if (!open) all.forEach(i => cnOpen[i] = 1);
        renderCopyNotes(root);
      });
    }
  }

  /* ---------- 영상: 썸네일 먼저 · 구간 듣기 · 반복 · 속도 · 따라오는 영상 ---------- */
  function initVideo() {
    const box = $(".video-embed[data-vid]"); if (!box) return;
    const slot = $(".video-slot"), facade = $(".v-facade", box), vid = box.dataset.vid;
    let player = null, ready = false, creating = false, started = false, dismissed = false;
    let seg = null, timer = null, rate = 1, queued = null, apiLoading = false;

    // 플레이어 API는 가볍게 미리 받아 두고, 실제 영상(무거운 부분)은 누를 때 불러와요
    function loadAPI() {
      if (apiLoading || (window.YT && YT.Player)) return; apiLoading = true;
      const tag = document.createElement("script"); tag.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(tag);
    }
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
    idle(loadAPI);
    ["pointerdown", "touchstart", "scroll"].forEach(ev => addEventListener(ev, loadAPI, { once: true, passive: true }));

    function create() {
      if (creating) return; creating = true;
      box.classList.add("loading");
      player = new YT.Player("yt", {
        videoId: vid, host: "https://www.youtube.com",
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            ready = true; box.classList.remove("loading"); box.classList.add("live");
            player.setPlaybackRate(rate);
            const q = queued; queued = null; q ? q() : player.playVideo();
          },
          onStateChange: ev => { if (ev.data === 1) { started = true; updateFloat(); } }
        }
      });
    }
    function withPlayer(fn) {
      if (soon()) { stopSeg(); box.classList.remove("nudge"); void box.offsetWidth; box.classList.add("nudge"); return; }
      if (ready) return fn();
      queued = fn;
      if (window.YT && YT.Player) create();
      else { loadAPI(); window.onYouTubeIframeAPIReady = create; }
    }
    // 공개 전 영상(video_from): 그때까진 썸네일만 보여 주고, 시간이 지나면 다시 빌드 없이 바로 재생돼요
    const from = Date.parse(box.dataset.from || ""), soon = () => from && Date.now() < from;
    if (soon()) {
      box.classList.add("soon");
      const s = document.createElement("span"); s.className = "v-soon";
      s.textContent = new Date(from).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short", timeZone: "Asia/Seoul" }) + " 영상 공개 예정이에요";
      facade.appendChild(s);
    }
    facade.onclick = () => withPlayer(() => player.playVideo());

    function markLine(ct) {  // 장면 듣기 중: 지금 말하는 줄을 표시
      const sc = seg && seg.btn && seg.btn.closest(".box.scene, .ex li");
      const root = sc && (sc.matches("li") ? sc.closest(".ex") : sc);
      if (!root) return;
      root.querySelectorAll("li").forEach(li => {
        const v = li.querySelector(".say-v");
        const on = !!v && ct >= +v.dataset.t - 0.15 && ct < +v.dataset.end;
        li.classList.toggle("speaking", on);
      });
    }
    function stopSeg() {
      $$(".pv2 .ex li.speaking").forEach(x => x.classList.remove("speaking"));
      clearInterval(timer); timer = null; seg = null;
      $$(".sh-play.on").forEach(b => { b.classList.remove("on"); const c = b.querySelector(".cnt"); c && c.remove(); });
    }
    function playSeg(t, end, n, btn) {
      stopSeg();
      seg = { t, end, left: n, btn, since: Date.now() }; btn.classList.add("on");
      const cnt = document.createElement("span"); cnt.className = "cnt"; btn.appendChild(cnt);
      const show = () => { cnt.textContent = n > 1 ? ` ${n - seg.left + 1}/${n}` : ""; };
      show();
      withPlayer(() => {
        if (!seg) return;
        seg.since = Date.now();
        player.setPlaybackRate(rate); player.seekTo(t, true); player.playVideo();
        started = true; updateFloat();
        timer = setInterval(() => {
          if (!seg || Date.now() - seg.since < 700) return;          // 이동 직후엔 시간이 바로 안 바뀌어요
          if (player.getPlayerState() !== 1) return;                 // 재생 중일 때만 셉니다
          const ct = player.getCurrentTime();
          markLine(ct);
          if (ct >= seg.end || ct < seg.t - 1.5) {
            seg.left--;
            if (seg.left > 0) { show(); seg.since = Date.now(); player.seekTo(seg.t, true); player.playVideo(); }
            else { player.pauseVideo(); stopSeg(); }
          }
        }, 150);
      });
    }
    $$(".sh-play").forEach(b => b.onclick = () => {
      if (b.classList.contains("on")) { ready && player.pauseVideo(); stopSeg(); return; }
      playSeg(+b.dataset.t, +b.dataset.end, +b.dataset.n, b);
    });
    $$(".spd").forEach(b => b.onclick = () => {
      rate = +b.dataset.r; $$(".spd").forEach(x => x.classList.toggle("on", x === b));
      if (ready) player.setPlaybackRate(rate);
    });

    // 스크롤해도 영상이 따라오도록 (재생을 시작한 뒤에만)
    let past = false;
    function headerH() { const h = $(".top"); return h ? h.getBoundingClientRect().height : 0; }
    function updateFloat() {
      const on = past && started && !dismissed;
      box.classList.toggle("float", on);
      document.documentElement.style.setProperty("--hdr", headerH() + "px");
      // PC: 본문 영상 자리 크기 그대로 상단에 고정 (위치·너비를 영상 자리에서 가져와요)
      const r = slot.getBoundingClientRect(), st = document.documentElement.style;
      st.setProperty("--vx", r.left + "px"); st.setProperty("--vw", r.width + "px"); st.setProperty("--vh", r.width * 9 / 16 + "px");
      document.documentElement.classList.toggle("v-floating", on);
    }
    const io = new IntersectionObserver(([en]) => {
      past = !en.isIntersecting && en.boundingClientRect.top < 0;
      if (en.isIntersecting) dismissed = false;
      updateFloat();
    }, { rootMargin: `-${Math.round(headerH())}px 0px 0px 0px` });
    io.observe(slot);
    $(".v-close").onclick = () => { dismissed = true; updateFloat(); };
    addEventListener("resize", updateFloat);
    addEventListener("resize", updateFloat);
  }

  /* ---------- 공유 · 링크 복사 ---------- */
  async function copyText(v) {
    try { await navigator.clipboard.writeText(v); return true; } catch (e) {
      const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) {} t.remove(); return ok;
    }
  }
  function initShare() {
    const url = location.origin + location.pathname;
    const title = DATA.title ? `${DATA.title} | 카페인영어` : document.title;
    $$(".js-copylink").forEach(b => b.onclick = async () => { await copyText(url); toast("링크를 복사했어요"); });
    $$(".js-share").forEach(b => b.onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title, url }); } catch (e) {} return; }
      await copyText(url); toast("링크를 복사했어요");
    });
  }

  /* ---------- 예문 원어민 음성 듣기 ----------
     원어민 음성 파일(mp3)이 있으면 그걸 재생하고, 없을 때만 브라우저 영어 음성으로 읽어요.
     같은 버튼을 한 번 더 누르면 천천히(0.75배) 들려줘요. */
  function initSpeak() {
    const files = DATA.audio || {};
    const hasTTS = "speechSynthesis" in window;
    const icon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
    const audio = new Audio(); audio.preload = "none";
    let curBtn = null;
    const off = () => { $$(".say-btn.on").forEach(x => x.classList.remove("on")); curBtn = null; };
    audio.onended = off;

    // 브라우저 음성: 한국어 음성이 영어를 읽어 깨지지 않도록 영어(미국) 음성을 직접 골라요
    let voice = null;
    const PREF = [/Google US English/i, /Samantha/i, /Ava/i, /Aria.*Natural/i, /Jenny.*Natural/i, /Microsoft (Aria|Jenny|Guy)/i, /Alex/i];
    function pickVoice() {
      if (!hasTTS) return;
      const en = speechSynthesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang));
      const all = en.length ? en : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      voice = PREF.map(r => all.find(v => r.test(v.name))).find(Boolean) || all.find(v => v.localService) || all[0] || null;
    }
    if (hasTTS) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

    $$(".ex li .en").forEach(el => {
      if (el.querySelector(".say-v")) return;  // 장면 카드 줄은 원본 영상으로 들어요
      const full = el.textContent.replace(/\s+/g, " ").trim();
      const text = full.replace(/→.*$/, "").trim();
      const file = files[full];
      if (!/[a-zA-Z]/.test(text) || /[가-힣]/.test(text) || (!file && !hasTTS)) return;  // 한글이 섞인 줄(소제목 등)은 스피커 없음
      const b = document.createElement("button");
      b.className = "say-btn"; b.type = "button"; b.setAttribute("aria-label", "원어민 발음 듣기"); b.innerHTML = icon;
      let n = 0;
      b.onclick = () => {
        const slow = n++ % 2 === 1;                       // 1번째 보통 · 2번째 천천히 · 3번째 보통 …
        audio.pause(); if (hasTTS) speechSynthesis.cancel();
        $$(".say-btn.on").forEach(x => x.classList.remove("on")); b.classList.add("on"); curBtn = b;
        if (file) {
          if (!audio.src.endsWith(file)) audio.src = file;
          audio.currentTime = 0; audio.playbackRate = slow ? 0.75 : 1;
          if ("preservesPitch" in audio) audio.preservesPitch = true;
          audio.play().catch(off);
        } else {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = "en-US"; if (voice) u.voice = voice; u.rate = slow ? 0.7 : 0.95;
          u.onend = u.onerror = off;
          speechSynthesis.speak(u);
        }
      };
      el.appendChild(b);
    });
  }

  /* ---------- B안(2026-11-25): 예문·장면 문장을 누르면 그 줄을 들려줘요 (아이콘 대신) ---------- */
  function initTapSay() {
    // 스피커 표시가 혼자 다음 줄로 떨어지지 않게 마지막 단어와 묶기
    $$(".pv2 .ex li .en").forEach(en => {
      const b = en.querySelector(":scope > .say-btn, :scope > .say-v"); if (!b) return;
      const prev = b.previousSibling; if (!prev) return;
      const w = document.createElement("span"); w.className = "nw";
      if (prev.nodeType === 3) {
        const t = prev.textContent.replace(/\s+$/, ""), k = t.lastIndexOf(" ");
        prev.textContent = k >= 0 ? t.slice(0, k + 1) : "";
        w.textContent = k >= 0 ? t.slice(k + 1) : t;
      } else { en.insertBefore(w, prev); w.appendChild(prev); }
      en.insertBefore(w, b); w.appendChild(b);
    });
    $$(".pv2 .ex li").forEach(li => {
      if (!li.querySelector(".en")) return;
      li.tabIndex = 0; li.setAttribute("role", "button");
      // 누른 곳의 문장을 들려줘요: 대답 칸(.rep-a)을 누르면 대답, 그 밖은 이 줄의 첫 문장 (2026-11-26)
      const go = ev => { const ra = ev && ev.target && ev.target.closest && ev.target.closest(".rep-a");
        const b = (ra && ra.querySelector(".say-v, .say-btn")) || li.querySelector(":scope > .en .say-v, :scope > .en .say-btn") || li.querySelector(".say-v, .say-btn"); if (!b) return;
        $$(".pv2 .ex li.playing").forEach(x => x.classList.remove("playing")); li.classList.add("playing");
        setTimeout(() => li.classList.remove("playing"), 2500); b.click(); };
      li.addEventListener("click", ev => { if (ev.target.closest("a, button:not(.say-btn):not(.say-v)")) return; if (ev.target.closest(".say-btn, .say-v")) return; go(ev); });
      li.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } });
    });
  }


  /* ---------- 세관 질문 카드 cq (2026-11-26): 내 상황 고르기 · 품목 칩 · 듣기 먼저 모드 ---------- */
  function initCq() {
    $$(".cq-btns").forEach(g => g.addEventListener("click", ev => {
      const b = ev.target.closest("button[data-p]"); if (!b) return;
      const sec = g.closest(".cq");
      $$("button[data-p]", g).forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      $$(".cq-pane", sec).forEach(p => { p.hidden = p.getAttribute("data-p") !== b.getAttribute("data-p"); });
    }));
    $$(".cq-chips").forEach(g => g.addEventListener("click", ev => {
      const b = ev.target.closest("button[data-i]"); if (!b) return;
      const list = g.nextElementSibling; if (!list) return;
      $$("button[data-i]", g).forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      $$("li[data-i]", list).forEach(li => { li.hidden = li.getAttribute("data-i") !== b.getAttribute("data-i"); });
      const li = list.querySelector('li[data-i="' + b.getAttribute("data-i") + '"]'); if (li) li.click();
    }));
    $$(".cq-sw").forEach(sw => sw.addEventListener("click", () => {
      const wrap = sw.closest(".cq-wrap") || document.body, on = sw.getAttribute("aria-pressed") !== "true";
      sw.setAttribute("aria-pressed", on ? "true" : "false"); wrap.classList.toggle("cq-listen", on);
      $$(".cq-v li", wrap).forEach(li => li.classList.remove("shown", "heard"));
    }));
    // 듣기 먼저 모드: 첫 번째 누름은 듣기만, 두 번째부터 문장이 보여요
    // 줄을 누르면 안쪽 스피커 버튼을 한 번 더 눌러 주는데(b.click), 그건 사람이 누른 게 아니라 세지 않아요 (2026-11-26)
    $$(".cq-v li").forEach(li => li.addEventListener("click", ev => {
      if (!ev.isTrusted || !li.closest(".cq-listen")) return;
      if (li.classList.contains("heard")) li.classList.add("shown"); else li.classList.add("heard");
    }, true));
  }

  /* ---------- C안 글 페이지 (2026-11-26): 읽은 만큼 차는 막대 · 다음 글 카드 · 왼쪽 저장 버튼 ---------- */
  function initReader() {
    if (!document.body.classList.contains("is-post") && !$("#prog")) return;  // 도구 페이지도 진행 막대 (2026-11-26)
    const bar = $("#prog"), top = $(".top"), nx = $(".nxt"), key = "nx-off:" + location.pathname;
    let off = false; try { off = sessionStorage.getItem(key) === "1"; } catch (e) {}
    const end = document.querySelector(".srbox") || document.querySelector(".end-row");
    // 내 공부방 '최근 읽은 글' (2026-11-26): 글 주소·제목·썸네일·읽은 만큼을 이 기기에 6개까지
    const isPost = document.body.classList.contains("is-post"); let rcMax = 0, rcT = 0;
    const rcSave = pct => { if (!isPost) return; try { const L = (JSON.parse(localStorage.getItem("ky_recent_v1")) || []).filter(x => x.u !== location.pathname);
      const og = document.querySelector('meta[property="og:image"]'), h1 = document.querySelector(".ph h1, h1");
      L.unshift({ u: location.pathname, t: (h1 ? h1.textContent : document.title).trim().slice(0, 80), th: og ? og.content.replace(/^https?:\/\/[^/]+/, "") : "", pct, at: Date.now() });
      localStorage.setItem("ky_recent_v1", JSON.stringify(L.slice(0, 6))); } catch (e) {} };
    const tick = () => {
      const d = document.documentElement, r = Math.min(1, scrollY / Math.max(1, d.scrollHeight - innerHeight));
      const pc = Math.round(r * 100); if (pc > rcMax) { rcMax = pc; clearTimeout(rcT); rcT = setTimeout(() => rcSave(rcMax), 800); }
      if (bar) { bar.style.width = (r * 100) + "%"; if (top) bar.style.top = top.getBoundingClientRect().bottom + "px"; }
      if (nx && !off) {
        const show = end ? end.getBoundingClientRect().top < innerHeight * 0.9 : r > 0.85;
        if (show) nx.hidden = false;
        nx.classList.toggle("show", show);
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(tick), { passive: true }); addEventListener("resize", tick); tick();
    if (nx) nx.querySelector(".nx-c").onclick = () => { off = true; nx.classList.remove("show"); try { sessionStorage.setItem(key, "1"); } catch (e) {} };
    $$(".js-rail-keep").forEach(b => b.onclick = () => {
      const k = $(".js-keep");
      if (k) { k.hidden = false; k.scrollIntoView({ behavior: "smooth", block: "center" }); const btn = k.querySelector(".ec-b"); btn && !btn.disabled && setTimeout(() => btn.click(), 450); }
      else location.href = "/notes/";
    });
  }

  /* ---------- 모바일 상단: '내 공부방' 가운데 = '사유의 문장' 가운데 ---------- */
  function alignNav() {
    const nav = $(".nav"), room = $(".room");
    if (!nav || !room) return;
    room.style.marginRight = "";
    return; // 모바일 메뉴는 CSS로 로고~내 공부방 폭에 맞춰 정렬 (버튼은 움직이지 않음)
    const last = nav.lastElementChild, rg = document.createRange();
    rg.selectNodeContents(last);
    const t = rg.getBoundingClientRect(), r = room.getBoundingClientRect();
    const d = (r.left + r.right) / 2 - (t.left + t.right) / 2;   // >0 이면 버튼을 왼쪽으로
    room.style.marginRight = Math.max(0, d) + "px";
  }


  /* ---------- 목차: 지금 읽고 있는 곳 표시 ---------- */
  function initTocSpy() {
    const links = $$(".toc a[href^='#']");
    if (!links.length) return;
    const ids = [...new Set(links.map(a => a.getAttribute("href").slice(1)))];
    const secs = ids.map(id => document.getElementById(id)).filter(Boolean);
    if (!secs.length) return;
    let cur = null, tick = false, lockUntil = 0;
    function setActive(id) {
      cur = id;
      links.forEach(a => a.parentElement.classList.toggle("on", a.getAttribute("href") === "#" + id));
    }
    // 목차를 누르면 누른 항목을 바로 표시하고, 이동하는 동안은 바뀌지 않게
    links.forEach(a => a.addEventListener("click", () => { setActive(a.getAttribute("href").slice(1)); lockUntil = Date.now() + 900; }));
    function update() {
      tick = false;
      if (Date.now() < lockUntil) return;
      const hdr = ($(".top") ? $(".top").getBoundingClientRect().height : 0) + 40;
      let active = secs[0];
      for (const s of secs) { if (s.getBoundingClientRect().top - hdr <= 0) active = s; else break; }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = secs[secs.length - 1];
      if (active.id !== cur) setActive(active.id);
    }
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }


  /* ---------- 홈: 오늘의 한 잔 (한국 날짜 기준 매일 바뀜) ---------- */
  function initDaily() {
    const list = DATA.daily || [];
    if (!list.length || !$("#td-en")) return;
    const it = list[Math.floor((Date.now() / 1000 + 9 * 3600) / 86400) % list.length];
    const w = it.en.split(" "), last = w.pop();
    $("#td-en").innerHTML = (w.length ? esc(w.join(" ")) + " " : "") + `<span class="hl">${esc(last)}</span>`;
    $("#td-en").classList.toggle("long", it.en.length > 16);
    $("#td-ko").textContent = it.ko;
    $("#td-desc").textContent = it.desc || "";
    $("#td-cat").textContent = it.cat;
    $("#td-link").href = it.url;
  }

  /* ---------- 시작 ---------- */
  updateBadge();
  alignNav();
  addEventListener("resize", alignNav);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignNav);
  $$(".js-print").forEach(b => b.onclick = () => window.print());
  // 문의 폼 (FormSubmit으로 바로 전송)
  const cf = $("#contact-form");
  if (cf) {
    let kind = $(".cf-chip.on", cf)?.dataset.kind || "기타";
    $$(".cf-chip", cf).forEach(c => c.onclick = () => {
      $$(".cf-chip", cf).forEach(x => { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c); });
      kind = c.dataset.kind;
    });
    const err = $("#cf-err"), btn = $(".cf-send", cf);
    const fail = m => { err.textContent = m; err.hidden = false; };
    cf.onsubmit = async ev => {
      ev.preventDefault(); err.hidden = true;
      const msg = $("#cf-msg").value.trim(), mail = $("#cf-mail").value.trim();
      if (msg.length < 2) return fail("궁금한 내용을 적어 주세요.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail("답장 받을 이메일을 확인해 주세요.");
      if (cf._honey && cf._honey.value) return;
      const to = cf.dataset.to, subject = `[카페인영어 문의] ${kind}`;
      btn.disabled = true; btn.textContent = "보내는 중…";
      try {
        const r = await fetch(`https://formsubmit.co/ajax/${to}`, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ _subject: subject, _template: "table", _replyto: mail, "문의 유형": kind, "내용": msg, "답장 이메일": mail, "보낸 페이지": location.href })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === "false") throw new Error("send");
        cf.hidden = true; $("#cf-done").hidden = false;
      } catch (e) {
        btn.disabled = false; btn.textContent = "문의 보내기";
        fail("지금 바로 보내지 못했어요. 잠시 후 한 번만 다시 눌러 주세요.");
      }
    };
  }
  $$(".ct-copy").forEach(b => b.onclick = async () => {
    const v = b.dataset.copy;
    try { await navigator.clipboard.writeText(v); } catch (e) {
      const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (e2) {} t.remove();
    }
    toast("이메일 주소를 복사했어요");
  });

  // 상단 메뉴: 내리면 아래 실선
  const topbar = $(".top");
  if (topbar) { const f = () => topbar.classList.toggle("scrolled", scrollY > 4); f(); addEventListener("scroll", f, { passive: true }); }
  // 카테고리 분류 필터
  // 난이도(기초·실전) × 분류, 고른 난이도는 기억해요
  (() => {
    const sf = $(".subfilter"); if (!sf) return;
    let lv = "", sub = "";
    try { lv = localStorage.getItem("ky_lv") || ""; } catch (e) {}
    const apply = () => {
      $$(".sf-b.sf-lv", sf).forEach(x => x.classList.toggle("on", x.dataset.lv === lv));
      $$(".sf-b:not(.sf-lv)", sf).forEach(x => x.classList.toggle("on", x.dataset.sub === sub));
      let n = 0;
      $$(".cat-grid .card").forEach(c => { const hide = (!!lv && c.dataset.lv !== lv) || (!!sub && c.dataset.sub !== sub); c.classList.toggle("sf-hide", hide); if (!hide) n++; });
      const em = $(".sf-empty", sf); if (em) em.hidden = n > 0;
      // 다른 그룹에서 고른 조건을 반영해 개수를 다시 세요 (0개면 흐리게)
      const cards = $$(".cat-grid .card");
      $$(".sf-b", sf).forEach(x => {
        const isLv = x.classList.contains("sf-lv");
        const c = cards.filter(cd => isLv ? ((!x.dataset.lv || cd.dataset.lv === x.dataset.lv) && (!sub || cd.dataset.sub === sub))
                                          : ((!x.dataset.sub || cd.dataset.sub === x.dataset.sub) && (!lv || cd.dataset.lv === lv))).length;
        const e2 = x.querySelector("em"); if (e2) e2.textContent = c;
        x.classList.toggle("zero", c === 0);
      });
    };
    if (!$$(".sf-b.sf-lv", sf).some(x => x.dataset.lv === lv)) lv = "";
    sf.addEventListener("click", e => {
      const b = e.target.closest(".sf-b"); if (!b) return;
      if (b.classList.contains("sf-lv")) { lv = b.dataset.lv; try { localStorage.setItem("ky_lv", lv); } catch (x) {} if (window.gtag) gtag("event", "level_filter", { level: lv || "all" }); }
      else sub = b.dataset.sub;
      apply();
    });
    apply();
  })();
  // 홈 전체 아티클 페이지 넘기기
  // 페이지 번호는 지금 페이지 주변만 (1 2 3 4 5 … 11 / 1 … 4 5 6 … 11), 모바일에서도 한 줄 (2026-10-27)
  function pagerWin(cur) {
    const bs = $$("#pager button[data-pg]"), N = bs.length;
    $$("#pager .pg-gap").forEach(g => g.remove());
    const lo = Math.max(1, Math.min(cur - 1, N - 4)), hi = Math.min(N, Math.max(cur + 1, 5));
    let last = 0;
    bs.forEach((b, i) => {
      const n = i + 1, vis = N <= 7 || n === 1 || n === N || (n >= lo && n <= hi);
      b.hidden = !vis;
      if (!vis) return;
      if (last && n - last > 1) { const g = document.createElement("span"); g.className = "pg-gap"; g.textContent = "…"; g.setAttribute("aria-hidden", "true"); b.before(g); }
      last = n;
    });
  }
  if ($("#pager")) pagerWin(1);
  $$("#pager button").forEach(b => b.onclick = () => {
    $$("#pager button").forEach(x => x.classList.toggle("on", x === b));
    pagerWin(+b.dataset.pg);
    $$("#all-arts .card").forEach(c => c.classList.toggle("pg-hide", c.dataset.pg !== b.dataset.pg));
    const h = $("#all-arts"); if (h) scrollTo({ top: h.getBoundingClientRect().top + scrollY - 120, behavior: "smooth" });
  });
  const fab = $("#fab");
  if (fab) {
    const btn = $(".fab-main", fab);
    const set = open => { fab.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
    btn.onclick = e => { e.stopPropagation(); set(!fab.classList.contains("open")); };
    document.addEventListener("click", e => { if (!fab.contains(e.target)) set(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
    $$(".fab-item.pending", fab).forEach(a => a.onclick = e => { e.preventDefault(); toast("카카오톡 채널은 곧 열려요"); });
    // 모바일: 내려 읽는 동안엔 숨기고, 조금이라도 올리거나 맨 아래에 닿으면 다시 보여줘요
    let lastY = scrollY;
    addEventListener("scroll", () => {
      const y = scrollY, end = innerHeight + y >= document.body.scrollHeight - 80;
      if (Math.abs(y - lastY) < 8) return;
      fab.classList.toggle("hide", y > lastY && y > 200 && !end);
      lastY = y;
    }, { passive: true });
  }
  initVideo();
  initShare();
  initTocSpy();
  initDaily();
  if (DATA.type === "post" && DATA.quiz && DATA.quiz.length && $("#quiz")) {
    const items = DATA.quiz.map((q, i) => ({ id: `${DATA.id}:${i}`, ...q }));
    runQuiz($("#quiz"), items, { mode: "post" });
  }
  initSpeak(); initTapSay(); initCq(); initReader();
  if (DATA.type === "think") initThink();
  if (DATA.type === "notes") renderNotes($("#notes-root"));
  if ($("#copy-notes")) renderCopyNotes($("#copy-notes"));
})();

/* ── 말해 보기 · 🔥 연속 기록 · 출근길 듣기 · 다시 꺼내기 (홈 폰 화면) ── */
(function () {
  "use strict";
  const DAY = Math.floor((Date.now() / 1000 + 9 * 3600) / 86400);
  const ymd = d => new Date(d * 864e5).toISOString().slice(0, 10);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  const X = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ga = (n, p) => { if (window.gtag) gtag("event", n, p || {}); };

  // 🔥 연속 기록: 루틴을 끝낸 날 + 홈에서 한 문장이라도 말해 본 날
  function activeDays() {
    const set = new Set(get("ky_spoke", []));
    const s = get("ky_today_v1", {}), days = s.days || {};
    Object.keys(days).forEach(k => { const r = days[k]; if (r && r.l && r.s && r.r) set.add(Math.round(Date.parse(k) / 864e5)); });
    (s.stamps || []).forEach(k => set.add(Math.round(Date.parse(k) / 864e5)));
    return set;
  }
  function streak() {
    const a = activeDays(); let d = a.has(DAY) ? DAY : DAY - 1, n = 0;
    while (a.has(d)) { n++; d--; }
    return n;
  }
  function fire() {
    const room = document.querySelector(".room"); if (!room) return;
    let f = room.querySelector(".fire"); const n = streak();
    if (!n) { if (f) f.remove(); return; }
    if (!f) { f = document.createElement("span"); f.className = "fire"; room.insertBefore(f, room.querySelector(".badge")); }
    f.textContent = "🔥" + n; f.title = n + "일 연속 공부 중";
  }
  function spoke() {
    const a = get("ky_spoke", []); if (a.indexOf(DAY) < 0) { a.push(DAY); put("ky_spoke", a.slice(-60)); }
    fire(); document.dispatchEvent(new Event("ky-routine"));
  }
  document.addEventListener("ky-routine", () => setTimeout(fire, 0));
  fire();

  // 들린 말과 정답 비교: 단어가 얼마나 겹치나
  const words = t => String(t).toLowerCase().replace(/[’']/g, "").replace(/~/g, " ").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  function score(target, heard) {
    const t = words(target); if (!t.length) return 0;
    let best = 0;
    heard.forEach(h => { const hw = words(h); const hit = t.filter(w => hw.indexOf(w) > -1).length; best = Math.max(best, hit / t.length); });
    return best;
  }
  let rec = null;
  function listen(box, target, onDone) {
    if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
    const r = new SR(); rec = r;
    r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 4;
    let got = false;
    box.classList.add("rec");
    r.onresult = e => { got = true; const alts = [].map.call(e.results[0], a => a.transcript); onDone(score(target, alts), alts[0] || ""); };
    r.onerror = e => { if (!got) onDone(-1, e.error || ""); got = true; };
    r.onend = () => { box.classList.remove("rec"); if (!got) onDone(-1, "no-speech"); rec = null; };
    try { r.start(); } catch (e) { box.classList.remove("rec"); onDone(-1, "start"); }
  }
  function sayBox(target, okMsg) {
    return '<div class="ks" data-t="' + X(target) + '">' + (SR
      ? '<div class="ks-row"><button type="button" class="ks-mic" aria-label="말하기 시작">' + MIC + '</button><span class="ks-t"><b>이제 직접 말해 보세요</b><small>마이크를 누르고 따라 말하면 바로 알려줘요</small></span></div>'
      : '<div class="ks-row"><span class="ks-t"><b>소리 내어 3번 따라 말해 보세요</b><small>이 브라우저에선 음성 확인이 안 돼요. 다 말했으면 오른쪽 버튼을 눌러요</small></span><button type="button" class="ks-done">다 말했어요</button></div>')
      + '</div>';
  }
  function result(box, s, heard, onOk) {
    const t = box.getAttribute("data-t"), row = box.querySelector(".ks-t");
    let h = box.querySelector(".ks-heard");
    if (s < 0) {
      const msg = heard === "not-allowed" || heard === "service-not-allowed" ? "마이크 사용을 허용해 주세요" : "잘 안 들렸어요. 한 번 더 눌러 말해 보세요";
      row.innerHTML = "<b>" + msg + "</b><small>조용한 곳에서 또박또박 말하면 더 잘 알아들어요</small>";
      if (h) h.remove(); return;
    }
    if (!h) { h = document.createElement("div"); h.className = "ks-heard"; box.appendChild(h); }
    h.innerHTML = "들린 말: <em>" + X(heard) + "</em>";
    box.classList.remove("ok", "near");
    if (s >= .75) { box.classList.add("ok"); row.innerHTML = "<b>정확해요! 오늘 한 문장 말했어요</b><small>다시 말하려면 마이크를 눌러요</small>"; onOk && onOk(); }
    else if (s >= .4) { box.classList.add("near"); row.innerHTML = "<b>거의 맞았어요!</b><small>정답: " + X(t) + " · 한 번 더 해 볼까요?</small>"; }
    else row.innerHTML = "<b>조금 달라요</b><small>정답: " + X(t) + " · 듣고 다시 말해 보세요</small>";
  }
  function fit() { if (window.KY_W && KY_W.fit) KY_W.fit(); }
  window.KY_SAY = { box: sayBox, listen: listen, result: result, spoke: spoke, sr: !!SR };

  // ① 퀴즈 카드: 정답을 들은 뒤 '말해 보기'
  const W = window.KY_W, tr = document.getElementById("mq-tr");
  if (tr && W) {
    [].forEach.call(tr.querySelectorAll(".mq"), c => {
      const en = (c.querySelector(".mq-en") || {}).textContent || "";
      const btn = c.querySelector(".mq-btn");
      if (btn && en) btn.insertAdjacentHTML("beforebegin", sayBox(en.trim()));
    });
    fit();
    tr.addEventListener("click", e => {
      const box = e.target.closest(".ks"); if (!box) return;
      const card = e.target.closest(".mq");
      const ok = () => { spoke(); ga("quiz_speak_ok", { days_ago: +(card && card.getAttribute("data-k")) || 0 }); };
      if (e.target.closest(".ks-done")) { box.classList.add("ok"); box.querySelector(".ks-t").innerHTML = "<b>잘했어요! 오늘 한 문장 말했어요</b><small>내일도 한 잔 하러 와요</small>"; ok(); fit(); return; }
      if (!e.target.closest(".ks-mic")) return;
      ga("quiz_speak_try");
      box.querySelector(".ks-t").innerHTML = '<b>듣고 있어요…</b><small>"' + X(box.getAttribute("data-t")) + '" 하고 말해 보세요</small>';
      listen(box, box.getAttribute("data-t"), (s, heard) => { result(box, s, heard, ok); fit(); });
    });
  }

  // 말해 본 문장을 내 공부방 기록에 담기
  function keep(it, src) {
    try {
      const s = JSON.parse(localStorage.getItem("ky_today_v1")) || {}, d = ymd(DAY);
      s.learned = s.learned || [];
      if (!s.learned.some(x => x.en === it.en && x.d === d)) s.learned.push({ en: it.en, ko: it.ko, a: it.a || it.au || "", d: d, src: src });
      localStorage.setItem("ky_today_v1", JSON.stringify(s));
    } catch (e) {}
  }
  const PLAY1 = '<svg class="mq-pl" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';

  // ④ PC 홈: 오늘의 한 잔도 '맞혀 보기 → 정답 듣기 → 말해 보기'
  const hsTr = document.getElementById("hs-track");
  if (hsTr && W && W.L && W.L.length) {
    const at0 = k => W.L[((W.i0 - k) % W.L.length + W.L.length) % W.L.length];
    const pcAu = new Audio();
    [].forEach.call(hsTr.querySelectorAll(".hs-slide"), (sl, k) => {
      const T = at0(k), txt = sl.querySelector(".hs-txt"); if (!T || !txt) return;
      sl.classList.add("pq"); sl.setAttribute("data-k", k);
      const kick = txt.querySelector(".a-kicker");
      const box = '<div class="pq-box"><h2 class="pq-h">"' + X(T.ko) + '"<br>영어로 하면?</h2>' + (T.q ? '<span class="pq-q">' + X(T.q) + '</span>' : "")
        + '<div><button type="button" class="pq-me">' + PLAY1 + '눌러서 정답 듣기</button></div><p class="pq-hint">정답을 들으면 직접 말해 볼 수 있어요</p></div>';
      if (kick) kick.insertAdjacentHTML("afterend", box); else txt.insertAdjacentHTML("afterbegin", box);
      const btns = txt.querySelector(".hs-btns");
      if (btns) btns.insertAdjacentHTML("beforebegin", sayBox(T.en));
      sl.setAttribute("data-a", T.au || "");
    });
    hsTr.addEventListener("click", e => {
      const sl = e.target.closest(".hs-slide"); if (!sl) return;
      const say = () => { const a = sl.getAttribute("data-a"); if (!a) return; try { if (pcAu.src.indexOf(a) < 0) pcAu.src = a; pcAu.currentTime = 0; pcAu.play().catch(() => {}); } catch (x) {} };
      if (e.target.closest(".pq-me")) { sl.classList.remove("pq"); say(); ga("quiz_reveal", { days_ago: +sl.getAttribute("data-k"), from: "pc" }); return; }
      const box = e.target.closest(".ks"); if (!box) return;
      const T = at0(+sl.getAttribute("data-k"));
      const ok = () => { spoke(); keep(T, "daily"); ga("quiz_speak_ok", { days_ago: +sl.getAttribute("data-k"), from: "pc" }); };
      if (e.target.closest(".ks-done")) { box.classList.add("ok"); box.querySelector(".ks-t").innerHTML = "<b>잘했어요! 오늘 한 문장 말했어요</b><small>내일도 한 잔 하러 와요</small>"; ok(); return; }
      if (!e.target.closest(".ks-mic")) return;
      ga("quiz_speak_try", { from: "pc" });
      box.querySelector(".ks-t").innerHTML = '<b>듣고 있어요…</b><small>"' + X(box.getAttribute("data-t")) + '" 하고 말해 보세요</small>';
      listen(box, box.getAttribute("data-t"), (s, heard) => result(box, s, heard, ok));
    });
  }

  // ⑦ PC 홈: 복습할 문장이 기다리면 소개 카드 아래 한 줄 (모바일은 출근길 카드 안에 있음)
  (() => {
    const hi = document.querySelector(".pc-band .hi"); if (!hi || !hi.offsetParent || matchMedia("(max-width:600px)").matches) return;
    const s = get("ky_today_v1", {}), sr = s.srs || {}, seen = new Set(); let due = 0;
    Object.values(sr).forEach(v => { if (!v.en || seen.has(v.en)) return; seen.add(v.en); if (v.due <= DAY) due++; });
    (s.learned || []).forEach(x => { if (!x.en || seen.has(x.en)) return; seen.add(x.en); if (Math.round(Date.parse(x.d) / 864e5) + 1 <= DAY) due++; });
    if (!due) return;
    // 루틴 카드(.gp-me)와 같은 모양·같은 폭으로: 왼쪽 48px 원(크림+복습 아이콘) · 제목/설명 · 오른쪽 버튼
    const a = document.createElement("a"); a.className = "gp-me pc-rv"; a.href = "/notes/#review";
    a.innerHTML = '<span class="gp-ring gp-rvic" aria-hidden="true"><svg class="trk" viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="19" fill="none" stroke="#E6DCCD" stroke-width="4"/></svg><svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></span>'
      + '<span class="gp-t"><b>오늘의 복습 ' + due + '개</b><small>잊을 즈음 다시 꺼내면 오래 남아요</small></span><span class="gp-bar gp-bar-rv"></span><span class="gp-cnt">1일 → 3일 → 7일 간격</span><span class="gp-go">복습하기 →</span>';
    a.addEventListener("click", () => ga("review_home_click", { n: due, from: "pc" }));
    const gpEl = document.querySelector(".pc-band #gp");
    if (gpEl && gpEl.querySelector(".gp-me")) {
      const w = document.createElement("div"); w.className = "hm2"; gpEl.before(w); w.append(gpEl, a);  // 루틴 · 복습 나란히 두 카드
    } else hi.after(a);
  })();

  // ⑥ 글 끝 '복습에 담기': 이 글 핵심 문장을 바로 '오늘의 복습' 대기열(내일부터)에 넣어요
  const kc = document.querySelector(".js-keep");
  if (kc) {
    let KL = []; try { KL = JSON.parse(document.querySelector("#say-end .ps-data").textContent); } catch (e) {}
    KL = KL.filter(x => x && x.en && x.ko);
    if (KL.length) {
      const st = () => get("ky_today_v1", {});
      const isIn = () => { const s = st(), sr = s.srs || {}, ln = new Set((s.learned || []).map(x => x.en)); return KL.every(x => sr[x.en] || ln.has(x.en)); };
      const doneUI = (fresh) => {
        kc.classList.add("kept");
        kc.querySelector(".ec-t").textContent = fresh ? "담았어요 ✓ 내일 '오늘의 복습'에 나와요" : "이 글 문장은 복습에 담겨 있어요 ✓";
        const es = kc.querySelector(".ec-s"); es.textContent = ""; es.classList.add("ec-lines");
        KL.slice(0, 2).forEach(x => { const sp = document.createElement("span"); sp.textContent = x.en; es.appendChild(sp); });
        if (KL.length > 2) { const m = document.createElement("em"); m.textContent = "외 " + (KL.length - 2) + "문장"; es.appendChild(m); }
        kc.querySelector(".ec-b").hidden = true; kc.querySelector(".ec-l").hidden = false;
      };
      kc.querySelector(".ec-s").textContent = "이 글의 핵심 문장 " + KL.length + "개를 담으면 1일 · 3일 · 7일 뒤에 다시 꺼내 줘요";
      kc.hidden = false;
      if (isIn()) doneUI(false);
      kc.querySelector(".ec-b").addEventListener("click", () => {
        const s = st(); s.srs = s.srs || {}; let n = 0;
        KL.forEach(x => { if (!s.srs[x.en]) { s.srs[x.en] = { st: 0, due: DAY + 1, en: x.en, ko: x.ko, a: x.a || "", p: location.pathname, t: (document.querySelector("h1")?.textContent || "").trim().slice(0, 40), at: DAY }; n++; } });
        put("ky_today_v1", s); ga("review_keep", { n: n }); doneUI(true);
      });
    }
  }

  // ⑤ 글 끝 '입으로 마무리하기'
  const ps = document.getElementById("say-end");
  if (ps) {
    let L5 = []; try { L5 = JSON.parse(ps.querySelector(".ps-data").textContent); } catch (e) {}
    const body = ps.querySelector(".ps-body"), au5 = new Audio(); let i5 = 0;
    const draw = () => {
      const it = L5[i5];
      body.innerHTML = '<div class="ps-card"><p class="ps-ko">"' + X(it.ko) + '"</p><p class="ps-sub">한국어만 보고 영어로 말해 보세요 · ' + (i5 + 1) + " / " + L5.length + "</p>"
        + sayBox(it.en).replace('<div class="ks"', '<div class="ks ps-ks"') + '<div class="ps-ans" hidden><b>' + X(it.en) + '</b><button type="button" class="ps-play" aria-label="원어민 발음">' + PLAY1 + '</button></div>'
        + '<div class="ps-nav"><button type="button" class="ps-show">정답 보기</button>' + (i5 < L5.length - 1 ? '<button type="button" class="ps-next">다음 문장 ›</button>' : "") + "</div></div>"
        + '<div class="ps-dots">' + L5.map((_, j) => "<i" + (j === i5 ? ' class="on"' : "") + "></i>").join("") + "</div>";
    };
    const reveal = () => { const a = body.querySelector(".ps-ans"); if (a) a.hidden = false; const sh = body.querySelector(".ps-show"); if (sh) sh.hidden = true; };
    const hear = () => { const a = L5[i5].a; if (!a) return; try { au5.src = a; au5.play().catch(() => {}); } catch (e) {} };
    if (L5.length) draw();
    ps.addEventListener("click", e => {
      if (e.target.closest(".ps-show")) { reveal(); hear(); return; }
      if (e.target.closest(".ps-play")) { hear(); return; }
      if (e.target.closest(".ps-next")) { i5 = Math.min(L5.length - 1, i5 + 1); draw(); return; }
      const box = e.target.closest(".ks"); if (!box) return;
      const it = L5[i5], ok = () => { spoke(); keep(it, "post"); reveal(); ga("post_speak_ok", { n: i5 + 1 }); };
      if (e.target.closest(".ks-done")) { box.classList.add("ok"); box.querySelector(".ks-t").innerHTML = "<b>잘했어요!</b><small>내 공부방 '말해 본 문장'에 담았어요</small>"; ok(); return; }
      if (!e.target.closest(".ks-mic")) return;
      ga("post_speak_try");
      box.querySelector(".ks-t").innerHTML = "<b>듣고 있어요…</b><small>기억나는 대로 영어로 말해 보세요</small>";
      listen(box, it.en, (sc, heard) => { result(box, sc, heard, ok); if (sc >= .75) { const t = box.querySelector(".ks-t small"); if (t) t.textContent = "내 공부방 '말해 본 문장'에 담았어요"; } });
    });
  }

  // ②③ 출근길 듣기 · 다시 꺼내기 (폰 홈, 상황별 고르기 위)
  const home = document.querySelector(".m-home"), gp = document.getElementById("gp") || (home && home.querySelector(".gp-me"));
  if (!home || home.classList.contains("nh-mh") || !W || !W.L || !W.L.length) return;  // 새 홈(2026-11-26)에서는 출근길 듣기 카드 뺌
  const L = W.L, at = k => L[((W.i0 - k) % L.length + L.length) % L.length];
  const week = Array.from({ length: Math.min(7, L.length) }, (_, k) => at(k)).filter(x => x.au);
  const old = at(3);
  const wrap = document.createElement("div"); wrap.className = "kx";
  wrap.innerHTML =
    '<section class="kx-card kx-cm"><div class="kx-row"><button type="button" class="kx-play" aria-label="출근길 듣기 재생">' + PLAY + '</button>'
    + '<span class="kx-t"><b>출근길 듣기 · 약 3분</b><small class="kx-now">이번 주 ' + week.length + '문장을 두 번씩 이어서 들려줘요</small></span></div>'
    + '<div class="kx-chips">' + week.map((x, i) => '<span data-i="' + i + '">' + X(x.ko) + '</span>').join("") + '</div>'
    + (old ? '<div class="kx-rv"><button type="button" class="kx-rvt" aria-expanded="false"><span>복습 · <b>"' + X(old.ko) + '"</b> 기억나요?</span><i>›</i></button>'
      + '<div class="kx-rvb" hidden>' + sayBox(old.en) + '<button type="button" class="kx-show">정답 보기</button><p class="kx-ans" hidden><b>' + X(old.en) + '</b></p></div></div>' : "")
    + '</section>';
  // 간격 반복 복습이 기다리면 그 개수로 안내 (내 공부방 '오늘의 복습'으로)
  try {
    const st = JSON.parse(localStorage.getItem("ky_today_v1")) || {}, sr = st.srs || {}, seen = new Set(); let due = 0;
    (st.learned || []).forEach(x => { if (!x.en || seen.has(x.en)) return; seen.add(x.en); const v = sr[x.en]; const dd = v ? v.due : Math.round(Date.parse(x.d) / 864e5) + 1; if (dd <= DAY) due++; });
    Object.values(sr).forEach(v => { if (!v.en || seen.has(v.en)) return; seen.add(v.en); if (v.due <= DAY) due++; });  // 글 끝 '복습에 담기'로 담은 문장
    if (due) { const rvEl = wrap.querySelector(".kx-rv"); if (rvEl) rvEl.innerHTML = '<a class="kx-rvt" href="/notes/#review"><span>오늘의 복습 <b>' + due + '개</b> · 잊기 전에 꺼내 봐요</span><i>›</i></a>'; }
  } catch (e) {}
  // 출근길 카드는 '오늘의 한 잔' 바로 아래에 (복습은 카드 안 한 줄, 누르면 펼침)
  const mqs = document.getElementById("mqs");
  if (mqs && mqs.parentNode === home) home.insertBefore(wrap, mqs.nextSibling); else (gp || home.firstChild).parentNode.insertBefore(wrap, gp || null);

  // 출근길 듣기 재생기
  const cm = wrap.querySelector(".kx-cm"), pb = cm.querySelector(".kx-play"), now = cm.querySelector(".kx-now");
  const au = new Audio(); let idx = 0, rep = 0, on = false, timer = null;
  const chips = cm.querySelectorAll(".kx-chips span");
  function mark() { [].forEach.call(chips, (c, i) => c.className = on && i === idx ? "on" : ""); const c = chips[idx]; if (on && c) c.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }
  function step() {
    if (!on) return;
    if (idx >= week.length) { stop(); now.textContent = "다 들었어요! 내일 또 들어요"; ga("commute_done"); return; }
    const x = week[idx]; now.textContent = (idx + 1) + "/" + week.length + " · " + x.ko; mark();
    au.src = x.au; au.play().catch(stop);
  }
  au.onended = () => { if (!on) return; rep++; if (rep < 2) timer = setTimeout(() => { au.currentTime = 0; au.play().catch(stop); }, 1500); else { rep = 0; idx++; timer = setTimeout(step, 2200); } };
  function stop() { on = false; clearTimeout(timer); au.pause(); pb.innerHTML = PLAY; pb.setAttribute("aria-label", "출근길 듣기 재생"); mark(); }
  pb.addEventListener("click", () => {
    if (on) { stop(); return; }
    if (idx >= week.length) idx = 0;
    on = true; rep = 0; pb.innerHTML = PAUSE; pb.setAttribute("aria-label", "일시정지"); ga("commute_play"); step();
  });
  cm.querySelector(".kx-chips").addEventListener("click", e => { const c = e.target.closest("span"); if (!c) return; idx = +c.getAttribute("data-i"); rep = 0; clearTimeout(timer); if (!on) { on = true; pb.innerHTML = PAUSE; } step(); });

  // 다시 꺼내기
  const rv = wrap.querySelector(".kx-rv");
  if (rv) rv.addEventListener("click", e => {
    const ans = rv.querySelector(".kx-ans");
    const tg = e.target.closest(".kx-rvt");
    if (tg && tg.tagName === "A") return;
    if (tg) { const b = rv.querySelector(".kx-rvb"); b.hidden = !b.hidden; tg.setAttribute("aria-expanded", String(!b.hidden)); rv.classList.toggle("open", !b.hidden); return; }
    if (e.target.closest(".kx-show")) { ans.hidden = false; e.target.closest(".kx-show").hidden = true; if (old.au) { au.src = old.au; au.play().catch(() => {}); } return; }
    const box = e.target.closest(".ks"); if (!box) return;
    const ok = () => { spoke(); ans.hidden = false; rv.querySelector(".kx-show").hidden = true; ga("review_speak_ok"); };
    if (e.target.closest(".ks-done")) { box.classList.add("ok"); box.querySelector(".ks-t").innerHTML = "<b>잘했어요!</b><small>정답을 확인해 보세요</small>"; ok(); return; }
    if (!e.target.closest(".ks-mic")) return;
    box.querySelector(".ks-t").innerHTML = "<b>듣고 있어요…</b><small>기억나는 대로 영어로 말해 보세요</small>";
    listen(box, old.en, (s, heard) => result(box, s, heard, ok));
  });
})();

/* 서비스워커: 페이지를 늘 새로 확인(no-cache), 글꼴·음성은 저장 */
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

/* ── 기록 백업 (내 공부방) · 기록 오래 보관 요청 ── */
(function () {
  try { if (navigator.storage && navigator.storage.persist && !/Firefox/i.test(navigator.userAgent)) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }); } catch (e) {}
  const out = document.querySelector(".js-bk-out"), inp = document.querySelector(".js-bk-in"), file = document.querySelector(".js-bk-file");
  if (!out || !inp || !file) return;
  const SKIP = /^(appPreview)$/;
  function toast(t) { let el = document.getElementById("bk-toast"); if (!el) { el = document.createElement("div"); el.id = "bk-toast"; el.className = "bk-toast"; document.body.appendChild(el); } el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2600); }
  function dump() { const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP.test(k)) d[k] = localStorage.getItem(k); } return d; }
  out.addEventListener("click", async () => {
    const d = dump(); if (!Object.keys(d).length) { toast("아직 저장된 기록이 없어요"); return; }
    const day = new Date(), ymd = day.getFullYear() + String(day.getMonth() + 1).padStart(2, "0") + String(day.getDate()).padStart(2, "0");
    const name = "cafeinenglish-backup-" + ymd + ".json";
    const blob = new Blob([JSON.stringify({ app: "cafeinenglish", v: 1, at: day.toISOString(), data: d })], { type: "application/json" });
    try {
      const f = new File([blob], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "카페인영어 기록 백업" }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast("기록 파일을 저장했어요");
  });
  inp.addEventListener("click", () => file.click());
  // 합치기: 배열은 없는 것만 더하고, 객체는 키별로 합치고, 숫자는 큰 값, 그 밖엔 지금 기록 유지
  let added = 0;
  function merge(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) { const seen = new Set(a.map(x => JSON.stringify(x))); b.forEach(x => { const s = JSON.stringify(x); if (!seen.has(s)) { a.push(x); seen.add(s); added++; } }); return a; }
    if (a && b && typeof a === "object" && typeof b === "object") { Object.keys(b).forEach(k => { if (!(k in a)) { a[k] = b[k]; added++; } else a[k] = merge(a[k], b[k]); }); return a; }
    if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
    return a;
  }
  file.addEventListener("change", () => {
    const f = file.files && file.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let j; try { j = JSON.parse(r.result); } catch (e) { toast("카페인영어 기록 파일이 아니에요"); return; }
      if (!j || j.app !== "cafeinenglish" || !j.data) { toast("카페인영어 기록 파일이 아니에요"); return; }
      added = 0;
      Object.keys(j.data).forEach(k => {
        if (SKIP.test(k)) return;
        const nv = j.data[k], cur = localStorage.getItem(k);
        if (cur === null) { localStorage.setItem(k, nv); added++; return; }
        let A, B; try { A = JSON.parse(cur); B = JSON.parse(nv); } catch (e) { return; }
        localStorage.setItem(k, JSON.stringify(merge(A, B)));
      });
      file.value = "";
      try { window.gtag && gtag("event", "backup_import", { added: added }); } catch (e) {}
      toast(added ? "기록을 가져왔어요 · " + added + "개 추가" : "이미 같은 기록이 있어요");
      if (added) setTimeout(() => location.reload(), 1200);
    };
    r.readAsText(f);
  });
})();

/* ── 핵심 행동 측정 (GA): 1일 1영 클릭 · 앱 설치 안내 · 설치 완료 · 기록 백업 ── */
(function () {
  const ev = (n, p) => { try { window.gtag && gtag("event", n, p || {}); } catch (e) {} };
  const place = el => { const s = el.closest("section,aside,header,footer,.share,.nb-app,.hi,.fab"); return s ? (s.id || s.className.split(" ")[0] || s.tagName.toLowerCase()) : "page"; };
  const mode = () => ((window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone) ? "app" : "web";
  document.addEventListener("click", e => {
    const a = e.target.closest("a,button"); if (!a) return;
    const h = a.getAttribute("href") || "";
    if (/open\.kakao\.com/.test(h)) ev("kakao_click", { place: place(a), page: location.pathname, mode: mode() });
    else if (/^\/app\/?(\?|#|$)/.test(h)) ev("app_cta_click", { place: place(a), page: location.pathname });
    else if (a.classList.contains("js-ap-install")) ev("app_install_click", { page: location.pathname });
    else if (a.classList.contains("js-bk-out")) ev("backup_export");
    else if (a.classList.contains("js-bk-in")) ev("backup_import_open");
  }, true);
  addEventListener("appinstalled", () => ev("app_installed", { page: location.pathname }));
  if (mode() === "app") { try { if (!sessionStorage.getItem("kyAppOpen")) { sessionStorage.setItem("kyAppOpen", "1"); ev("app_open", { page: location.pathname }); } } catch (e) {} }
})();

/* ── 사이트 안 검색: 위쪽 돋보기 → 표현·뜻·제목으로 찾기 (/search.json, 처음 열 때 한 번 받음) ── */
(function () {
  const btns = document.querySelectorAll(".srch-btn"); if (!btns.length) return;
  const X = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const N = s => String(s || "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[\s.,!?"“”~·:;()\-–—]/g, "");
  const SUG = ["I'm down", "swamped", "공항", "회의", "괜찮아", "젠슨 황"];
  let idx = null, box = null, inp = null, list = null, t = null;
  function load() { if (idx) return Promise.resolve(idx); return fetch("/search.json?v=" + (document.querySelector('link[href*="site.css"]') || { href: "" }).href.split("v=")[1]).then(r => r.json()).then(j => (idx = j.map(o => ({ ...o, nt: N(o.t), nd: N(o.d + " " + o.s), nx: o.x.map(([e, k]) => [N(e), N(k)]) })))).catch(() => (idx = [])); }
  function build() {
    box = document.createElement("div"); box.className = "srch"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "표현 검색");
    box.innerHTML = '<div class="srch-in"><div class="srch-bar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
      + '<input type="search" placeholder="영어 표현이나 뜻으로 찾기 (예: swamped, 괜찮아)" autocomplete="off" enterkeyhint="search"><button type="button" class="srch-x">닫기</button></div><div class="srch-list"></div></div>';
    document.body.appendChild(box);
    inp = box.querySelector("input"); list = box.querySelector(".srch-list");
    box.addEventListener("click", e => { if (e.target === box || e.target.closest(".srch-x")) close(); const s = e.target.closest("[data-q]"); if (s) { inp.value = s.dataset.q; run(); inp.focus(); } });
    inp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(run, 120); });
    inp.addEventListener("keydown", e => { if (e.key === "Escape") close(); if (e.key === "Enter") { const a = list.querySelector("a"); if (a) location.href = a.href; } });
  }
  function empty() { list.innerHTML = '<p class="srch-h">이렇게 찾아보세요</p><div class="srch-sug">' + SUG.map(q => '<button type="button" data-q="' + X(q) + '">' + X(q) + "</button>").join("") + "</div>"; }
  function run() {
    const q = N(inp.value); if (!q) { empty(); return; }
    load().then(() => {
      const r = [];
      idx.forEach(o => {
        let sc = 0, hit = null;
        if (o.nt.includes(q)) sc += 10;
        o.nx.forEach(([e, k], i) => { if (e.includes(q) || k.includes(q)) { const v = (e === q || k === q) ? 9 : (e.startsWith(q) || k.startsWith(q)) ? 7 : 5; if (v > (hit ? hit[0] : 0)) hit = [v, i]; } });
        if (hit) sc += hit[0];
        if (!sc && o.nd.includes(q)) sc += 2;
        if (sc) r.push([sc, o, hit ? o.x[hit[1]] : null]);
      });
      r.sort((a, b) => b[0] - a[0]);
      try { window.gtag && gtag("event", "site_search", { q: inp.value.slice(0, 40), n: r.length }); } catch (e) {}
      list.innerHTML = r.length ? r.slice(0, 20).map(([, o, h]) => '<a class="srch-r" href="' + o.u + '"><span class="srch-c">' + X(o.c) + (o.s ? " · " + X(o.s) : "") + "</span><b>" + X(o.t) + "</b>"
        + (h ? '<span class="srch-m"><em>' + X(h[0]) + "</em> " + X(h[1]) + "</span>" : '<span class="srch-m">' + X(o.d).slice(0, 70) + "</span>") + "</a>").join("")
        : '<p class="srch-none">"' + X(inp.value) + '"에 맞는 글이 아직 없어요.<br>다른 말로 찾아보거나, <a href="/contact/">이 표현을 요청</a>해 주세요.</p>';
    });
  }
  function open() { if (!box) build(); box.classList.add("on"); document.documentElement.classList.add("srch-open"); empty(); if (inp.value) run(); setTimeout(() => inp.focus(), 30); load(); }
  function close() { box.classList.remove("on"); document.documentElement.classList.remove("srch-open"); }
  btns.forEach(b => b.addEventListener("click", open));
  addEventListener("keydown", e => { if ((e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) || (e.key === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); open(); } });
})();

/* 탭 전환 애니메이션 + 좌우로 쓸어 넘기기 (2026-11-20, 토스처럼)
   - 하단 탭 · 영상/공부/도구 위쪽 칸 · 내 공부방 칸: 선택 표시가 이전 칸에서 새 칸으로 스르륵 이동
   - 위쪽 칸이 있는 화면에서는 본문을 옆으로 쓸면 이웃 칸으로 넘어가고, 내용이 그 방향에서 밀려 들어옴 */
(() => {
  const SEL = ".tabbar, .app-seg, .nbt";
  const KEY = "glide", now = () => Date.now();
  const items = c => [...c.children].filter(x => /^(A|BUTTON)$/.test(x.tagName));
  const idxOn = c => items(c).findIndex(x => x.classList.contains("on"));
  const keyOf = c => c.classList.contains("tabbar") ? "tabbar" : (c.getAttribute("aria-label") || c.className);
  const read = () => { try { const v = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); return v && now() - v.t < 6000 ? v : null; } catch (e) { return null; } };
  const save = v => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...v, t: now() })); } catch (e) {} };
  const pend = read();
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function slideIn(c, dir) {  // 칸 아래 내용이 넘긴 방향에서 들어옴
    if (reduce || !dir) return;
    let el = c.nextElementSibling;
    while (el && (el.hidden || getComputedStyle(el).display === "none")) el = el.nextElementSibling;
    if (!el) return;
    el.classList.remove("sl-l", "sl-r"); void el.offsetWidth; el.classList.add(dir > 0 ? "sl-r" : "sl-l");
    el.addEventListener("animationend", () => el.classList.remove("sl-l", "sl-r"), { once: true });
  }

  function setup(c) {
    if (c.dataset.gl || !items(c).length) return; c.dataset.gl = "1";
    const g = document.createElement("span"); g.className = "glide"; g.setAttribute("aria-hidden", "true");
    c.prepend(g);
    const skin = () => {  // 선택 칸의 배경·그림자·모서리를 그대로 가져와 움직이는 표시로
      c.classList.remove("gl-on");
      const on = items(c)[idxOn(c)]; if (on) { const s = getComputedStyle(on); g.style.background = s.backgroundColor; g.style.boxShadow = s.boxShadow; g.style.borderRadius = s.borderRadius; }
      c.classList.add("gl-on");
    };
    // 움직임은 transform만 GPU(합성 스레드)에서 → 새 페이지가 그려지느라 바빠도 끊기지 않게 (2026-11-20)
    let busy = 0, anim = null;
    const pos = it => `translate3d(${it.offsetLeft}px,${it.offsetTop}px,0)`;
    const place = (i, animate) => {
      const it = items(c)[i]; if (!it) { g.style.opacity = 0; return; }
      if (!animate && busy && now() - busy < 450) return;  // 움직이는 중에는 글꼴·크기 맞춤으로 끊지 않기
      const from = g.style.transform, to = pos(it);
      g.style.opacity = 1; g.style.width = it.offsetWidth + "px"; g.style.height = it.offsetHeight + "px";
      g.style.transform = to;
      if (animate && !reduce && from && from !== to && g.animate) {
        if (anim) anim.cancel();
        busy = now();
        anim = g.animate([{ transform: from }, { transform: to }], { duration: 340, easing: "cubic-bezier(.22,.8,.24,1)" });
        anim.onfinish = () => { busy = 0; anim = null; };
      }
    };
    skin();
    document.addEventListener("cafe-theme", skin);  // 라이트↔다크 전환 때 선택 표시 색 다시 맞추기 (2026-12-01)
    const cur = idxOn(c);
    if (pend && pend.k === keyOf(c) && pend.from !== cur && items(c)[pend.from]) {
      place(pend.from, false); busy = now(); requestAnimationFrame(() => place(cur, true));
      if (pend.slide) slideIn(c, pend.dir);
    } else place(cur, false);
    let last = cur;
    new MutationObserver(() => { const i = idxOn(c); if (i !== last) { const dir = i > last ? 1 : -1; last = i; place(i, true); if (c.matches(".nbt, .app-seg") && !c.querySelector("a")) slideIn(c, dir); } })
      .observe(c, { subtree: true, attributes: true, attributeFilter: ["class"] });
    new MutationObserver(skin).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", () => place(idxOn(c), false));
    if (document.fonts) document.fonts.ready.then(() => place(idxOn(c), false));
    // 다른 페이지로 가는 칸(링크): 누르는 순간 지금 화면에서 바로 미끄러지고, 그동안 새 페이지를 받아요 (2026-11-20)
    c.go = to => {
      const list = items(c), from = idxOn(c); if (to < 0 || to === from || !list[to]) return false;
      list.forEach((x, k) => x.classList.toggle("on", k === to)); last = to; place(to, true);
      return true;
    };
    c.addEventListener("click", e => {
      const a = e.target.closest("a"); if (!a || !c.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const to = items(c).indexOf(a); if (to === idxOn(c)) return;
      c.go(to);
    });
  }
  const run = () => document.querySelectorAll(SEL).forEach(setup);
  run(); setTimeout(run, 400); setTimeout(run, 1500);  // 공부방 칸은 늦게 그려질 수 있어요
  addEventListener("pageshow", e => { if (e.persisted) document.querySelectorAll(SEL).forEach(c => { const g = c.querySelector(".glide"); if (g) g.style.transition = "none"; }); });

  // 좌우로 쓸어 넘기기: 위쪽 칸이 있는 화면에서만
  let sx = 0, sy = 0, st = 0, ok = false;
  const segOf = () => [...document.querySelectorAll("main .nbt, main .app-seg")].find(c => c.offsetParent);
  const blocked = t => {
    if (t.closest("input, textarea, select, [contenteditable], iframe, video, .no-swipe, .tabbar, .top, .srch, .glide-skip")) return true;
    for (let el = t; el && el !== document.body; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 2) return true;
    }
    return false;
  };
  addEventListener("touchstart", e => {
    ok = false; if (e.touches.length !== 1) return;
    const p = e.touches[0]; if (p.clientX < 24 || p.clientX > innerWidth - 24) return;  // 화면 가장자리는 브라우저 뒤로가기 몸짓
    if (!segOf() || blocked(e.target) || (getSelection && String(getSelection()))) return;
    sx = p.clientX; sy = p.clientY; st = now(); ok = true;
  }, { passive: true });
  addEventListener("touchend", e => {
    if (!ok) return; ok = false;
    const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
    if (now() - st > 700 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const c = segOf(); if (!c) return;
    const list = items(c), from = idxOn(c), to = from + (dx < 0 ? 1 : -1);
    const it = list[to]; if (!it) return;
    if (it.tagName === "A") { if (c.go) c.go(to); location.href = it.href; }
    else it.click();
  }, { passive: true });
})();

/* 탭·칸 페이지 미리 받기 (2026-11-20): 화면이 다 뜬 뒤 한가할 때 + 손가락이 닿는 순간 → 누르면 바로 열림 */
(() => {
  if (!("serviceWorker" in navigator)) return;
  const send = urls => navigator.serviceWorker.ready.then(r => { const w = navigator.serviceWorker.controller || r.active; if (w) w.postMessage({ prefetch: urls }); }).catch(() => {});
  const links = () => [...document.querySelectorAll(".tabbar a, main .app-seg a")].map(a => a.getAttribute("href")).filter(h => h && h.startsWith("/") && h !== location.pathname);
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  addEventListener("load", () => setTimeout(() => idle(() => { if (matchMedia("(max-width: 899px)").matches && !(navigator.connection && navigator.connection.saveData)) send([...new Set(links())]); }), 1500));
  addEventListener("touchstart", e => { const a = e.target.closest && e.target.closest(".tabbar a, main .app-seg a"); if (a) send([a.getAttribute("href")]); }, { passive: true });
})();


/* 휴대폰 글 본문 양쪽 맞춤 보정 (2026-12-01)
   양쪽 맞춤은 줄 끝에 긴 영어 단어(connected, wanna·gonna·gotta처럼 끊을 수 없는 덩어리)가 걸리면
   그 줄의 단어 사이를 크게 벌려요. 카카오톡 브라우저처럼 영어 하이픈 나누기가 안 되는 곳도 있어서,
   그린 뒤 문단마다 줄별 단어 사이를 재고, 눈에 띄게 벌어진 줄이 있는 문단만 왼쪽 정렬로 바꿔요. */
(() => {
  const mq = window.matchMedia && matchMedia("(max-width: 899px)");
  const SEL = ".pv2 .pb>p, .pv2 .pb>ul:not([class])>li, .pv2 .pb>ol:not([class])>li";
  const gappy = p => {
    const fs = parseFloat(getComputedStyle(p).fontSize) || 16, lim = fs * 0.7;  // 보통 띄어쓰기는 0.25em 안팎 — 0.7em 넘게 벌어진 줄이 있으면 왼쪽 정렬
    const lines = new Map(), tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent, re = /\S+/g; let m;
      while ((m = re.exec(t))) {
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        for (const b of r.getClientRects()) {
          if (!b.width) continue;
          const k = Math.round(b.top / 4);
          (lines.get(k) || lines.set(k, []).get(k)).push([b.left, b.right]);
        }
      }
    }
    const ks = [...lines.keys()].sort((a, b) => a - b); ks.pop();  // 마지막 줄은 원래 왼쪽 정렬
    return ks.some(k => { const w = lines.get(k).sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < w.length; i++) if (w[i][0] - w[i - 1][1] > lim) return true; return false; });
  };
  const run = () => {
    const ps = document.querySelectorAll(SEL); if (!ps.length) return;
    ps.forEach(p => { p.style.textAlign = ""; });
    if (!mq || !mq.matches) return;
    ps.forEach(p => { if (getComputedStyle(p).textAlign === "justify" && gappy(p)) p.style.textAlign = "left"; });
  };
  let tm = 0; const later = () => { clearTimeout(tm); tm = setTimeout(run, 150); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  addEventListener("load", run); addEventListener("resize", later);
  if (mq) (mq.addEventListener ? mq.addEventListener("change", later) : mq.addListener(later));
})();
