const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|\s)_(.+?)_(?=\s|$|[.,])/g, "$1<i>$2</i>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\n/g, "<br>");
const inr = n => "₹" + Number(n).toLocaleString("en-IN");
const api = async (url, body) => {
  const r = await fetch(url, body ? {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)} : undefined);
  const j = await r.json(); if (!r.ok) throw new Error(j.error || "Request failed"); return j;
};
document.querySelectorAll(".tab").forEach(b => b.onclick = () => {
  document.querySelectorAll(".tab,.panel").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); $("#" + b.dataset.tab).classList.add("active");
  if (b.dataset.tab === "manual") wiz.render();
});

/* ---------------- AI chat ---------------- */
const sid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const log = $("#log");
function add(html, cls = "") { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
function cardHTML(c, i) {
  return `<div class="card" data-i="${i + 1}"><b>${i + 1}. ${esc(c.name)}</b><div class="price">${inr(c.price_per_day)}/day${c.total ? " · " + inr(c.total) : ""}</div>
  <div class="mut">⭐ ${c.rating} · ${c.available} unit(s) free</div>${Object.entries(c.specs).map(([k, v]) => `<div class="mut">${esc(k)}: ${esc(v)}</div>`).join("")}</div>`;
}
function tableHTML(t) {
  return `<div class="tbl"><table><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${t.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</table></div>`;
}
function nlpHTML(n) {
  const ents = Object.entries(n.entities).map(([k, v]) => `<span class="tag">${esc(k)}: ${esc(typeof v === "object" ? JSON.stringify(v) : v)}</span>`).join("") || "<i>none</i>";
  return `<details><summary>🧠 NLP: intent = <b>${esc(n.intent)}</b> (${n.confidence})</summary>Entities: ${ents}</details>`;
}
async function send(text) {
  text = (text || $("#msg").value).trim(); if (!text) return;
  $("#msg").value = ""; $("#chips").innerHTML = ""; add(esc(text), "user");
  const wait = add("…");
  try {
    const o = await api("/api/chat", {session_id: sid, message: text});
    wait.innerHTML = fmt(o.reply) + (o.cards.length ? `<div class="cards">${o.cards.map(cardHTML).join("")}</div>` : "")
      + (o.comparison ? tableHTML(o.comparison) : "") + nlpHTML(o.nlp);
    wait.querySelectorAll(".card").forEach(c => c.onclick = () => send(c.dataset.i));
    $("#chips").innerHTML = o.quick.map(q => `<button class="chip">${esc(q)}</button>`).join("");
    document.querySelectorAll(".chip").forEach(c => c.onclick = () => send(c.textContent));
  } catch (e) { wait.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
  log.scrollTop = log.scrollHeight;
}
$("#send").onclick = () => send(); $("#msg").onkeydown = e => e.key === "Enter" && send();
add("Hi! 👋 Tell me what you need — e.g. <i>“I need a laptop for 3 days for coding”</i>. Tamil/Tanglish works too (<i>“லேப்டாப் வேணும்”</i>).");

/* ---------------- Manual booking wizard ---------------- */
const wiz = {
  st: {step: 0, cat: null, item: null, start: "", days: 1, cust: {name: "", phone: "", email: ""}, msg: "", done: null},
  names: ["Category", "Equipment", "Date", "Duration", "Details", "Book"],
  async render() {
    const s = this.st, el = $("#wiz");
    const head = `<div class="steps">${this.names.map((n, i) => `<span class="step ${i <= s.step ? "on" : ""}">${i + 1}. ${n}</span>`).join("")}</div>`;
    let body = "";
    if (s.done) {
      const b = s.done;
      body = `<h3 class="ok">✅ Booked! ID ${b.id}</h3><p>${esc(b.item_name)} · ${b.start_date} → ${b.end_date} (${b.days} days) · <b>${inr(b.total)}</b></p><button class="pri" id="again">New booking</button>`;
    } else if (s.step === 0) {
      const cats = await api("/api/categories");
      body = `<h3>Choose a category</h3><div class="grid">${cats.map(c => `<div class="card cat" data-c="${c.id}"><b>${c.icon}</b>${c.label}</div>`).join("")}</div>`;
    } else if (s.step === 1) {
      const items = await api("/api/equipment?category=" + s.cat);
      body = `<h3>Select equipment</h3><div class="cards">${items.map(i => `<div class="card" data-i="${i.id}"><b>${esc(i.name)}</b><div class="price">${inr(i.price_per_day)}/day</div><div class="mut">⭐ ${i.rating} · ${i.stock} in stock</div>${Object.entries(i.specs).map(([k, v]) => `<div class="mut">${esc(k)}: ${esc(v)}</div>`).join("")}</div>`).join("")}</div>`;
    } else if (s.step === 2) {
      const today = new Date().toISOString().slice(0, 10);
      body = `<h3>Start date</h3><div class="form"><input type="date" id="start" min="${today}" value="${s.start}"></div>`;
    } else if (s.step === 3) {
      body = `<h3>Duration (days)</h3><div class="form"><input type="number" id="days" min="1" max="30" value="${s.days}"><div id="avail" class="mut"></div></div>`;
    } else if (s.step === 4) {
      body = `<h3>Your details</h3><div class="form"><input id="name" placeholder="Full name" value="${esc(s.cust.name)}"><input id="phone" placeholder="10-digit mobile" value="${esc(s.cust.phone)}"><input id="email" placeholder="Email" value="${esc(s.cust.email)}"></div>`;
    } else {
      body = `<h3>Confirm & book</h3><p><b>${esc(s.item.name)}</b><br>${s.start} · ${s.days} day(s) · <b>${inr(s.item.price_per_day * s.days)}</b><br>${esc(s.cust.name)} · ${esc(s.cust.phone)} · ${esc(s.cust.email)}</p>`;
    }
    const nav = s.done ? "" : `<div class="bar">${s.step ? `<button id="back">← Back</button>` : "<span></span>"}${s.step >= 2 ? `<button class="pri" id="next">${s.step === 5 ? "Book now" : "Next →"}</button>` : ""}</div><p class="err" id="err">${esc(s.msg)}</p>`;
    el.innerHTML = head + body + nav; s.msg = "";
    el.querySelectorAll("[data-c]").forEach(c => c.onclick = () => { s.cat = c.dataset.c; s.step = 1; this.render(); });
    el.querySelectorAll("[data-i]").forEach(c => c.onclick = async () => { s.item = (await api("/api/equipment?category=" + s.cat)).find(i => i.id === c.dataset.i); s.step = 2; this.render(); });
    if ($("#again")) $("#again").onclick = () => { s.step = 0; s.done = null; s.start = ""; s.days = 1; this.render(); };
    if ($("#back")) $("#back").onclick = () => { s.step--; this.render(); };
    if ($("#next")) $("#next").onclick = () => this.next();
    if (s.step === 3) { const chk = () => this.check(); $("#days").oninput = chk; chk(); }
  },
  async check() {
    const s = this.st; s.days = parseInt($("#days").value) || 1;
    try {
      const a = await api(`/api/availability?item_id=${s.item.id}&start=${s.start}&days=${s.days}`);
      $("#avail").innerHTML = a.problem ? `<span class="err">${esc(a.problem)}</span>` : a.available > 0 ? `<span class="ok">✔ ${a.available} unit(s) available · total ${inr(a.total)}</span>` : `<span class="err">✖ Not available for these dates</span>`;
      s.ok = !a.problem && a.available > 0; s.end = a.end;
    } catch (e) { $("#avail").textContent = e.message; s.ok = false; }
  },
  async next() {
    const s = this.st;
    if (s.step === 2) { s.start = $("#start").value; if (!s.start) return this.fail("Pick a start date."); }
    if (s.step === 3) { await this.check(); if (!s.ok) return this.fail("Choose dates where the item is available."); }
    if (s.step === 4) { s.cust = {name: $("#name").value.trim(), phone: $("#phone").value.trim(), email: $("#email").value.trim()}; }
    if (s.step === 5) {
      try { s.done = await api("/api/book", {item_id: s.item.id, start: s.start, end: s.end, customer: s.cust}); }
      catch (e) { return this.fail(e.message); }
      return this.render();
    }
    s.step++; this.render();
  },
  fail(m) { this.st.msg = m; $("#err").textContent = m; this.st.msg = ""; }
};
