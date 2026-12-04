/* 프로이트일까, 융일까 — 화면 흐름: 시작 → 본캐 9문항 → 그림자 2문항 → 결과 */
(() => {
  const app = document.getElementById("app");
  const TOTAL = QUESTIONS.length + 2;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let state;

  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function reset() {
    state = {
      step: 0, // 0..TOTAL-1 question index
      answers: [], // per step: index of chosen option in that step's option list (original order)
      orders: [...QUESTIONS.map(() => shuffle([0, 1])), shuffle([0, 1, 2, 3]), shuffle([0, 1, 2, 3])],
    };
  }

  /* ---------- sheet handling ---------- */
  function mount(html, tilt) {
    const old = app.querySelector(".sheet");
    const put = () => {
      app.innerHTML = "";
      const s = document.createElement("section");
      s.className = "sheet" + (reduced ? "" : " enter");
      s.style.setProperty("--tilt", (tilt ?? (Math.random() * 2.4 - 1.2)).toFixed(2) + "deg");
      s.innerHTML = html;
      app.appendChild(s);
      window.scrollTo(0, 0);
      return s;
    };
    if (old && !reduced) {
      old.classList.remove("enter");
      old.classList.add("leave");
      return new Promise((r) => setTimeout(() => r(put()), 360));
    }
    return Promise.resolve(put());
  }

  /* ---------- start ---------- */
  async function start() {
    reset();
    const s = await mount(`
      <div class="clip"></div>
      <div class="tw" style="font-size:13px; letter-spacing:.18em; margin-top:8px">WIEN · 1907 · CASE FILE</div>
      <hr class="rule">
      <div class="muted" style="font-size:14px; margin-top:12px">뮤지컬 〈샤이닝〉 상담실</div>
      <h1>오늘 밤,<br>당신을 맡을<br>선생님은?</h1>
      <div class="pen note">프로이트 선생님일까, 융 선생님일까</div>
      <p class="story muted">1907년, 처음 만나 열세 시간을 쉬지 않고 이야기한 두 사람은 6년 뒤 각자의 길을 갑니다. 당신의 마음은 누구의 상담실로 향할까요?</p>
      <div class="spacer"></div>
      <hr class="dash">
      <div class="tw meta">PATIENT : ____________<br>QUESTIONS : ${TOTAL} &nbsp;·&nbsp; 2 MIN</div>
      <div class="coffee" style="right:-46px; bottom:150px"></div>
      <button class="btn dark" id="go" style="margin-top:22px">상담 시작</button>
      <div class="tw fine">※ FOR FUN · NOT A DIAGNOSIS</div>`, -1.4);
    s.querySelector("#go").onclick = () => question(0);
  }

  /* ---------- questions ---------- */
  function stepData(i) {
    if (i < QUESTIONS.length) {
      const q = QUESTIONS[i];
      return { kind: "main", q: q.q, options: [q.a, q.b].map((o) => o.t) };
    }
    const sq = i === QUESTIONS.length ? SHADOW_Q : LIGHT_Q;
    return { kind: i === QUESTIONS.length ? "shadow" : "light", q: sq.q, options: sq.options.map((o) => o.t) };
  }

  async function question(i) {
    state.step = i;
    const d = stepData(i);
    const order = state.orders[i];
    const kicker = d.kind === "shadow"
      ? `<div class="pen kicker">이번엔 조금 다른 질문입니다. 떠오르는 대로.</div>`
      : d.kind === "light" ? `<div class="pen kicker">마지막 질문입니다.</div>` : "";
    const s = await mount(`
      <div class="tw head"><span>${d.kind === "main" ? "상담 질문지" : "추가 질문"} · Q.${pad(i + 1)}</span><span>${pad(i + 1)} / ${pad(TOTAL)}</span></div>
      <hr class="rule">
      ${kicker}
      <div class="q" style="${kicker ? "margin-top:18px" : ""}"><span class="qt"></span><span class="caret"></span></div>
      <div class="opts">${order.map((k) => `
        <button class="opt" data-k="${k}"><span class="box"><svg viewBox="0 0 32 32"><path d="M6 17 L13 24 L28 4"/></svg></span><span>${esc(d.options[k])}</span></button>`).join("")}
      </div>
      <div class="spacer"></div>
      <div class="pen penline"></div>
      <div class="row" style="justify-content:space-between; align-items:center">
        <button class="back" ${i === 0 ? "disabled style=visibility:hidden" : ""}>← 이전 장</button>
        <span class="tw" style="font-size:12px; color:var(--ink-faint)">— turn the page —</span>
      </div>`);
    const qt = s.querySelector(".qt"), caret = s.querySelector(".caret"), opts = s.querySelector(".opts");
    let done = false;
    const finish = () => { if (done) return; done = true; qt.textContent = d.q; caret.remove(); opts.classList.add("show"); };
    if (reduced) finish();
    else {
      let n = 0;
      const tick = () => { if (done) return; qt.textContent = d.q.slice(0, ++n); if (n < d.q.length) setTimeout(tick, 42); else setTimeout(finish, 180); };
      setTimeout(tick, 380);
      s.addEventListener("click", (e) => { if (!e.target.closest(".opt, .back")) finish(); });
    }
    let picked = false;
    s.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
      if (!done) { finish(); return; }
      if (picked) return;
      picked = true;
      b.classList.add("on");
      state.answers[i] = Number(b.dataset.k);
      const pl = s.querySelector(".penline");
      pl.textContent = PEN_NOTES[Math.floor(Math.random() * PEN_NOTES.length)];
      setTimeout(() => pl.classList.add("show"), 220);
      setTimeout(() => (i + 1 < TOTAL ? question(i + 1) : result()), reduced ? 250 : 900);
    }));
    const back = s.querySelector(".back");
    if (i > 0) back.onclick = () => { state.answers.length = i - 1; question(i - 1); };
  }

  /* ---------- result ---------- */
  function compute() {
    let f = 0, j = 0;
    QUESTIONS.forEach((q, i) => { const side = [q.a, q.b][state.answers[i]].side; side === "F" ? f++ : j++; });
    const sh = SHADOW_Q.options[state.answers[QUESTIONS.length]];
    const li = LIGHT_Q.options[state.answers[QUESTIONS.length + 1]];
    return { type: f > j ? "F" : "J", f, j, shadow: sh, light: li };
  }
  const bar = (n, total = QUESTIONS.length) => "▮".repeat(n) + "·".repeat(total - n);

  async function result() {
    const r = compute();
    const R = RESULTS[r.type];
    const s = await mount(`
      <div class="clip"></div>
      <div class="tw" style="font-size:13px; letter-spacing:.12em; margin-top:6px">상담 기록 · CASE No. 1216</div>
      <hr class="rule">
      <div class="tw" style="font-size:14px; margin-top:12px">담당 : ${R.doctor}</div>
      <div class="label" style="margin-top:24px">선생님의 메모</div>
      <div class="verdict">${R.title}</div>
      <p class="body">${R.body}</p>
      <div style="position:relative">
        <div class="label" style="margin-top:14px; font-size:12px">본캐 ${QUESTIONS.length}문항 중</div>
        <div class="tw ratio" style="margin-top:4px">FREUD  ${bar(r.f)} ${r.f}\nJUNG   ${bar(r.j)} ${r.j}</div>
        <img class="seal" alt="${R.name} 상담 완료 도장">
      </div>
      <hr class="dash" style="margin-top:16px">
      <div class="label" style="margin-top:14px">융이 말한 당신의 그림자${r.type === "F" ? ` <span style="font-size:11px">(프로이트식으로는 억압·투사)</span>` : ""}</div>
      <div class="pen shadow-name fade-in" style="animation-delay:1.5s">${r.shadow.shadow}</div>
      <div class="small">${r.shadow.line}</div>
      <div class="label" style="margin-top:14px">그림자 속 빛</div>
      <div class="pen shadow-name fade-in" style="animation-delay:1.9s">${r.light.light}</div>
      <div class="small">부러움은 아직 꺼내지 않은 내 모습일 수 있습니다.<br><span style="font-size:11px; color:var(--ink-faint)">후대 융 학파의 해석</span></div>
      <hr class="dash" style="margin-top:14px">
      <div style="font-size:14px; margin-top:12px">다음 상담 : <span class="pen" style="font-size:21px">${SHOW.title}에서</span></div>
      <div class="coffee" style="left:-64px; bottom:130px; width:130px; height:130px"></div>
      <div class="spacer"></div>
      <div class="row" style="margin-top:18px">
        <button class="btn line" id="save">기록지 저장</button>
        <button class="btn dark" id="share">X에 공유</button>
      </div>
      <div class="show-info">${SHOW.title} · ${SHOW.dates}<br>${SHOW.venue} · <a href="${SHOW.link}" target="_blank" rel="noopener">${SHOW.linkLabel} ›</a></div>
      <p class="disclaimer" style="text-align:center">재미로 즐기는 테스트이며, 심리 진단이 아닙니다.</p>
      <button class="again" id="again">↺ 처음부터 다시 하기</button>`, -0.8);
    s.classList.add("thud");
    fontsReady().then(() => { const img = s.querySelector(".seal"); img.src = sealCanvas(R).toDataURL("image/png"); img.classList.add("slam"); }).catch(() => {});
    s.querySelector("#again").onclick = start;
    s.querySelector("#save").onclick = () => saveCard(r);
    s.querySelector("#share").onclick = () => shareCard(r);
  }

  /* 도장 하나를 그려 페이지와 공유 이미지에 똑같이 쓴다 (260x260, 이미 -14도 기울어 있음) */
  function sealCanvas(R) {
    const N = 260, c = document.createElement("canvas"); c.width = c.height = N;
    const t = c.getContext("2d");
    // 결이 고정된 잡음: 매번 같은 도장이 나오게
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const ring = (r, w, wobble) => {
      t.lineWidth = w; t.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 90) {
        const rr = r + Math.sin(a * 5 + 1) * wobble + Math.sin(a * 13) * wobble * 0.5;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        a === 0 ? t.moveTo(px, py) : t.lineTo(px, py);
      }
      t.closePath(); t.stroke();
    };
    t.translate(N / 2, N / 2); t.rotate(-0.25);
    t.strokeStyle = t.fillStyle = "#a8231b";
    ring(112, 8, 1.6); ring(96, 3, 1.1);
    t.textAlign = "center"; t.textBaseline = "alphabetic";
    t.font = "22px CardTW, monospace"; t.fillText(R.seal[0], 0, -40);
    t.font = "700 42px CardGung, CardGowun"; t.fillText("상담 완료", 0, 15);
    t.font = "22px CardTW, monospace"; t.fillText(R.seal[1], 0, 60);
    // 잉크가 덜 묻은 곳: 도장 잉크 안에서만 살짝 빠진다(종이에는 영향 없음)
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 220; i++) { t.fillStyle = `rgba(0,0,0,${0.12 + rnd() * 0.3})`; t.beginPath(); t.arc(rnd() * N, rnd() * N, 0.5 + rnd() * 1.6, 0, 7); t.fill(); }
    t.globalCompositeOperation = "destination-in"; t.fillStyle = "rgba(0,0,0,.9)"; t.fillRect(0, 0, N, N);
    return c;
  }

  /* ---------- share card (1080x1350) ---------- */
  // 이미지용 글꼴은 이름을 따로 붙여 직접 불러온다. 휴대폰에서 페이지 글꼴 이름으로만 부르면
  // 캔버스가 기본 글꼴로 그려지는 일이 있었다 (2026-12 실제 휴대폰 공유 이미지).
  const CARD_FONTS = {
    CardGowun: "fonts/gowun-regular.woff2",
    CardTW: "fonts/special-elite.woff2",
    CardTWK: "fonts/nanum-gothic-coding.woff2",
    CardPen: "fonts/shindongyup.woff2",
    CardGung: "fonts/chosun-gs.woff2",
  };
  let cardFontsLoaded = null;
  function fontsReady() {
    if (!cardFontsLoaded) {
      cardFontsLoaded = Promise.all(Object.entries(CARD_FONTS).map(async ([fam, url]) => {
        const face = new FontFace(fam, `url(${new URL(url, location.href)})`);
        await face.load();
        document.fonts.add(face);
      })).catch((e) => { cardFontsLoaded = null; throw e; });
    }
    return cardFontsLoaded;
  }
  function wrap(ctx, text, maxW) {
    const out = []; let line = "";
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trim() ? ch : ""; }
      else line += ch;
    }
    if (line) out.push(line);
    return out;
  }
  async function drawCard(r) {
    await fontsReady();
    const R = RESULTS[r.type];
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    // desk
    let g = x.createLinearGradient(0, 0, W * .6, H);
    g.addColorStop(0, "#3a2516"); g.addColorStop(.55, "#1d120a"); g.addColorStop(1, "#0b0705");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(220, 80, 0, 220, 80, 700);
    g.addColorStop(0, "rgba(255,196,110,.42)"); g.addColorStop(1, "rgba(255,196,110,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // sheet
    x.save();
    x.translate(W / 2, H / 2); x.rotate(-0.012); x.translate(-W / 2, -H / 2);
    const sx = 90, sy = 90, sw = 900, sh = 1170;
    x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = 50; x.shadowOffsetY = 26;
    x.fillStyle = "#eadcbc"; x.fillRect(sx, sy, sw, sh);
    x.shadowColor = "transparent";
    g = x.createRadialGradient(sx + 160, sy, 0, sx + 160, sy, 760);
    g.addColorStop(0, "rgba(255,226,170,.55)"); g.addColorStop(1, "rgba(255,226,170,0)");
    x.fillStyle = g; x.fillRect(sx, sy, sw, sh);
    g = x.createRadialGradient(sx + sw / 2, sy + sh / 2, sh * .35, sx + sw / 2, sy + sh / 2, sh * .78);
    g.addColorStop(0, "rgba(95,60,20,0)"); g.addColorStop(1, "rgba(95,60,20,.35)");
    x.fillStyle = g; x.fillRect(sx, sy, sw, sh);
    // grain
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * .06})`; x.fillRect(sx + Math.random() * sw, sy + Math.random() * sh, 1.6, 1.6); }
    const L = sx + 66, Rr = sx + sw - 66;
    const ink = "#2b2217", soft = "#5b4c37", pen = "#1b3a8c";
    x.textBaseline = "alphabetic";
    let y = sy + 96;
    x.fillStyle = ink; x.font = "30px CardTW, CardTWK, monospace"; x.fillText("상담 기록 · CASE No. 1216", L, y);
    y += 22; x.fillRect(L, y, Rr - L, 3);
    y += 56; x.font = "32px CardTW, CardTWK, monospace"; x.fillText("담당 : " + R.doctor, L, y);
    y += 74; x.fillStyle = soft; x.font = "30px CardGowun"; x.fillText("선생님의 메모", L, y);
    x.fillStyle = ink; x.font = "58px CardGowun";
    for (const ln of R.title.split("<br>")) { y += 78; x.fillText(ln, L, y); }
    y += 56; x.fillStyle = soft; x.font = "24px CardGowun"; x.fillText("본캐 9문항 중", L, y); x.fillStyle = ink;
    y += 44; x.font = "32px CardTW, monospace";
    x.fillText(`FREUD  ${bar(r.f)} ${r.f}`, L, y); y += 46; x.fillText(`JUNG   ${bar(r.j)} ${r.j}`, L, y);
    // seal: 페이지와 같은 sealCanvas() 를 그대로 얹는다
    x.drawImage(sealCanvas(R), Rr - 250, y - 160);
    x.textAlign = "left";
    y += 48; x.setLineDash([8, 7]); x.strokeStyle = "rgba(43,34,23,.45)"; x.lineWidth = 2; x.beginPath(); x.moveTo(L, y); x.lineTo(Rr, y); x.stroke(); x.setLineDash([]);
    y += 60; x.fillStyle = soft; x.font = "30px CardGowun"; x.fillText("융이 말한 그림자", L, y);
    y += 70; x.fillStyle = pen; x.font = "58px CardPen"; x.fillText(r.shadow.shadow, L, y);
    x.fillStyle = "#6b5a42"; x.font = "27px CardGowun";
    for (const ln of wrap(x, r.shadow.line, Rr - L)) { y += 42; x.fillText(ln, L, y); }
    y += 62; x.fillStyle = soft; x.font = "30px CardGowun"; x.fillText("그림자 속 빛", L, y);
    y += 70; x.fillStyle = pen; x.font = "58px CardPen"; x.fillText(r.light.light, L, y);
    y += 50; x.setLineDash([8, 7]); x.beginPath(); x.moveTo(L, y); x.lineTo(Rr, y); x.stroke(); x.setLineDash([]);
    y += 64; x.fillStyle = ink; x.font = "32px CardGowun"; x.fillText("다음 상담 :", L, y); const lw = x.measureText("다음 상담 : ").width;
    x.fillStyle = pen; x.font = "46px CardPen"; x.fillText(SHOW.title + "에서", L + lw + 6, y);
    x.fillStyle = "#7a6a52"; x.font = "24px CardTW, monospace"; x.textAlign = "center";
    x.fillText(SITE_URL.replace("https://", "") + "  ·  FOR FUN, NOT A DIAGNOSIS", sx + sw / 2, sy + sh - 44);
    x.restore();
    return new Promise((res) => c.toBlob(res, "image/png"));
  }
  const fileName = (r) => `shining-counsel-${r.type === "F" ? "freud" : "jung"}.png`;
  async function saveCard(r) {
    const blob = await drawCard(r);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName(r);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function shareCard(r) {
    const R = RESULTS[r.type];
    const text = `나의 담당 선생님은 ${R.name} — ${R.plain}\n그림자: ${r.shadow.shadow} · 그림자 속 빛: ${r.light.light}\n#뮤지컬샤이닝 #샤이닝상담실`;
    try {
      const blob = await drawCard(r);
      const file = new File([blob], fileName(r), { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: text + "\n" + SITE_URL });
        return;
      }
    } catch (e) { if (e && e.name === "AbortError") return; }
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(SITE_URL)}`, "_blank", "noopener");
  }

  // debug hook for screenshots: ?demo=result-J / result-F / q3
  const demo = new URLSearchParams(location.search).get("demo");
  if (demo) {
    reset();
    if (demo.startsWith("result")) {
      const want = demo.endsWith("F") ? "F" : "J";
      QUESTIONS.forEach((q, i) => (state.answers[i] = [q.a, q.b].findIndex((o) => o.side === (i < 6 ? want : want === "F" ? "J" : "F"))));
      state.answers[QUESTIONS.length] = want === "F" ? 1 : 0;
      state.answers[QUESTIONS.length + 1] = want === "F" ? 1 : 0;
      result();
      if (demo.includes("card")) drawCard(compute()).then((b) => { const img = new Image(); img.src = URL.createObjectURL(b); img.id = "card"; img.style.cssText = "position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:9"; document.body.appendChild(img); });
    } else if (demo.startsWith("q")) question(Number(demo.slice(1)) - 1);
  } else start();
})();
