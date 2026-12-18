// English Club front end: one page, views chosen by the URL hash.
import { toEnglish, isArabic } from "./translit.js";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const main = $("main");

// ---------- session ----------
let token = localStorage.getItem("ec.token") || "";
let user = null, data = null;
// A view that is still loading when the person moves to another one must not draw over it.
let seq = 0;
class Stale extends Error {}
async function api(path, method = "GET", body) {
  const n = seq;
  const r = await fetch("/api" + path, { method, headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && token && !path.startsWith("/login")) { signOut(); throw new Error(j.error || "Please sign in again."); }
  if (!r.ok) throw new Error(j.error || "Something went wrong.");
  if (method === "GET" && n !== seq) throw new Stale();
  return j;
}
function signIn(j) { token = j.token; user = j.user; localStorage.setItem("ec.token", token); data = null; location.hash = user.role === "teacher" ? "#dashboard" : "#home"; render(); }
function signOut() { token = ""; user = null; data = null; localStorage.removeItem("ec.token"); location.hash = "#welcome"; render(); }
function toast(msg) { if (!msg) return; const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); }
const fmtDate = s => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const ago = t => !t ? "Never" : new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" }) + ", " + new Date(t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const today = new Date(); const dayN = Math.floor(new Date(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5);
const words = s => (String(s).trim().match(/\S+/g) || []).length;

// ---------- static club content ----------
const TALK = ["What is a skill you would love to learn, and why?", "Describe your perfect weekend.", "If you could meet anyone in history, who would it be?", "What is the best film you have seen this year?", "Should students wear school uniforms? Why?", "Describe a place that makes you happy.", "What would you do with a free day and no phone?", "Tell us about a time you were really proud of yourself.", "Which is better: city life or village life?", "What job would you like in the future, and why?"];
const TWISTERS = ["She sells seashells by the seashore.", "Red lorry, yellow lorry.", "How can a clam cram in a clean cream can?", "Fred fed Ted bread, and Ted fed Fred bread.", "Six slippery snails slid slowly seaward.", "I scream, you scream, we all scream for ice cream.", "Truly rural, truly rural, truly rural."];
const WORDS = [["serendipity", "noun", "finding something good by chance", "Meeting my best friend in the library was pure serendipity."], ["resilient", "adjective", "able to recover quickly from difficulty", "She was resilient and tried again after losing."], ["eloquent", "adjective", "speaking clearly and beautifully", "His eloquent speech won the debate."], ["curiosity", "noun", "a strong wish to know or learn", "Curiosity is the start of every good question."], ["persevere", "verb", "to keep trying even when it is hard", "If you persevere, your English will improve."], ["vibrant", "adjective", "full of life and energy", "The market was vibrant and noisy."], ["ponder", "verb", "to think carefully about something", "I pondered the question before I answered."], ["brilliant", "adjective", "very clever or very good", "That was a brilliant idea!"]];
const STARTS = ["Yesterday", "Suddenly", "Unfortunately", "Meanwhile", "Luckily", "Finally", "Nobody", "Because"];
const LEVELS = [["Beginner", 0], ["Speaker", 50], ["Storyteller", 150], ["Wordsmith", 300], ["Champion", 600]];
const level = p => LEVELS.reduce((l, x) => p >= x[1] ? x : l, LEVELS[0]);
const BADGES = [
  ["First steps", "Answer your first question right", d => d.me.points >= 10],
  ["Perfect round", "Get every question right in a challenge", d => d.challenges.some(c => c.best != null && c.best >= c.count)],
  ["All-rounder", "Play every challenge at least once", d => d.challenges.length > 0 && d.challenges.every(c => c.best != null)],
  ["Competitor", "Win points in a club competition", d => Object.keys(d.me.bonus).length > 0],
  ["Word collector", "Reach 150 points", d => d.me.points >= 150],
  ["Club champion", "Reach 600 points", d => d.me.points >= 600]
];

const HERO_ART = `<svg viewBox="0 0 560 400" role="img" aria-label="Speech bubbles, a stack of books, a trophy and a pencil">
<defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ffb21f"/></linearGradient><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3554f0"/><stop offset="1" stop-color="#1c33b8"/></linearGradient></defs>
<rect width="560" height="400" rx="28" fill="url(#bg1)"/><circle cx="470" cy="70" r="120" fill="#2f4be6"/><circle cx="90" cy="360" r="110" fill="#1a2fa8"/><ellipse cx="290" cy="352" rx="230" ry="20" fill="#14258a"/>
<rect x="120" y="290" width="210" height="44" rx="6" fill="#ff5c8a"/><rect x="120" y="322" width="210" height="12" fill="#d63f6c"/><rect x="132" y="296" width="190" height="6" rx="3" fill="#fff" opacity=".85"/>
<rect x="138" y="246" width="180" height="44" rx="6" fill="#fff"/><rect x="138" y="278" width="180" height="12" fill="#dfe3f5"/><rect x="150" y="256" width="70" height="8" rx="4" fill="#2340d8"/>
<rect x="128" y="204" width="196" height="42" rx="6" fill="#ffd23f"/><rect x="128" y="234" width="196" height="12" fill="#e6b520"/><text x="226" y="230" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="18" fill="#151a33">ABC</text>
<rect x="392" y="318" width="96" height="18" rx="4" fill="#151a33"/><rect x="408" y="296" width="64" height="24" rx="4" fill="#e6b520"/><rect x="432" y="262" width="16" height="36" fill="#e6b520"/>
<path d="M392 170h96v40a48 48 0 0 1-96 0z" fill="url(#tg)"/><path d="M448 170h40v40a48 48 0 0 1-40 47z" fill="#e6a51a"/><path d="M392 184h-22a22 22 0 0 0 22 40" fill="none" stroke="#ffd23f" stroke-width="9"/><path d="M488 184h22a22 22 0 0 1-22 40" fill="none" stroke="#e6a51a" stroke-width="9"/>
<path d="M440 188l7 14 15 2-11 10 3 15-14-7-14 7 3-15-11-10 15-2z" fill="#fff"/>
<g transform="rotate(-28 90 220)"><rect x="40" y="208" width="130" height="24" fill="#ffd23f"/><rect x="40" y="220" width="130" height="12" fill="#e6b520"/><rect x="20" y="208" width="22" height="24" fill="#ff5c8a"/><path d="M170 208l30 12-30 12z" fill="#f5d9b0"/><path d="M192 217l8 3-8 3z" fill="#151a33"/></g>
<path d="M60 40h170a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18H120l-26 24v-24H60a18 18 0 0 1-18-18V58a18 18 0 0 1 18-18z" fill="#fff"/><text x="145" y="96" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="34" fill="#2340d8">Hello!</text>
<path d="M290 60h150a18 18 0 0 1 18 18v40a18 18 0 0 1-18 18h-30v22l-24-22h-96a18 18 0 0 1-18-18V78a18 18 0 0 1 18-18z" fill="#ff5c8a"/><text x="365" y="107" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="22" fill="#fff">Let's talk!</text>
<circle cx="270" cy="170" r="22" fill="#ffd23f"/><text x="270" y="179" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="24" fill="#151a33">?</text></svg>`;

// ---------- navigation ----------
const NAV = {
  out: [["welcome", "Welcome"], ["teacher", "Teacher sign-in"]],
  student: [["home", "Home"], ["challenges", "Challenges"], ["competitions", "Competitions"], ["activities", "Activities"], ["leaderboard", "Leaderboard"], ["me", "My progress"]],
  teacher: [["dashboard", "Results"], ["roster", "Student list"], ["manage-challenges", "Challenges"], ["manage-competitions", "Competitions"], ["posts", "Posts"], ["teachers", "Teachers"], ["account", "My account"]]
};
const band = (inner, cls = "") => `<div class="band ${cls}"><div class="wrap">${inner}</div></div>`;

