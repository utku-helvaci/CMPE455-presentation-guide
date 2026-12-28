(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const say = window.GUIDE;
  // everything you type or tick stays in this browser
  const KEY = "stma-guide";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };

  const names = () => {
    for (const p of ["A", "B"]) for (const e of $$(`[data-p="${p}"]`)) {
      e.dataset.default ??= e.textContent;
      e.textContent = saved["name" + p]?.trim() || e.dataset.default;
    }
  };
  for (const input of $$("[data-name]")) {
    input.value = saved["name" + input.dataset.name] || "";
    input.addEventListener("input", () => { saved["name" + input.dataset.name] = input.value; save(); names(); });
  }
  names();

  const addr = $("#addr");
  const setAddr = () => { for (const e of $$(".addr")) e.textContent = saved.addr?.trim() || "SERVER-ADDRESS"; };
  addr.value = saved.addr || "";
  addr.addEventListener("input", () => { saved.addr = addr.value.replace(/^https?:\/\/|[:/].*$/g, ""); save(); setAddr(); });
  setAddr();

  for (const box of $$("[data-k]")) {
    box.checked = Boolean(saved[box.dataset.k]);
    box.addEventListener("change", () => { saved[box.dataset.k] = box.checked; save(); });
  }

  async function copy(text, button) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const area = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(area); area.select(); document.execCommand("copy"); area.remove();
    }
    button.dataset.label ??= button.textContent;
    button.textContent = say.copied; button.classList.add("done");
    setTimeout(() => { button.textContent = button.dataset.label; button.classList.remove("done"); }, 1400);
  }
  document.addEventListener("click", (event) => {
    const button = event.target.closest(".cmd .copy, .lp button");
    if (!button) return;
    event.preventDefault();
    copy(button.dataset.text ?? $("code", button.parentElement).textContent, button);
  });

  // the texts to paste as logpoints, labelled for the laptop that is chosen
  function logpoints() {
    const role = saved.role || "STUDENT";
    for (const r of $$('[name="role"]')) r.checked = r.value === role;
    $("#lp tbody").replaceChildren(...STMA_LOGPOINTS(role).map((l) => {
      const row = document.createElement("tr"), place = `${l.file}:${l.line}`;
      const add = (...nodes) => { const cell = document.createElement("td"); cell.append(...nodes); row.append(cell); return cell; };
      const small = Object.assign(document.createElement("button"), { type: "button", textContent: say.copyline });
      small.dataset.text = place;
      const span = Object.assign(document.createElement("span"), { className: "cell" });
      span.append(Object.assign(document.createElement("code"), { textContent: place }), small);
      add(span); add(say.when[l.when] || l.when); add(say.shows[l.shows] || l.shows);
      const big = Object.assign(document.createElement("button"), { type: "button", textContent: say.copy });
      big.dataset.text = l.text; add(big);
      return row;
    }));
  }
  for (const r of $$('[name="role"]')) r.addEventListener("change", () => { saved.role = r.value; save(); logpoints(); });
  logpoints();

  // pictures in full size
  const viewer = $("#viewer");
  document.addEventListener("click", (event) => {
    const zoom = event.target.closest(".zoom");
    if (!zoom) return;
    event.preventDefault();
    const pic = $(".pic", zoom).cloneNode(true);
    const holder = $("div", viewer);
    holder.className = zoom.closest(".term") ? "term" : "";
    holder.replaceChildren(pic);
    viewer.showModal(); viewer.scrollTo(0, 0);
  });
  viewer.addEventListener("click", (event) => { if (event.target === viewer || event.target.closest(".close")) viewer.close(); });

  // rehearsal clock: marks the step where you should be
  const clock = $("#clock"), start = $("#start"), reset = $("#reset"), timed = $$("[data-at]");
  let began = 0, passed = 0, timer = null;
  const seconds = () => passed + (timer ? (Date.now() - began) / 1000 : 0);
  function tick() {
    const s = Math.floor(seconds());
    clock.textContent = s >= 1200 ? say.over : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    clock.parentElement.classList.toggle("over", s >= 1200);
    const now = timed.filter((a) => Number(a.dataset.at) <= s).at(-1);
    for (const a of timed) a.classList.toggle("now", (timer || s > 0) && a === now);
  }
  start.addEventListener("click", () => {
    if (timer) { passed = seconds(); clearInterval(timer); timer = null; start.textContent = say.go; }
    else { began = Date.now(); timer = setInterval(tick, 250); start.textContent = say.stop; reset.hidden = false; }
    tick();
  });
  reset.addEventListener("click", () => {
    clearInterval(timer); timer = null; passed = 0; start.textContent = say.start; reset.hidden = true; tick();
  });

  // where you are on the page
  const links = new Map($$(".rail a[href^='#']").map((a) => [a.getAttribute("href").slice(1), a]));
  const places = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  function here() {
    const place = places.filter((p) => p.getBoundingClientRect().top < innerHeight * 0.3).at(-1);
    for (const [id, a] of links) a.classList.toggle("here", id === place?.id);
  }
  addEventListener("scroll", () => requestAnimationFrame(here), { passive: true });
  here();

  // questions
  const cards = $$(".qa");
  $("#openall").addEventListener("click", () => cards.forEach((c) => { c.open = true; }));
  $("#closeall").addEventListener("click", () => cards.forEach((c) => { c.open = false; c.classList.remove("asked"); }));
  let left = [];
  $("#ask").addEventListener("click", () => {
    if (!left.length) left = [...cards].sort(() => Math.random() - 0.5);
    for (const c of cards) { c.open = false; c.classList.remove("asked"); }
    const card = left.pop();
    card.classList.add("asked"); card.scrollIntoView({ block: "center" }); $("summary", card).focus({ preventScroll: true });
  });

  // a link to a folded part opens it
  const unfold = (hash) => { const part = document.getElementById(hash.slice(1)); if (part?.matches("details")) part.open = true; };
  unfold(location.hash);
  document.addEventListener("click", (event) => { const a = event.target.closest("a[href^='#']"); if (a) unfold(a.getAttribute("href")); });

  // printing: everything open; or only the cue sheet
  const folded = [];
  addEventListener("beforeprint", () => { for (const d of $$("main details")) if (!d.open) { folded.push(d); d.open = true; } });
  addEventListener("afterprint", () => { for (const d of folded.splice(0)) d.open = false; document.body.classList.remove("only-cues"); });
  $("#printcues").addEventListener("click", () => { document.body.classList.add("only-cues"); print(); });

  if (matchMedia("(max-width: 1080px)").matches) {
    $("#menu").open = false;
    $("#menu").addEventListener("click", (event) => { if (event.target.closest("a")) $("#menu").open = false; });
  }
})();