async function render() {
  seq++;
  const set = user ? NAV[user.role] : NAV.out;
  let v = location.hash.slice(1);
  if (!set.some(x => x[0] === v) && !(v === "setup" && !user)) v = set[0][0];
  $("tabs").innerHTML = set.map(([k, l]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ""}>${l}</a>`).join("");
  $("flinks").innerHTML = set.map(([k, l]) => `<a href="#${k}">${l}</a>`).join("") + (user ? `<a href="#" id="signout">Sign out</a>` : "");
  $("who").textContent = user && user.role === "student" ? `${data?.me?.points ?? 0} points` : "";
  try { await (VIEWS[v] || VIEWS.welcome)(); }
  catch (e) { if (e instanceof Stale) return; main.innerHTML = band(`<h2>Something went wrong</h2><p>${esc(e.message)}</p><button onclick="location.reload()">Try again</button>`); }
}
addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });
document.addEventListener("click", e => { if (e.target.id === "signout") { e.preventDefault(); signOut(); } });

async function loadHome(force) { if (!data || force) { data = await api("/home"); user = data.user; } $("who").textContent = user.role === "student" ? `${data.me.points} points` : ""; return data; }

// ---------- views ----------
const VIEWS = {};

VIEWS.welcome = async () => {
  const st = await api("/status").catch(() => ({}));
  if (st.needsSetup) { location.hash = "#setup"; return; }
  main.innerHTML = band(`<div><h1>Play with English. Win with English.</h1><p>Challenges, competitions and activities for members of the English Club. Sign in with your school ID number.</p>${HERO_ART}</div>
    <div class="card">
      <form id="f-in"><h3>Student sign-in</h3><p class="soft" style="font-size:15px">Type your school ID number.</p>
        <label for="in-id">ID number</label><input id="in-id" autocomplete="username" inputmode="text" required>
        <p class="err" id="in-err"></p><button>Continue</button></form>
      <div id="in-ok" hidden><h3>Is this you?</h3><p class="big" style="font-size:clamp(28px,4vw,40px);letter-spacing:0;margin:10px 0;color:var(--ink)" id="in-name"></p><p class="soft" id="in-cls"></p><div class="row"><button id="in-yes">Yes, that's me</button><button class="ghost" id="in-no">No</button></div></div>
    </div>`, "hero");
  let pending = null;
  $("f-in").onsubmit = async e => { e.preventDefault(); $("in-err").textContent = ""; try { pending = await api("/login", "POST", { kind: "student", id: $("in-id").value }); $("in-name").textContent = pending.user.name; $("in-cls").textContent = (pending.user.nameAr && pending.user.nameAr !== pending.user.name ? pending.user.nameAr + " · " : "") + "Class " + pending.user.cls; $("f-in").hidden = true; $("in-ok").hidden = false; $("in-yes").focus(); } catch (x) { $("in-err").textContent = x.message; } };
  $("in-yes").onclick = () => signIn(pending);
  $("in-no").onclick = () => { pending = null; $("in-ok").hidden = true; $("f-in").hidden = false; $("in-id").select(); $("in-err").textContent = "Check your ID number, or ask your teacher."; };
};

VIEWS.teacher = async () => {
  main.innerHTML = band(`<div style="max-width:460px"><h2>Teacher sign-in</h2><form id="f-t" class="card">
    <label for="t-email">Email</label><input id="t-email" type="email" autocomplete="username" required>
    <label for="t-pw">Password</label><input id="t-pw" type="password" autocomplete="current-password" required>
    <p class="err" id="t-err"></p><div class="row between"><button>Sign in</button><button type="button" class="ghost" id="t-forgot">Forgot password?</button></div></form>
    <form id="f-rec" class="card" hidden><h3>Reset your password</h3><p class="soft">Any other teacher can reset it for you from their Teachers page. Or reset it yourself with the club's setup code.</p>
    <label for="rc-email">Your email</label><input id="rc-email" type="email" autocomplete="username" required>
    <label for="rc-code">Setup code</label><input id="rc-code" autocomplete="off" required>
    <label for="rc-pw">New password (8+ characters)</label><input id="rc-pw" type="password" minlength="8" autocomplete="new-password" required>
    <p class="err" id="rc-err"></p><div class="row between"><button>Reset and sign in</button><button type="button" class="ghost" id="rc-back">Back</button></div></form></div>`);
  $("f-t").onsubmit = async e => { e.preventDefault(); try { signIn(await api("/login", "POST", { kind: "teacher", email: $("t-email").value, password: $("t-pw").value })); } catch (x) { $("t-err").textContent = x.message; } };
  const sw = rec => { $("f-t").hidden = rec; $("f-rec").hidden = !rec; if (rec) { $("rc-email").value = $("t-email").value; $("rc-email").focus(); } };
  $("t-forgot").onclick = () => sw(true); $("rc-back").onclick = () => sw(false);
  $("f-rec").onsubmit = async e => { e.preventDefault(); try { signIn(await api("/recover", "POST", { email: $("rc-email").value, code: $("rc-code").value, password: $("rc-pw").value })); toast("Password changed. You're signed in."); } catch (x) { $("rc-err").textContent = x.message; } };
};

VIEWS.setup = async () => {
  main.innerHTML = band(`<div style="max-width:520px"><h2>Set up the club website</h2><p class="soft">Create the first teacher account. You need the setup code you were given.</p><form id="f-s" class="card">
    <label for="s-code">Setup code</label><input id="s-code" required autocomplete="off">
    <label for="s-name">Your name</label><input id="s-name" required>
    <label for="s-email">Email</label><input id="s-email" type="email" required>
    <label for="s-pw">Password (8+ characters)</label><input id="s-pw" type="password" minlength="8" required autocomplete="new-password">
    <p class="err" id="s-err"></p><button>Create teacher account</button></form></div>`);
  $("f-s").onsubmit = async e => { e.preventDefault(); try { signIn(await api("/setup", "POST", { code: $("s-code").value, name: $("s-name").value, email: $("s-email").value, password: $("s-pw").value })); toast("You're set up. Next, upload your student list."); location.hash = "#roster"; } catch (x) { $("s-err").textContent = x.message; } };
};

// ----- student -----
VIEWS.home = async () => {
  const d = await loadHome(true);
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const next = d.competitions.find(c => c.date && fmtDate(c.date) >= now);
  const w = WORDS[dayN % WORDS.length];
  const wk = d.challenges.length ? d.challenges[Math.floor(dayN / 7) % d.challenges.length] : null;
  main.innerHTML = band(`<div><h1>Hi ${esc(user.name.split(" ")[0])}!</h1><p>You have <b>${d.me.points} points</b> and you're a <b>${level(d.me.points)[0]}</b>. Keep going!</p><div class="row"><a class="btn sun" href="#challenges">Start a challenge</a><a class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.5)" href="#leaderboard">Leaderboard</a></div></div>${HERO_ART}`, "hero")
    + band(`<div class="grid">
      <div class="card yellow"><span class="tag">This week's challenge</span><h3>${wk ? esc(wk.title) : "Coming soon"}</h3><p>${wk ? esc(wk.desc) : "Your teachers are preparing challenges."}</p>${wk ? `<a class="btn" href="#challenges" data-start="${esc(wk.id)}">Play now</a>` : ""}</div>
      <div class="card"><span class="tag">Next competition</span><h3>${next ? esc(next.title) : "None scheduled yet"}</h3><p class="soft">${next ? fmtDate(next.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) : "Check back soon."}</p><a class="btn ghost" href="#competitions">All competitions</a></div>
      <div class="card"><span class="tag">Word of the day</span><h3>${w[0]}</h3><p class="soft">${w[2]}</p><a class="btn ghost" href="#activities">More activities</a></div></div>`)
    + band(`<h2>This week</h2><div class="grid">
      <div class="card"><span class="tag">Your streak</span><div class="big">${d.me.streak}<span style="font-size:22px;letter-spacing:0"> ${d.me.streak === 1 ? "week" : "weeks"}</span></div><p class="soft" style="margin-top:8px">${d.me.week ? `+${d.me.week} points this week. Keep it going!` : d.me.streak ? "Earn points this week to keep your streak alive." : "Earn points this week to start a streak."}</p></div>
      <div class="card yellow"><span class="tag">Student of the week</span>${d.studentOfWeek ? `<h3 style="font-size:26px;margin-top:4px">${esc(d.studentOfWeek.name)}</h3><p>Class ${esc(d.studentOfWeek.cls)} · +${d.studentOfWeek.points} points ${d.studentOfWeek.which === "last" ? "last week" : "so far this week"}</p>` : `<h3>Could be you!</h3><p>The student who earns the most points in a week gets the title.</p>`}</div>
      ${(() => { const mc = d.classes.find(c => c.mine); return `<div class="card"><span class="tag">Class vs class</span>${mc ? `<div class="big">#${mc.rank}<span style="font-size:22px;letter-spacing:0"> of ${d.classes.length}</span></div><p class="soft" style="margin-top:8px">Class ${esc(mc.cls)} averages ${mc.avg} points per student.</p>` : `<p class="soft">No class results yet.</p>`}<a class="btn ghost" href="#leaderboard">Class leaderboard</a></div>`; })()}
    </div>`)
    + band(`<h2>Club news</h2>${d.posts.length ? d.posts.map(p => `<article class="post"><h3>${p.pinned ? "Pinned: " : ""}${esc(p.title)}</h3><p class="note">${esc(p.author)} · ${new Date(p.at).toLocaleDateString(undefined, { day: "numeric", month: "long" })}</p><p>${esc(p.body)}</p></article>`).join("") : `<p class="soft">No news yet.</p>`}`, "tint");
  main.querySelectorAll("[data-start]").forEach(a => a.onclick = () => sessionStorage.setItem("ec.start", a.dataset.start));
};

let G = null;
VIEWS.challenges = async () => {
  const d = await loadHome(!G);
  main.innerHTML = band(`<h2>Challenges</h2><p class="soft">Pick a challenge. Each right answer is worth 10 points. Only your best score in each challenge counts, so you can play again to improve.</p>
    <div class="grid">${d.challenges.map(c => `<div class="card"><span class="tag">${esc(c.tag || "Challenge")}</span><h3>${esc(c.title)}</h3><p class="soft">${esc(c.desc)}</p><div class="row between"><button data-play="${esc(c.id)}">Play</button><span class="soft">${c.best != null ? `Best: ${c.best}/${c.count}` : `${c.count} questions`}</span></div></div>`).join("") || `<p class="soft">No challenges yet.</p>`}</div>
    <div class="game" id="game" hidden></div>`);
  main.querySelectorAll("[data-play]").forEach(b => b.onclick = () => startGame(b.dataset.play));
  const s = sessionStorage.getItem("ec.start"); if (s) { sessionStorage.removeItem("ec.start"); startGame(s); } else if (G) drawGame();
};
async function startGame(id) {
  try { const ch = await api("/challenge/" + encodeURIComponent(id)); G = { ch, i: 0, answers: {}, result: null }; drawGame(); $("game").scrollIntoView({ behavior: "smooth", block: "start" }); }
  catch (e) { toast(e.message); }
}
function drawGame() {
  const el = $("game"); if (!el || !G) return; el.hidden = false;
  const { ch, i } = G, n = ch.questions.length;
  const head = `<div class="row between"><h3 style="margin:0">${esc(ch.title)}</h3><span class="soft">${G.result ? "Finished" : `Question ${i + 1} of ${n}`}</span></div><div class="bar" style="margin-top:12px"><i style="width:${(G.result ? 1 : i / n) * 100}%"></i></div>`;
  if (G.result) {
    const r = G.result, msg = r.score === r.total ? "Perfect round!" : r.score >= r.total / 2 ? "Great work!" : "Good try. Play again to improve.";
    const byQ = Object.fromEntries(r.detail.map(x => [x.qid, x]));
    el.innerHTML = head + `<p class="q">${msg}</p><p class="big">${r.score}/${r.total}</p><p class="soft">Your best: ${r.best ?? r.score}/${r.total}${r.points != null ? ` · Total points: ${r.points}` : ""}</p>
      <h3 style="margin-top:20px">Review</h3><div class="scroll"><table class="stack"><thead><tr><th>Question</th><th>Your answer</th><th>Correct answer</th></tr></thead><tbody>${ch.questions.map(q => { const x = byQ[q.qid]; return `<tr><td>${esc(q.q)}${q.hint ? ` <span class="soft">(${esc(q.hint)})</span>` : ""}</td><td style="color:${x?.right ? "var(--ok)" : "var(--bad)"};font-weight:700">${esc(G.answers[q.qid] || "—")}</td><td>${esc(x?.answer)}</td></tr>`; }).join("")}</tbody></table></div>
      <div class="row" style="margin-top:16px"><button id="g-again">Play again</button><button class="ghost" id="g-close">Choose another</button></div>`;
    $("g-again").onclick = () => startGame(ch.id); $("g-close").onclick = () => { G = null; render(); };
    return;
  }
  const q = ch.questions[i], cur = G.answers[q.qid];
  const last = i === n - 1;
  if (q.kind === "mc") {
    el.innerHTML = head + `<p class="q">${esc(q.q)}</p>${q.hint ? `<p class="soft">${esc(q.hint)}</p>` : ""}<div class="opts">${q.opts.map((o, k) => `<button data-o="${k}" class="${cur === o ? "chosen" : ""}">${esc(o)}</button>`).join("")}</div>`;
    el.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { G.answers[q.qid] = q.opts[+b.dataset.o]; next(); });
  } else {
    el.innerHTML = head + (q.kind === "scramble" ? `<p class="soft" style="margin-top:14px">Hint: ${esc(q.hint)}</p><p class="big">${esc(q.q)}</p>` : `<p class="q">${esc(q.q)}</p>${q.hint ? `<p class="soft">${esc(q.hint)}</p>` : ""}`)
      + `<form id="g-f" class="row" style="margin:14px 0"><input id="g-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" style="flex:1;min-width:180px" value="${esc(cur || "")}" aria-label="Your answer"><button>${last ? "Finish" : "Next"}</button></form>`;
    $("g-f").onsubmit = e => { e.preventDefault(); const v = $("g-in").value.trim(); if (!v) return; G.answers[q.qid] = v; next(); };
    setTimeout(() => $("g-in")?.focus(), 30);
  }
  if (i > 0) el.insertAdjacentHTML("beforeend", `<button class="ghost small" id="g-back">Back</button>`), $("g-back").onclick = () => { G.i--; drawGame(); };
  async function next() {
    if (!last) { G.i++; drawGame(); return; }
    el.querySelectorAll("button,input").forEach(b => b.disabled = true);
    try { G.result = await api(`/challenge/${encodeURIComponent(ch.id)}/submit`, "POST", { answers: G.answers }); data = null; await loadHome(true); drawGame(); main.querySelectorAll("[data-play]").forEach(b => { const c = data.challenges.find(x => x.id === b.dataset.play); if (c?.best != null) b.nextElementSibling.textContent = `Best: ${c.best}/${c.count}`; }); }
    catch (e) { toast(e.message); el.querySelectorAll("button,input").forEach(b => b.disabled = false); }
  }
}

VIEWS.competitions = async () => {
  const d = await loadHome(true);
  main.innerHTML = band(`<h2>Competitions</h2><p class="soft">Club competitions this term. Some take entries right here on the website.</p>
    <div class="grid wide">${d.competitions.map(c => { const dt = fmtDate(c.date); return `<div class="card comp"><div class="date">${dt ? dt.toLocaleDateString(undefined, { month: "short" }) + `<b>${dt.getDate()}</b>` : "TBC"}</div><div>
      ${c.who ? `<span class="tag">${esc(c.who)}</span>` : ""}<h3>${esc(c.title)}</h3><p style="white-space:pre-wrap">${esc(c.desc)}</p>${c.how ? `<p class="soft"><b>How to prepare:</b> ${esc(c.how)}</p>` : ""}
      ${c.myEntry?.points || c.myEntry?.place || c.myEntry?.feedback ? `<div class="card yellow" style="padding:14px;margin-bottom:12px"><b>Your result:</b> ${esc(c.myEntry.place || "")} ${c.myEntry.points ? `· +${c.myEntry.points} points` : ""}${c.myEntry.feedback ? `<p style="margin:6px 0 0">${esc(c.myEntry.feedback)}</p>` : ""}</div>` : ""}
      ${c.entries ? (c.closed ? `<p class="note">Entries are closed.${c.myEntry ? " Your entry was received." : ""}</p>` : `<button data-enter="${esc(c.id)}">${c.myEntry ? "Edit my entry" : "Write my entry"}</button>${c.myEntry ? ` <span class="note">Sent ${ago(c.myEntry.at)}</span>` : ""}`) : ""}
    </div></div>`; }).join("") || `<p class="soft">No competitions yet. Check back soon.</p>`}</div>
    <div id="entry"></div>`);
  main.querySelectorAll("[data-enter]").forEach(b => b.onclick = () => openEntry(d.competitions.find(c => c.id === b.dataset.enter)));
};
function openEntry(c) {
  const key = "ec.draft." + c.id, start = c.myEntry?.text || localStorage.getItem(key) || "";
  $("entry").innerHTML = `<div class="card yellow" style="margin-top:24px"><h3>${esc(c.title)}: your entry</h3>${c.wordLimit ? `<p>Up to ${c.wordLimit} words.</p>` : ""}
    <label for="e-text" class="note">Your writing</label><textarea id="e-text" rows="12" style="background:#fff;color:#151a33;border-color:#e6b520"></textarea>
    <p class="err" id="e-err"></p><div class="row between"><span id="e-wc" style="font-weight:700"></span><button id="e-send">${c.myEntry ? "Update my entry" : "Send my entry"}</button></div></div>`;
  const t = $("e-text"); t.value = start;
  const wc = () => { const n = words(t.value); $("e-wc").textContent = `${n} ${n === 1 ? "word" : "words"}${c.wordLimit && n > c.wordLimit ? ` · ${n - c.wordLimit} over the limit` : ""}`; };
  t.oninput = () => { wc(); try { localStorage.setItem(key, t.value); } catch {} }; wc();
  $("e-send").onclick = async () => { try { await api(`/competition/${encodeURIComponent(c.id)}/entry`, "POST", { text: t.value }); localStorage.removeItem(key); toast("Your entry was sent!"); render(); } catch (e) { $("e-err").textContent = e.message; } };
  $("entry").scrollIntoView({ behavior: "smooth" }); t.focus();
}

VIEWS.activities = async () => {
  const w = WORDS[dayN % WORDS.length];
  main.innerHTML = band(`<h2>Activities</h2><div class="grid">
    <div class="card tint" style="grid-column:1/-1"><span class="tag" style="background:var(--sun);color:#151a33">Word of the day</span><div class="big" style="letter-spacing:0">${w[0]}</div><p style="margin-top:10px;font-size:19px"><i>${w[1]}</i> · ${w[2]}</p><p class="soft">“${w[3]}”</p></div>
    <div class="card"><h3>Speaking cards</h3><p class="soft">Pair up. One person asks, the other answers for one minute without stopping.</p><p class="q" id="a-talk" style="font-size:22px"></p><button data-r="a-talk">Next question</button></div>
    <div class="card"><h3>Tongue twisters</h3><p class="soft">Say it three times, fast.</p><p class="q" id="a-tw" style="font-size:22px"></p><button data-r="a-tw">Another one</button></div>
    <div class="card"><h3>Story chain</h3><p class="soft">Sit in a circle. Each person adds one sentence. Start with:</p><p class="q" id="a-chain" style="font-size:22px"></p><button data-r="a-chain">New chain</button></div></div>`);
  const src = { "a-talk": () => pick(TALK), "a-tw": () => pick(TWISTERS), "a-chain": () => pick(STARTS) + "…" };
  for (const k in src) $(k).textContent = src[k]();
  main.querySelectorAll("[data-r]").forEach(b => b.onclick = () => $(b.dataset.r).textContent = src[b.dataset.r]());
};

VIEWS.leaderboard = async () => {
  const d = await loadHome(true);
  const classes = [...new Set(d.leaderboard.map(r => r.cls))].sort();
  const max = Math.max(1, ...d.classes.map(c => c.avg));
  main.innerHTML = band(`<div class="tabsub"><button id="lb-t1" class="small">Students</button><button id="lb-t2" class="small ghost">Class vs class</button></div>
    <div id="lb-s"><div class="row between"><h2>Top students</h2><div style="width:200px"><label for="lb-cls" class="note" style="margin:0">Class</label><select id="lb-cls"><option value="">Whole club</option>${classes.map(c => `<option>${esc(c)}</option>`).join("")}</select></div></div><div class="scroll"><table><thead><tr><th>#</th><th>Name</th><th>Class</th><th class="num">Points</th></tr></thead><tbody id="lb"></tbody></table></div></div>
    <div id="lb-c" hidden><h2>Class vs class</h2><p class="soft">Classes are ranked by average points per student, so small and big classes compete fairly. Every point you earn helps your class.</p>
      <div class="hbars">${d.classes.map(c => `<div class="hb ${c.mine ? "mine" : ""}" title="Class ${esc(c.cls)}: ${c.avg} points per student, ${c.points} in total, ${c.active} of ${c.members} students taking part"><span class="hb-l"><b class="rank">${c.rank}</b> ${esc(c.cls)}${c.mine ? " (you)" : ""}</span><span class="hb-t"><i style="width:${c.avg / max * 100}%"></i></span><span class="hb-v">${c.avg}</span></div>`).join("") || `<p class="soft">No classes yet.</p>`}</div>
      <div class="scroll" style="margin-top:22px"><table class="stack"><thead><tr><th>#</th><th>Class</th><th class="num">Points per student</th><th class="num">Total points</th><th class="num">Taking part</th><th class="num">This week</th></tr></thead><tbody>${d.classes.map(c => `<tr class="${c.mine ? "me" : ""}"><td class="rank">${c.rank}</td><td><b>${esc(c.cls)}</b></td><td class="num"><b>${c.avg}</b></td><td class="num">${c.points}</td><td class="num">${c.active} of ${c.members}</td><td class="num">+${c.week}</td></tr>`).join("")}</tbody></table></div></div>`);
  const draw = () => { const f = $("lb-cls").value; const rows = d.leaderboard.filter(r => !f || r.cls === f); $("lb").innerHTML = rows.map((r, i) => `<tr class="${r.me ? "me" : ""}"><td class="rank">${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td class="num"><b>${r.points}</b></td></tr>`).join("") || `<tr><td colspan="4" class="soft">No points yet. Be the first!</td></tr>`; };
  $("lb-cls").onchange = draw; draw();
  const tab = c => { $("lb-s").hidden = c; $("lb-c").hidden = !c; $("lb-t1").classList.toggle("ghost", c); $("lb-t2").classList.toggle("ghost", !c); };
  $("lb-t1").onclick = () => tab(false); $("lb-t2").onclick = () => tab(true);
};

VIEWS.me = async () => {
  const d = await loadHome(true), p = d.me.points, l = level(p), nx = LEVELS.find(x => x[1] > p);
  main.innerHTML = band(`<h2>My progress</h2><p class="soft">${esc(user.name)} · Class ${esc(user.cls)} · ID ${esc(user.id)}</p>
    <div class="grid wide"><div class="card yellow"><div class="soft">Total points</div><div class="big">${p}</div><p style="margin-top:10px">Level: <b>${l[0]}</b></p>${nx ? `<div class="bar" style="background:rgba(0,0,0,.12)"><i style="width:${Math.round((p - l[1]) / (nx[1] - l[1]) * 100)}%;background:#2340d8"></i></div><p style="margin-top:8px">${nx[1] - p} points to ${nx[0]}</p>` : "<p>You reached the top level!</p>"}</div>
    <div class="card"><h3>Best scores</h3>${d.challenges.map(c => `<div style="margin-bottom:10px"><div class="row between"><b>${esc(c.title)}</b><span class="soft">${c.best == null ? "Not played" : c.best + "/" + c.count}</span></div><div class="bar"><i style="width:${(c.best || 0) / c.count * 100}%"></i></div></div>`).join("")}
    ${Object.values(d.me.bonus).map(b => `<p><b>${esc(b.title)}</b>: ${esc(b.place || "")} +${b.points} points</p>`).join("")}</div></div>
    <h3 style="margin-top:28px">Badges</h3><div class="grid">${BADGES.map(b => { const on = b[2](d); return `<div class="badge ${on ? "on" : ""}"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${on ? "#ffd23f" : "none"}" stroke="${on ? "#e6b520" : "currentColor"}" stroke-width="3" opacity="${on ? 1 : .35}"/><path d="M20 9l3.4 7 7.6 1-5.5 5.3 1.3 7.6L20 26.3l-6.8 3.6 1.3-7.6L9 17l7.6-1z" fill="${on ? "#151a33" : "currentColor"}" opacity="${on ? 1 : .3}"/></svg><div><b>${b[0]}</b><div class="soft" style="font-size:15px">${on ? "Unlocked" : b[1]}</div></div></div>`; }).join("")}</div>`)
    + band(`<button class="ghost" id="signout2">Sign out</button>`, "tint");
  $("signout2").onclick = signOut;
};
const passwordForm = min => `<h3>Change my password</h3><form id="pw-f" style="max-width:420px"><label for="pw-old">Current password</label><input id="pw-old" type="password" autocomplete="current-password" required><label for="pw-new">New password (${min}+ characters)</label><input id="pw-new" type="password" minlength="${min}" autocomplete="new-password" required><p class="err" id="pw-err"></p><div class="row"><button>Change password</button><button type="button" class="ghost" id="signout2">Sign out</button></div></form>`;
function bindPassword() {
  $("pw-f").onsubmit = async e => { e.preventDefault(); try { await api("/password", "POST", { old: $("pw-old").value, password: $("pw-new").value }); e.target.reset(); $("pw-err").textContent = ""; toast("Password changed."); } catch (x) { $("pw-err").textContent = x.message; } };
  $("signout2").onclick = signOut;
}

// ----- teacher -----
let R = null;
VIEWS.dashboard = async () => {
  R = await api("/admin/results");
  const classes = [...new Set(R.students.map(s => s.cls))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const reg = R.students.filter(s => s.registered).length, active = R.students.filter(s => s.points > 0).length;
  main.innerHTML = band(`<h2>Student results</h2>
    <div class="grid" style="margin-bottom:22px"><div class="card yellow"><div class="soft">On the club list</div><div class="big">${R.students.length}</div></div><div class="card"><div class="soft">Have signed in</div><div class="big">${reg}</div></div><div class="card"><div class="soft">Have earned points</div><div class="big">${active}</div></div></div>
    ${dashCharts(R)}
    <h3 style="margin-top:30px">All students</h3>
    <div class="row" style="margin-bottom:14px"><div style="flex:1;min-width:180px"><label for="d-q" class="note" style="margin:0">Search</label><input id="d-q" placeholder="Name or ID"></div><div style="width:180px"><label for="d-cls" class="note" style="margin:0">Class</label><select id="d-cls"><option value="">All classes</option>${classes.map(c => `<option>${esc(c)}</option>`).join("")}</select></div><div style="align-self:flex-end"><button class="ghost" id="d-csv">Download CSV</button></div></div>
    ${R.students.length ? "" : `<p class="card tint">Your student list is empty. <a href="#roster">Upload it</a> so students can sign in.</p>`}
    <div class="scroll"><table class="stack"><thead><tr><th>Name</th><th>Class</th><th>ID</th><th class="num">Points</th><th class="num">Streak</th>${R.challenges.map(c => `<th class="num">${esc(c.title)}</th>`).join("")}<th>Last active</th></tr></thead><tbody id="d-rows"></tbody></table></div>`);
  const filt = () => { const q = $("d-q").value.trim().toLowerCase(), c = $("d-cls").value; return R.students.filter(s => (!c || s.cls === c) && (!q || (s.name + " " + s.nameEn).toLowerCase().includes(q) || String(s.id).toLowerCase().includes(q))).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name)); };
  const draw = () => { $("d-rows").innerHTML = filt().map(s => `<tr><td><b dir="auto">${esc(s.name)}</b>${s.nameEn && s.nameEn !== s.name ? `<div class="note">${esc(s.nameEn)}</div>` : ""}${s.registered ? "" : ` <span class="tag off" style="margin:0">Not signed in yet</span>`}</td><td>${esc(s.cls)}</td><td>${esc(s.id)}</td><td class="num"><b>${s.points}</b></td><td class="num">${s.streak ? s.streak + " wk" : "—"}</td>${R.challenges.map(c => { const b = s.byChallenge[c.id]; return `<td class="num">${b ? `${b.best}/${b.total} <span class="note">(${b.attempts}×)</span>` : "—"}</td>`; }).join("")}<td>${ago(s.lastActive)}</td></tr>`).join("") || `<tr><td colspan="9" class="soft">No students match.</td></tr>`; };
  $("d-q").oninput = draw; $("d-cls").onchange = draw; draw();
  $("d-csv").onclick = () => { const rows = [["Name", "English name", "Class", "ID", "Signed in", "Points", ...R.challenges.map(c => c.title + " (best)"), "Last active"], ...filt().map(s => [s.name, s.nameEn, s.cls, s.id, s.registered ? "yes" : "no", s.points, ...R.challenges.map(c => s.byChallenge[c.id]?.best ?? ""), s.lastActive ? new Date(s.lastActive).toLocaleString() : ""])]; download("english-club-results.csv", rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")); };
};
// Charts for teachers: one measure per chart, single hue, value labelled at the end of each bar.
function dashCharts(R) {
  if (!R.students.length) return "";
  const cls = R.classes, maxAvg = Math.max(1, ...cls.map(c => c.avg));
  const bar = (label, pct, value, tip, w = pct) => `<div class="hb" title="${esc(tip)}"><span class="hb-l">${label}</span><span class="hb-t"><i style="width:${w}%"></i></span><span class="hb-v">${value}</span></div>`;
  const byPart = [...cls].sort((a, b) => b.active / b.members - a.active / a.members);
  const wk = R.weeks.map(k => ({ k, n: R.students.filter(s => k in (s.weekly || {})).length, pts: R.students.reduce((a, s) => a + (s.weekly?.[k] || 0), 0) }));
  const maxN = Math.max(1, ...wk.map(w => w.n));
  const fmtW = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" }); };
  const sow = R.studentOfWeek;
  return `<div class="grid wide" style="margin-top:8px">
    <div class="card"><h3>Average points per student, by class</h3><p class="note">How the class competition stands. Hover a bar for details.</p><div class="hbars">${cls.map(c => bar(esc(c.cls), c.avg / maxAvg * 100, c.avg, `Class ${c.cls}: ${c.avg} points per student, ${c.points} in total`)).join("")}</div></div>
    <div class="card"><h3>Students taking part, by class</h3><p class="note">Share of each class that has earned points.</p><div class="hbars">${byPart.map(c => { const p = Math.round(c.active / c.members * 100); return bar(esc(c.cls), p, p + "%", `Class ${c.cls}: ${c.active} of ${c.members} students have earned points`); }).join("")}</div></div>
    <div class="card"><h3>Active students each week</h3><p class="note">Students who played a challenge or earned points, last 8 weeks (weeks start on Sunday).</p>
      <div class="cols">${wk.map(w => `<div class="col" title="Week of ${fmtW(w.k)}: ${w.n} active students, ${w.pts} points earned"><span class="col-v">${w.n}</span><span class="col-t"><i style="height:${w.n / maxN * 100}%"></i></span><span class="col-l">${fmtW(w.k)}</span></div>`).join("")}</div></div>
    <div class="card yellow"><h3>Student of the week</h3>${sow ? `<p class="big" style="font-size:clamp(26px,3vw,34px);letter-spacing:0;margin:8px 0">${esc(sow.name)}</p><p>Class ${esc(sow.cls)} · +${sow.points} points ${sow.which === "last" ? "last week" : "so far this week"}</p>` : `<p>No one has earned points recently.</p>`}<p class="note" style="color:#3d3a26">Shown on every student's home page. It's last week's top scorer, or this week's leader until a week has finished.</p></div>
  </div>`;
}
function download(name, text) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function dialog(html) { const d = document.createElement("dialog"); d.innerHTML = html; document.body.append(d); d.addEventListener("close", () => d.remove()); d.showModal(); return d; }
VIEWS.roster = async () => {
  let { rows, updatedAt } = await api("/admin/roster");
  rows = rows.map(r => ({ ...r }));
  main.innerHTML = band(`<h2>Student list</h2><p>Students sign in with the <b>ID number</b> on this list, and the website shows their name and class from here. Change the list any time: students you remove can no longer sign in, and their results come back if you add them again.</p>
    <div class="grid wide"><div class="card yellow"><h3>Upload a list</h3><p>An Excel (.xlsx) or CSV file with columns for name, class and ID number. The first row should be the headings.</p><input type="file" id="ro-file" accept=".csv,.xlsx,.xls,text/csv" style="background:#fff;color:#151a33"><div class="row" style="margin-top:12px"><label class="inline" style="margin:0"><input type="radio" name="ro-mode" id="ro-replace" checked> Replace the list</label><label class="inline" style="margin:0"><input type="radio" name="ro-mode" id="ro-add"> Add to the list</label></div><p class="err" id="ro-err"></p></div>
    <div class="card"><h3>Add one student</h3><form id="ro-one"><div class="row"><div style="flex:2"><label for="ro-name">Name</label><input id="ro-name" required></div><div style="flex:1"><label for="ro-cls">Class</label><input id="ro-cls" required></div><div style="flex:1"><label for="ro-id">ID</label><input id="ro-id" required></div></div><button style="margin-top:12px">Add</button></form></div></div>`)
    + band(`<div class="row between"><h3 style="margin:0"><span id="ro-n"></span> students</h3><div class="row"><span class="note" id="ro-dirty"></span><button id="ro-save" disabled>Save changes</button></div></div><p class="note">${updatedAt ? "Last saved " + ago(updatedAt) : "Not saved yet"} · You can edit any cell. </p><div class="row" style="margin-bottom:10px"><button class="ghost small" id="ro-fill">Fill in missing English names</button><span class="note">English names are written automatically from Arabic names. Names marked "Please check" were guessed, so correct them if needed. Students see the English name.</span></div><input id="ro-q" placeholder="Search the list" style="max-width:320px;margin-bottom:10px" aria-label="Search the list"><div class="scroll"><table class="stack"><thead><tr><th>Name</th><th>English name</th><th>Class</th><th>ID number</th><th>Signed in</th><th></th></tr></thead><tbody id="ro-rows"></tbody></table></div>`, "tint");
  const dirty = () => { $("ro-save").disabled = false; $("ro-dirty").textContent = "Unsaved changes"; };
  const draw = () => { const q = $("ro-q").value.trim().toLowerCase(); $("ro-n").textContent = rows.length; $("ro-rows").innerHTML = rows.map((r, i) => ({ r, i })).filter(({ r }) => !q || (r.name + " " + (r.nameEn || "") + " " + r.cls + " " + r.id).toLowerCase().includes(q)).slice(0, 500).map(({ r, i }) => `<tr><td><input data-i="${i}" data-k="name" value="${esc(r.name)}" aria-label="Name" dir="auto"></td><td><input data-i="${i}" data-k="nameEn" value="${esc(r.nameEn || "")}" aria-label="English name">${r.check ? `<span class="tag off" style="margin:4px 0 0">Please check</span>` : ""}</td><td><input data-i="${i}" data-k="cls" value="${esc(r.cls)}" aria-label="Class" style="max-width:110px"></td><td><input data-i="${i}" data-k="id" value="${esc(r.id)}" aria-label="ID number" style="max-width:150px"></td><td>${r.registered ? "Yes" : `<span class="soft">Not yet</span>`}</td><td><button class="small ghost" data-del="${i}">Remove</button></td></tr>`).join("") || `<tr><td colspan="6" class="soft">The list is empty.</td></tr>`;
    main.querySelectorAll("[data-k]").forEach(inp => inp.oninput = () => { const r = rows[+inp.dataset.i]; r[inp.dataset.k] = inp.value; if (inp.dataset.k === "nameEn") delete r.check; dirty(); });
    main.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); dirty(); draw(); }); };
  $("ro-q").oninput = draw; draw();
  $("ro-fill").onclick = () => { let n = 0; rows = rows.map(r => { if (r.nameEn?.trim()) return r; const x = withEnglish(r); if (x.nameEn) n++; return x; }); draw(); if (n) dirty(); toast(n ? `Added ${n} English names. Check them, then press Save changes.` : "Every Arabic name already has an English name."); };
  $("ro-one").onsubmit = e => { e.preventDefault(); rows.unshift(withEnglish({ name: $("ro-name").value.trim(), cls: $("ro-cls").value.trim(), id: $("ro-id").value.trim() })); e.target.reset(); dirty(); draw(); $("ro-name").focus(); };
  $("ro-save").onclick = async () => { try { const r = await api("/admin/roster", "PUT", { rows }); toast(`Saved ${r.saved} students${r.skipped ? `, skipped ${r.skipped} incomplete or repeated rows` : ""}.`); render(); } catch (x) { toast(x.message); } };
  $("ro-file").onchange = async e => {
    $("ro-err").textContent = ""; const f = e.target.files[0]; if (!f) return;
    try {
      let grid;
      if (/\.csv$/i.test(f.name)) grid = parseCSV(await f.text());
      else {
        if (!window.XLSX) throw new Error("The Excel reader didn't load. Save the file as CSV and upload that instead.");
        const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
        grid = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" });
      }
      const hdr = (grid[0] || []).map(h => String(h).toLowerCase());
      const find = res => hdr.findIndex(h => res.some(r => r.test(h)));
      const ei = find([/english/, /انجليزي|إنجليزي|بالانجليزي/]);
      if (ei >= 0) hdr[ei] = "";
      let ni = find([/name/, /student/, /اسم|الاسم/]), ci = find([/class/, /grade/, /form/, /section/, /group/, /الصف|الشعبة|الشعبه|صف/]), ii = find([/\bid\b/, /id ?n/, /cpr/, /number/, /no\.?$/, /code/, /student id/, /الرقم|رقم|الهوية|الهويه|السجل/]);
      if (ni < 0 || ci < 0 || ii < 0 || new Set([ni, ci, ii]).size < 3) throw new Error("Couldn't find columns called Name, Class and ID in the first row. Rename the headings and try again.");
      const fn = find([/first/]), ln = find([/last|surname|family/]);
      const got = grid.slice(1).map(r => ({ name: (fn >= 0 && ln >= 0 ? `${r[fn]} ${r[ln]}` : r[ni]).toString().trim(), cls: String(r[ci]).trim(), id: String(r[ii]).trim(), nameEn: ei >= 0 ? String(r[ei]).trim() : "" })).filter(r => r.name || r.id).map(withEnglish);
      if ($("ro-replace").checked) { const old = Object.fromEntries(rows.map(r => [r.id, r])); rows = got.map(r => ({ ...r, registered: old[r.id]?.registered, ...(old[r.id]?.nameEn && old[r.id].name === r.name && !r.nameEnFromFile ? { nameEn: old[r.id].nameEn, check: false } : {}) })); }
      else { const ids = new Set(rows.map(r => r.id)); rows.push(...got.filter(r => !ids.has(r.id))); }
      dirty(); draw(); toast(`Read ${got.length} students from the file. Check them, then press Save changes.`);
    } catch (x) { $("ro-err").textContent = x.message; }
    e.target.value = "";
  };
};

function parseCSV(t) {
  t = t.replace(/^\ufeff/, "");
  const first = t.split(/\r?\n/)[0], d = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : (first.includes("\t") && !first.includes(",") ? "\t" : ",");
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === d) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}

// Fill in the English spelling of an Arabic name, unless one is already there.
function withEnglish(r) {
  if (r.nameEn && r.nameEn.trim()) return { ...r, nameEnFromFile: true };
  if (!isArabic(r.name)) return { ...r, nameEn: "" };
  const t = toEnglish(r.name);
  return { ...r, nameEn: t.en, check: !t.sure };
}

// generic list manager for challenges, competitions and posts
async function manager(kind, title, intro, card, editor) {
  const { items } = await api("/admin/" + kind);
  main.innerHTML = band(`<div class="row between"><h2>${title}</h2><button id="m-new">New</button></div><p class="soft">${intro}</p><div id="m-ed"></div><div class="grid wide" id="m-list">${items.map(it => `<div class="card">${card(it)}<div class="row" style="margin-top:12px"><button class="small" data-ed="${esc(it.id)}">Edit</button><button class="small ghost" data-rm="${esc(it.id)}">Delete</button></div></div>`).join("") || `<p class="soft">Nothing here yet.</p>`}</div>`);
  const open = it => { editor($("m-ed"), it, async doc => { await api(`/admin/${kind}/${encodeURIComponent(it?.id || Math.random().toString(36).slice(2, 10))}`, "PUT", doc); toast("Saved."); data = null; render(); }); $("m-ed").scrollIntoView({ behavior: "smooth" }); };
  $("m-new").onclick = () => open(null);
  main.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => open(items.find(x => x.id === b.dataset.ed)));
  main.querySelectorAll("[data-rm]").forEach(b => b.onclick = async () => { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Click again to delete"; return; } await api(`/admin/${kind}/${encodeURIComponent(b.dataset.rm)}`, "DELETE"); toast("Deleted."); render(); });
  return items;
}
const pub = it => it.published ? `<span class="tag">Published</span>` : `<span class="tag off">Draft</span>`;
const edWrap = (inner) => `<form class="card yellow" id="ed-f" style="margin-bottom:24px">${inner}<p class="err" id="ed-err"></p><div class="row"><button>Save</button><button type="button" class="ghost" id="ed-x" style="color:#151a33;border-color:#151a33">Cancel</button></div></form>`;
function bindEd(el, save, collect) { el.querySelector("#ed-x").onclick = () => el.innerHTML = ""; el.querySelector("#ed-f").onsubmit = async e => { e.preventDefault(); try { await save(collect()); } catch (x) { el.querySelector("#ed-err").textContent = x.message; } }; }

VIEWS["manage-challenges"] = () => manager("challenges", "Challenges", "Make quizzes for students. Each right answer is worth 10 points. Multiple choice, typed answers and word scrambles are all possible.",
  c => `${pub(c)}<h3>${esc(c.title)}</h3><p class="soft">${esc(c.desc)}</p><p class="note">${c.questions.length} questions${c.round ? ` · ${c.round} random per round` : ""} · by ${esc(c.createdBy)}</p>`,
  (el, c, save) => {
    c = c || { title: "", desc: "", tag: "", round: 0, published: false, questions: [{ kind: "mc", q: "", opts: ["", "", "", ""], a: "" }] };
    let qs = c.questions.map(q => ({ ...q, opts: q.opts ? [...q.opts] : ["", "", "", ""], correct: q.opts ? Math.max(0, q.opts.indexOf(q.a)) : 0 }));
    el.innerHTML = edWrap(`<h3>${c.id ? "Edit challenge" : "New challenge"}</h3><div class="row"><div style="flex:2"><label for="c-title">Title</label><input id="c-title" required value="${esc(c.title)}"></div><div style="flex:1"><label for="c-tag">Topic label</label><input id="c-tag" value="${esc(c.tag)}" placeholder="e.g. Grammar"></div></div>
      <label for="c-desc">Instructions for students</label><input id="c-desc" value="${esc(c.desc)}">
      <div class="row"><div style="flex:1"><label for="c-round">Questions per round (0 = all, in order)</label><input id="c-round" type="number" min="0" value="${c.round || 0}"></div><label class="inline" style="flex:1;margin-top:34px"><input type="checkbox" id="c-pub" ${c.published ? "checked" : ""}> Published (students can see it)</label></div>
      <h3 style="margin-top:18px">Questions</h3><div id="c-qs"></div><div class="row"><button type="button" class="small" data-addq="mc">+ Multiple choice</button><button type="button" class="small" data-addq="text">+ Typed answer</button><button type="button" class="small" data-addq="scramble">+ Word scramble</button></div>`);
    const kinds = { mc: "Multiple choice", text: "Typed answer", scramble: "Word scramble" };
    const drawQ = () => { el.querySelector("#c-qs").innerHTML = qs.map((q, i) => `<div class="qed"><div class="row between"><b>${i + 1}. ${kinds[q.kind]}</b><button type="button" class="small ghost" data-rq="${i}">Remove</button></div>
      ${q.kind === "scramble" ? `<div class="row"><div><label>Word</label><input data-q="${i}" data-f="a" value="${esc(q.a)}"></div><div><label>Hint</label><input data-q="${i}" data-f="hint" value="${esc(q.hint || "")}"></div></div>`
        : `<label>Question</label><input data-q="${i}" data-f="q" value="${esc(q.q)}">` + (q.kind === "mc" ? `<p class="note" style="margin:8px 0 0">Tick the right answer.</p>${q.opts.map((o, k) => `<div class="row" style="margin-top:6px;flex-wrap:nowrap"><input type="radio" name="cor${i}" data-cor="${i}" value="${k}" ${q.correct === k ? "checked" : ""} aria-label="Correct answer" style="flex:none"><input data-q="${i}" data-o="${k}" value="${esc(o)}" placeholder="Option ${k + 1}"></div>`).join("")}`
          : `<div class="row"><div><label>Correct answer (separate other accepted answers with |)</label><input data-q="${i}" data-f="a" value="${esc(q.a)}"></div><div><label>Hint (optional)</label><input data-q="${i}" data-f="hint" value="${esc(q.hint || "")}"></div></div>`)}</div>`).join("");
      el.querySelectorAll("[data-f]").forEach(x => x.oninput = () => qs[x.dataset.q][x.dataset.f] = x.value);
      el.querySelectorAll("[data-o]").forEach(x => x.oninput = () => qs[x.dataset.q].opts[x.dataset.o] = x.value);
      el.querySelectorAll("[data-cor]").forEach(x => x.onchange = () => qs[x.dataset.cor].correct = +x.value);
      el.querySelectorAll("[data-rq]").forEach(x => x.onclick = () => { qs.splice(+x.dataset.rq, 1); drawQ(); }); };
    el.querySelectorAll("[data-addq]").forEach(b => b.onclick = () => { qs.push({ kind: b.dataset.addq, q: "", a: "", hint: "", opts: ["", "", "", ""], correct: 0 }); drawQ(); });
    drawQ();
    bindEd(el, save, () => ({ title: $("c-title").value, tag: $("c-tag").value, desc: $("c-desc").value, round: $("c-round").value, published: $("c-pub").checked,
      questions: qs.map(q => q.kind === "mc" ? { qid: q.qid, kind: "mc", q: q.q, opts: q.opts.filter(o => o.trim()), a: q.opts[q.correct] || "" } : { qid: q.qid, kind: q.kind, q: q.q || "", a: q.a, hint: q.hint }) }));
  });

VIEWS["manage-competitions"] = async () => {
  await manager("competitions", "Competitions", "Announce competitions. Turn on online entries for writing competitions, then read entries and give points and places.",
    c => `${pub(c)}<h3>${esc(c.title)}</h3><p class="soft">${c.date ? fmtDate(c.date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "No date"}${c.who ? " · " + esc(c.who) : ""}</p>${c.entries ? `<button class="small sun" data-entries="${esc(c.id)}">See entries</button>` : ""}`,
    (el, c, save) => {
      c = c || { title: "", date: "", who: "", desc: "", how: "", entries: false, wordLimit: 0, closed: false, published: false };
      el.innerHTML = edWrap(`<h3>${c.id ? "Edit competition" : "New competition"}</h3><div class="row"><div style="flex:2"><label for="k-title">Title</label><input id="k-title" required value="${esc(c.title)}"></div><div style="flex:1"><label for="k-date">Date</label><input id="k-date" type="date" value="${esc(c.date)}"></div><div style="flex:1"><label for="k-who">Who can take part</label><input id="k-who" value="${esc(c.who)}" placeholder="e.g. Grades 7–9"></div></div>
        <label for="k-desc">Description and rules</label><textarea id="k-desc" rows="5">${esc(c.desc)}</textarea><label for="k-how">How to prepare (optional)</label><input id="k-how" value="${esc(c.how)}">
        <div class="row" style="margin-top:12px"><label class="inline"><input type="checkbox" id="k-ent" ${c.entries ? "checked" : ""}> Take written entries online</label><div style="width:200px"><label for="k-wl" style="margin:0">Word limit (0 = none)</label><input id="k-wl" type="number" min="0" value="${c.wordLimit || 0}"></div><label class="inline"><input type="checkbox" id="k-closed" ${c.closed ? "checked" : ""}> Entries closed</label><label class="inline"><input type="checkbox" id="k-pub" ${c.published ? "checked" : ""}> Published</label></div>`);
      bindEd(el, save, () => ({ title: $("k-title").value, date: $("k-date").value, who: $("k-who").value, desc: $("k-desc").value, how: $("k-how").value, entries: $("k-ent").checked, wordLimit: $("k-wl").value, closed: $("k-closed").checked, published: $("k-pub").checked }));
    });
  main.querySelectorAll("[data-entries]").forEach(b => b.onclick = () => showEntries(b.dataset.entries));
};
async function showEntries(id) {
  const { entries } = await api(`/admin/competitions/${encodeURIComponent(id)}/entries`);
  const el = $("m-ed");
  el.innerHTML = `<div class="card tint" style="margin-bottom:24px"><div class="row between"><h3>${entries.length} entries</h3><button class="ghost small" id="en-x">Close</button></div>${entries.map((e, i) => `<div class="qed"><div class="row between"><b>${esc(e.name)} · ${esc(e.cls)}</b><span class="note">${words(e.text)} words · ${ago(e.at)}</span></div><p style="white-space:pre-wrap;margin-top:10px">${esc(e.text)}</p>
    <form data-en="${i}" class="row"><div style="width:110px"><label>Points</label><input name="points" type="number" min="0" value="${e.points || 0}"></div><div style="width:160px"><label>Place</label><input name="place" value="${esc(e.place || "")}" placeholder="e.g. 1st place"></div><div style="flex:1;min-width:200px"><label>Feedback for the student</label><input name="feedback" value="${esc(e.feedback || "")}"></div><button style="align-self:flex-end">Save</button></form></div>`).join("") || `<p class="soft">No entries yet.</p>`}</div>`;
  $("en-x").onclick = () => el.innerHTML = "";
  el.querySelectorAll("[data-en]").forEach(f => f.onsubmit = async ev => { ev.preventDefault(); const e = entries[+f.dataset.en]; try { await api(`/admin/competitions/${encodeURIComponent(id)}/entries/${encodeURIComponent(e.sid)}`, "PUT", { points: f.points.value, place: f.place.value, feedback: f.feedback.value }); toast("Saved. Points added to the student's total."); } catch (x) { toast(x.message); } });
  el.scrollIntoView({ behavior: "smooth" });
}

VIEWS.posts = () => manager("posts", "Posts", "News and announcements on every student's home page. Pinned posts stay at the top.",
  p => `${p.pinned ? `<span class="tag">Pinned</span>` : ""}<h3>${esc(p.title)}</h3><p class="soft" style="white-space:pre-wrap">${esc(p.body.slice(0, 220))}${p.body.length > 220 ? "…" : ""}</p><p class="note">${esc(p.author)} · ${ago(p.at)}</p>`,
  (el, p, save) => {
    p = p || { title: "", body: "", pinned: false };
    el.innerHTML = edWrap(`<h3>${p.id ? "Edit post" : "New post"}</h3><label for="p-title">Title</label><input id="p-title" required value="${esc(p.title)}"><label for="p-body">Message</label><textarea id="p-body" rows="6">${esc(p.body)}</textarea><label class="inline"><input type="checkbox" id="p-pin" ${p.pinned ? "checked" : ""}> Pin to the top</label>`);
    bindEd(el, save, () => ({ title: $("p-title").value, body: $("p-body").value, pinned: $("p-pin").checked }));
  });

VIEWS.teachers = async () => {
  const { items } = await api("/admin/teachers");
  main.innerHTML = band(`<h2>Teachers</h2><p class="soft">Every teacher can see results and manage the student list, challenges, competitions and posts.</p>
    <div class="grid wide"><div class="card"><div class="scroll"><table><thead><tr><th>Name</th><th>Email</th><th></th></tr></thead><tbody>${items.map(t => `<tr><td><b>${esc(t.name)}</b>${t.owner ? ` <span class="tag" style="margin:0">Owner</span>` : ""}</td><td>${esc(t.email)}</td><td><div class="row">${t.owner || t.email === user.email ? "" : `<button class="small ghost" data-rpt="${esc(t.email)}">Reset password</button><button class="small ghost" data-rmt="${esc(t.email)}">Remove</button>`}</div></td></tr>`).join("")}</tbody></table></div></div>
    <form class="card yellow" id="tt-f"><h3>Add a teacher</h3><label for="tt-name">Name</label><input id="tt-name" required><label for="tt-email">Email</label><input id="tt-email" type="email" required><label for="tt-pw">Starting password (8+ characters)</label><input id="tt-pw" minlength="8" required autocomplete="off"><p class="note" style="color:#3d3a26">Give them this password. They can change it under My account.</p><p class="err" id="tt-err"></p><button>Add teacher</button></form></div>`);
  $("tt-f").onsubmit = async e => { e.preventDefault(); try { await api("/admin/teachers", "POST", { name: $("tt-name").value, email: $("tt-email").value, password: $("tt-pw").value }); toast("Teacher added."); render(); } catch (x) { $("tt-err").textContent = x.message; } };
  main.querySelectorAll("[data-rpt]").forEach(b => b.onclick = () => {
    const d = dialog(`<h3>Reset password</h3><p class="soft">${esc(b.dataset.rpt)}</p><form id="rp-f"><label for="rp-pw">New password (8+ characters)</label><input id="rp-pw" minlength="8" required autocomplete="off"><p class="note">Give this password to the teacher. They can change it under My account.</p><p class="err" id="rp-err"></p><div class="row"><button>Save password</button><button type="button" class="ghost" id="rp-x">Cancel</button></div></form>`);
    d.querySelector("#rp-x").onclick = () => d.close();
    d.querySelector("#rp-f").onsubmit = async e => { e.preventDefault(); try { await api(`/admin/teachers/${encodeURIComponent(b.dataset.rpt)}/password`, "POST", { password: d.querySelector("#rp-pw").value }); toast("Password reset."); d.close(); } catch (x) { d.querySelector("#rp-err").textContent = x.message; } };
  });
  main.querySelectorAll("[data-rmt]").forEach(b => b.onclick = async () => { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Click again"; return; } try { await api("/admin/teachers/" + encodeURIComponent(b.dataset.rmt), "DELETE"); render(); } catch (x) { toast(x.message); } });
};
VIEWS.account = async () => { main.innerHTML = band(`<h2>My account</h2><p class="soft">${esc(user.name)} · ${esc(user.email)}</p>`) + band(passwordForm(8), "tint"); bindPassword(); };

// ---------- start ----------
(async () => {
  if (token) { try { user = (await api("/me")).user; } catch { token = ""; localStorage.removeItem("ec.token"); } }
  render();
})();
