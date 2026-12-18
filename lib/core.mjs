// English Club API. Storage-agnostic: `store` has get(key), set(key, obj), del(key), list(prefix).
import crypto from "node:crypto";
import { SEED_CHALLENGES } from "./seed.mjs";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (msg, status = 400) => json({ error: msg }, status);

const normName = s => String(s || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const normCls = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const normId = s => String(s || "").normalize("NFKC").trim().replace(/\s+/g, "").toLowerCase();
const normEmail = s => String(s || "").trim().toLowerCase();
const uid = () => crypto.randomBytes(6).toString("hex");
const clean = (s, max = 5000) => String(s ?? "").slice(0, max);

function hashPw(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 32).toString("hex") };
}
function checkPw(pw, rec) {
  const h = crypto.scryptSync(String(pw), rec.salt, 32);
  return crypto.timingSafeEqual(h, Buffer.from(rec.hash, "hex"));
}

async function secret(store) {
  let c = await store.get("config/secret");
  if (!c) { c = { secret: crypto.randomBytes(32).toString("hex") }; await store.set("config/secret", c); }
  return c.secret;
}
async function sign(store, payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 30 * 864e5 })).toString("base64url");
  const mac = crypto.createHmac("sha256", await secret(store)).update(body).digest("base64url");
  return body + "." + mac;
}
async function verify(store, token) {
  if (!token || !token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const want = crypto.createHmac("sha256", await secret(store)).update(body).digest("base64url");
  if (mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  const p = JSON.parse(Buffer.from(body, "base64url").toString());
  return p.exp > Date.now() ? p : null;
}

const setupCode = async () => process.env.SETUP_CODE || (await import("./setup-code.mjs")).SETUP_CODE;

async function roster(store) { return (await store.get("roster"))?.rows || []; }
async function listDocs(store, prefix) {
  const keys = await store.list(prefix);
  const docs = await Promise.all(keys.map(k => store.get(k)));
  return docs.filter(Boolean);
}
async function ensureSeed(store) {
  if (await store.get("config/seeded")) return;
  const t = Date.now();
  for (const [i, c] of SEED_CHALLENGES.entries()) await store.set("challenges/" + c.id, { ...c, published: true, createdAt: t + i, createdBy: "Starter pack" });
  await store.set("config/seeded", { at: Date.now() });
}

// School weeks run Sunday to Saturday, Bahrain time (UTC+3). A week is named by the date of its Sunday.
const weekKey = (t = Date.now()) => { const d = new Date(t + 3 * 36e5); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); };
const weekBefore = k => weekKey(Date.parse(k + "T12:00:00Z") - 7 * 864e5 - 3 * 36e5);
function streakOf(r) {
  const w = r?.weekly || {}; let k = weekKey(), n = 0;
  if (!(k in w)) k = weekBefore(k);
  while (k in w) { n++; k = weekBefore(k); }
  return n;
}
function addWeekly(r, pts) {
  r.weekly = r.weekly || {}; const k = weekKey();
  r.weekly[k] = Math.max(0, (r.weekly[k] || 0) + pts);
  const keys = Object.keys(r.weekly).sort(); while (keys.length > 60) delete r.weekly[keys.shift()];
}
function classTable(rows, byKey) {
  const wk = weekKey(), m = {};
  for (const r of rows) {
    const k = normId(r.id), res = byKey[k], c = m[r.cls] ||= { cls: r.cls, members: 0, active: 0, points: 0, week: 0 };
    const p = pointsOf(res); c.members++; c.points += p; if (p > 0) c.active++; c.week += res?.weekly?.[wk] || 0;
  }
  return Object.values(m).map(c => ({ ...c, avg: Math.round(c.points / c.members) })).sort((a, b) => b.avg - a.avg || b.points - a.points);
}
function studentOfWeek(rows, byKey) {
  const best = wk => rows.map(r => ({ r, g: byKey[normId(r.id)]?.weekly?.[wk] || 0 })).filter(x => x.g > 0).sort((a, b) => b.g - a.g)[0];
  const last = best(weekBefore(weekKey())); const now = last ? null : best(weekKey());
  const x = last || now; if (!x) return null;
  return { name: x.r.nameEn || x.r.name, cls: x.r.cls, points: x.g, which: last ? "last" : "this" };
}

const pointsOf = r => !r ? 0 :
  Object.values(r.byChallenge || {}).reduce((a, c) => a + (c.best || 0) * 10, 0) +
  Object.values(r.bonus || {}).reduce((a, b) => a + (Number(b.points) || 0), 0);

// Strip answers before a challenge goes to a student. Picks a random round if the challenge has one.
function forStudent(ch) {
  let qs = ch.questions.map((q, i) => ({ ...q, qid: q.qid || String(i) }));
  if (ch.round > 0 && qs.length > ch.round) qs = qs.sort(() => Math.random() - 0.5).slice(0, ch.round);
  return {
    id: ch.id, title: ch.title, desc: ch.desc, tag: ch.tag,
    questions: qs.map(q => {
      const o = { qid: q.qid, kind: q.kind, q: q.q, hint: q.hint || "" };
      if (q.kind === "mc") o.opts = [...q.opts].sort(() => Math.random() - 0.5);
      if (q.kind === "scramble") { const w = q.a.trim(); let s; let n = 0; do { s = [...w].sort(() => Math.random() - 0.5).join(""); } while (s === w && n++ < 20); o.q = s.toUpperCase(); }
      return o;
    })
  };
}
const accepted = a => String(a).split("|").map(x => normName(x)).filter(Boolean);
const isRight = (q, ans) => accepted(q.a).includes(normName(ans));

function sanitizeChallenge(b, old = {}) {
  const qs = (Array.isArray(b.questions) ? b.questions : []).slice(0, 100).map((q, i) => {
    const kind = ["mc", "text", "scramble"].includes(q.kind) ? q.kind : "mc";
    const o = { qid: clean(q.qid || uid(), 20), kind, q: clean(q.q, 500), a: clean(q.a, 200), hint: clean(q.hint, 300) };
    if (kind === "mc") o.opts = (q.opts || []).map(x => clean(x, 300)).filter(x => x.trim()).slice(0, 6);
    return o;
  }).filter(q => q.a.trim() && (q.kind !== "mc" || (q.opts.length >= 2 && q.opts.includes(q.a))) && (q.kind === "scramble" || q.q.trim()));
  return { ...old, title: clean(b.title, 120) || "Untitled challenge", desc: clean(b.desc, 400), tag: clean(b.tag, 40),
    round: Math.max(0, Math.min(50, parseInt(b.round) || 0)), questions: qs, published: !!b.published };
}

export async function handle(req, store) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, "").replace(/\/$/, "") || "/";
  const m = req.method;
  const seg = path.split("/").filter(Boolean).map(decodeURIComponent);
  let body = {};
  if (m !== "GET" && m !== "DELETE") { try { body = await req.json(); } catch { body = {}; } }

  // ---------- public ----------
  if (path === "/status" && m === "GET") {
    const teachers = await store.list("users/t/");
    return json({ needsSetup: teachers.length === 0 });
  }
  if (path === "/setup" && m === "POST") {
    if ((await store.list("users/t/")).length) return fail("Setup is already done.", 403);
    if (String(body.code || "").trim().toUpperCase() !== await setupCode()) return fail("That setup code is not right.", 403);
    const email = normEmail(body.email);
    if (!email.includes("@") || !body.name?.trim() || String(body.password || "").length < 8) return fail("Enter a name, an email and a password of at least 8 characters.");
    await store.set("users/t/" + email, { email, name: clean(body.name, 80).trim(), ...hashPw(body.password), owner: true, createdAt: Date.now() });
    await ensureSeed(store);
    return json({ token: await sign(store, { r: "t", u: email }), user: { role: "teacher", name: body.name.trim(), email, owner: true } });
  }
  // Forgotten teacher password: reset with the club's setup code. Locks for an hour after 10 wrong codes.
  if (path === "/recover" && m === "POST") {
    const lock = (await store.get("config/recover")) || { fails: 0, since: Date.now() };
    if (Date.now() - lock.since > 36e5) { lock.fails = 0; lock.since = Date.now(); }
    if (lock.fails >= 10) return fail("Too many wrong codes. Try again in an hour.", 429);
    if (String(body.code || "").trim().toUpperCase() !== await setupCode()) {
      lock.fails++; await store.set("config/recover", lock);
      return fail("That setup code is not right.", 403);
    }
    const email = normEmail(body.email);
    const t = await store.get("users/t/" + email);
    if (!t) return fail("There's no teacher account with that email.", 404);
    if (String(body.password || "").length < 8) return fail("The new password needs at least 8 characters.");
    await store.set("users/t/" + email, { ...t, ...hashPw(body.password) });
    return json({ token: await sign(store, { r: "t", u: email }), user: { role: "teacher", name: t.name, email, owner: !!t.owner } });
  }
  if (path === "/login" && m === "POST") {
    if (body.kind === "teacher") {
      const email = normEmail(body.email);
      const t = await store.get("users/t/" + email);
      if (!t || !checkPw(body.password || "", t)) return fail("Wrong email or password.", 401);
      return json({ token: await sign(store, { r: "t", u: email }), user: { role: "teacher", name: t.name, email, owner: !!t.owner } });
    }
    // Students sign in with their ID number alone, as long as it is on the club list.
    const id = normId(body.id);
    const row = id && (await roster(store)).find(r => normId(r.id) === id);
    if (!row) return fail("That ID number isn't on the club list. Check it, or ask your teacher.", 401);
    const s = await store.get("users/s/" + id);
    await store.set("users/s/" + id, { id, createdAt: s?.createdAt || Date.now(), lastSignIn: Date.now() });
    return json({ token: await sign(store, { r: "s", u: id }), user: { role: "student", id: row.id, name: row.nameEn || row.name, nameAr: row.name, cls: row.cls } });
  }

  // ---------- signed in ----------
  const tok = await verify(store, (req.headers.get("authorization") || "").replace(/^Bearer /, ""));
  if (!tok) return fail("Please sign in again.", 401);
  let me;
  if (tok.r === "t") {
    const t = await store.get("users/t/" + tok.u);
    if (!t) return fail("Please sign in again.", 401);
    me = { role: "teacher", name: t.name, email: t.email, owner: !!t.owner };
  } else {
    const s = await store.get("users/s/" + tok.u);
    const row = s && (await roster(store)).find(r => normId(r.id) === tok.u);
    if (!s || !row) return fail("You are not on the club list any more. Please talk to your teacher.", 401);
    me = { role: "student", key: tok.u, id: row.id, name: row.nameEn || row.name, nameAr: row.name, cls: row.cls };
  }
  if (path === "/me") return json({ user: me });

  if (path === "/home" && m === "GET") {
    await ensureSeed(store);
    const [chs, comps, posts, rows] = await Promise.all([listDocs(store, "challenges/"), listDocs(store, "competitions/"), listDocs(store, "posts/"), roster(store)]);
    const results = await listDocs(store, "results/");
    const byKey = Object.fromEntries(results.map(r => [r.key, r]));
    const board = rows.map(r => ({ name: r.nameEn || r.name, cls: r.cls, key: normId(r.id), points: pointsOf(byKey[normId(r.id)]) }))
      .filter(r => r.points > 0).sort((a, b) => b.points - a.points);
    const mine = me.role === "student" ? byKey[me.key] : null;
    const myEntries = me.role === "student" ? Object.fromEntries((await Promise.all(comps.map(c => store.get(`entries/${c.id}/${me.key}`)))).filter(Boolean).map(e => [e.compId, e])) : {};
    return json({
      user: me,
      posts: posts.sort((a, b) => (b.pinned - a.pinned) || b.at - a.at).slice(0, 30),
      competitions: comps.filter(c => c.published || me.role === "teacher").sort((a, b) => String(a.date).localeCompare(String(b.date)))
        .map(c => ({ ...c, myEntry: myEntries[c.id] ? { text: myEntries[c.id].text, at: myEntries[c.id].at, points: myEntries[c.id].points, place: myEntries[c.id].place, feedback: myEntries[c.id].feedback } : null })),
      challenges: chs.filter(c => c.published).sort((a, b) => a.createdAt - b.createdAt)
        .map(c => ({ id: c.id, title: c.title, desc: c.desc, tag: c.tag, count: c.round > 0 ? Math.min(c.round, c.questions.length) : c.questions.length, best: mine?.byChallenge?.[c.id]?.best ?? null })),
      me: mine ? { points: pointsOf(mine), byChallenge: mine.byChallenge || {}, bonus: mine.bonus || {}, streak: streakOf(mine), week: mine.weekly?.[weekKey()] || 0 } : { points: 0, byChallenge: {}, bonus: {}, streak: 0, week: 0 },
      classes: classTable(rows, byKey).map((c, i) => ({ rank: i + 1, cls: c.cls, members: c.members, active: c.active, points: c.points, avg: c.avg, week: c.week, mine: c.cls === me.cls })),
      studentOfWeek: studentOfWeek(rows, byKey),
      leaderboard: board.slice(0, 50).map((r, i) => ({ rank: i + 1, name: r.name, cls: r.cls, points: r.points, me: r.key === me.key }))
    });
  }

  if (seg[0] === "challenge" && seg[1]) {
    const ch = await store.get("challenges/" + seg[1]);
    if (!ch || (!ch.published && me.role !== "teacher")) return fail("Challenge not found.", 404);
    if (m === "GET" && seg.length === 2) return json(forStudent(ch));
    if (m === "POST" && seg[2] === "submit") {
      const ans = body.answers || {};
      const qmap = Object.fromEntries(ch.questions.map((q, i) => [q.qid || String(i), q]));
      let asked = Object.keys(ans).filter(k => qmap[k]);
      if (ch.round > 0) asked = asked.slice(0, ch.round);
      if (!asked.length) return fail("No answers were sent.");
      const detail = asked.map(k => ({ qid: k, right: isRight(qmap[k], ans[k]), answer: qmap[k].a.split("|")[0] }));
      const score = detail.filter(d => d.right).length, total = detail.length;
      if (me.role === "student") {
        const r = (await store.get("results/" + me.key)) || { key: me.key, byChallenge: {}, bonus: {} };
        const c = r.byChallenge[ch.id] || { best: 0, attempts: 0 };
        r.byChallenge[ch.id] = { best: Math.max(c.best, score), total, attempts: c.attempts + 1, last: score, lastAt: Date.now() };
        addWeekly(r, Math.max(0, score - c.best) * 10);
        r.lastActive = Date.now();
        await store.set("results/" + me.key, r);
        return json({ score, total, detail, best: r.byChallenge[ch.id].best, points: pointsOf(r), streak: streakOf(r) });
      }
      return json({ score, total, detail, preview: true });
    }
  }

  if (seg[0] === "competition" && seg[1] && seg[2] === "entry" && me.role === "student") {
    const c = await store.get("competitions/" + seg[1]);
    if (!c || !c.published) return fail("Competition not found.", 404);
    const key = `entries/${c.id}/${me.key}`;
    if (m === "POST") {
      if (!c.entries || c.closed) return fail("This competition is not taking online entries.");
      const text = clean(body.text, 20000).trim();
      if (!text) return fail("Your entry is empty.");
      const words = (text.match(/\S+/g) || []).length;
      if (c.wordLimit > 0 && words > c.wordLimit) return fail(`Your entry has ${words} words. The limit is ${c.wordLimit}.`);
      const old = await store.get(key);
      await store.set(key, { ...(old || {}), compId: c.id, key: me.key, text, at: Date.now() });
      return json({ ok: true, at: Date.now() });
    }
  }

  if (path === "/password" && m === "POST") {
    if (me.role !== "teacher") return fail("Students don't have passwords.");
    const key = "users/t/" + me.email;
    const u = await store.get(key);
    if (!checkPw(body.old || "", u)) return fail("Your current password is not right.");
    if (String(body.password || "").length < 8) return fail("The new password needs at least 8 characters.");
    await store.set(key, { ...u, ...hashPw(body.password) });
    return json({ ok: true });
  }

  // ---------- teachers only ----------
  if (seg[0] !== "admin") return fail("Not found.", 404);
  if (me.role !== "teacher") return fail("Teachers only.", 403);
  const what = seg[1], id = seg[2];

  if (what === "roster") {
    if (m === "GET") {
      const rows = await roster(store);
      const accs = new Set((await store.list("users/s/")).map(k => k.slice(8)));
      return json({ rows: rows.map(r => ({ ...r, registered: accs.has(normId(r.id)) })), updatedAt: (await store.get("roster"))?.updatedAt });
    }
    if (m === "PUT") {
      const seen = new Set(), rows = [], skipped = [];
      for (const r of (body.rows || []).slice(0, 5000)) {
        const row = { name: clean(r.name, 100).trim().replace(/\s+/g, " "), nameEn: clean(r.nameEn, 100).trim().replace(/\s+/g, " "), check: !!r.check, cls: clean(r.cls, 30).trim(), id: clean(r.id, 40).trim() };
        if (!row.name || !row.cls || !row.id) { skipped.push(r); continue; }
        if (seen.has(normId(row.id))) { skipped.push(r); continue; }
        seen.add(normId(row.id)); rows.push(row);
      }
      await store.set("roster", { rows, updatedAt: Date.now(), by: me.name });
      return json({ saved: rows.length, skipped: skipped.length });
    }
  }

  if (what === "results" && m === "GET") {
    const [rows, results, chs, accKeys] = await Promise.all([roster(store), listDocs(store, "results/"), listDocs(store, "challenges/"), store.list("users/s/")]);
    const byKey = Object.fromEntries(results.map(r => [r.key, r]));
    const accs = new Set(accKeys.map(k => k.slice(8)));
    const weeks = [weekKey()]; while (weeks.length < 8) weeks.unshift(weekBefore(weeks[0]));
    return json({
      weeks, classes: classTable(rows, byKey), studentOfWeek: studentOfWeek(rows, byKey),
      challenges: chs.sort((a, b) => a.createdAt - b.createdAt).map(c => ({ id: c.id, title: c.title })),
      students: rows.map(r => {
        const k = normId(r.id), res = byKey[k];
        return { id: r.id, name: r.name, nameEn: r.nameEn || "", cls: r.cls, registered: accs.has(k), points: pointsOf(res), lastActive: res?.lastActive || null,
          byChallenge: res?.byChallenge || {}, bonus: res?.bonus || {}, weekly: res?.weekly || {}, streak: streakOf(res) };
      })
    });
  }

  const coll = { challenges: "challenges/", competitions: "competitions/", posts: "posts/" }[what];
  if (coll) {
    if (m === "GET" && !id) return json({ items: (await listDocs(store, coll)).sort((a, b) => (b.createdAt || b.at || 0) - (a.createdAt || a.at || 0)) });
    if (m === "GET" && id && seg[3] === "entries" && what === "competitions") {
      const [entries, rows] = await Promise.all([listDocs(store, `entries/${id}/`), roster(store)]);
      const byK = Object.fromEntries(rows.map(r => [normId(r.id), r]));
      return json({ entries: entries.sort((a, b) => a.at - b.at).map(e => ({ ...e, name: byK[e.key] ? (byK[e.key].nameEn || byK[e.key].name) : "(removed student)", cls: byK[e.key]?.cls || "", sid: byK[e.key]?.id || e.key })) });
    }
    if (m === "PUT" && id && seg[3] === "entries" && seg[4] && what === "competitions") {
      const sk = normId(seg[4]);
      const e = await store.get(`entries/${id}/${sk}`);
      if (!e) return fail("Entry not found.", 404);
      const comp = await store.get("competitions/" + id);
      const points = Math.max(0, Math.min(1000, parseInt(body.points) || 0));
      await store.set(`entries/${id}/${sk}`, { ...e, points, place: clean(body.place, 40), feedback: clean(body.feedback, 2000) });
      const r = (await store.get("results/" + sk)) || { key: sk, byChallenge: {}, bonus: {} };
      r.bonus = r.bonus || {};
      addWeekly(r, points - (r.bonus[id]?.points || 0));
      if (points) r.bonus[id] = { points, title: comp?.title || "Competition", place: clean(body.place, 40) }; else delete r.bonus[id];
      await store.set("results/" + sk, r);
      return json({ ok: true });
    }
    if (m === "PUT" && id) {
      const old = (await store.get(coll + id)) || { id, createdAt: Date.now(), createdBy: me.name };
      let doc;
      if (what === "challenges") {
        doc = sanitizeChallenge(body, old);
        if (!doc.questions.length) return fail("Add at least one complete question. Multiple-choice answers must match one of the options.");
      } else if (what === "competitions") {
        doc = { ...old, title: clean(body.title, 120).trim() || "Untitled competition", date: clean(body.date, 10), who: clean(body.who, 60), desc: clean(body.desc, 3000), how: clean(body.how, 1000),
          entries: !!body.entries, wordLimit: Math.max(0, parseInt(body.wordLimit) || 0), closed: !!body.closed, published: !!body.published };
      } else {
        doc = { ...old, title: clean(body.title, 160).trim(), body: clean(body.body, 8000), pinned: !!body.pinned, at: old.at || Date.now(), author: old.author || me.name };
        if (!doc.title) return fail("Give the post a title.");
      }
      doc.updatedAt = Date.now();
      await store.set(coll + id, doc);
      return json({ item: doc });
    }
    if (m === "DELETE" && id) {
      await store.del(coll + id);
      if (what === "competitions") for (const k of await store.list(`entries/${id}/`)) await store.del(k);
      return json({ ok: true });
    }
  }

  if (what === "teachers" && id && seg[3] === "password" && m === "POST") {
    const t = await store.get("users/t/" + normEmail(id));
    if (!t) return fail("Not found.", 404);
    if (t.owner && t.email !== me.email) return fail("The owner's password can only be reset with the setup code.");
    if (String(body.password || "").length < 8) return fail("The new password needs at least 8 characters.");
    await store.set("users/t/" + t.email, { ...t, ...hashPw(body.password) });
    return json({ ok: true });
  }
  if (what === "teachers") {
    if (m === "GET") return json({ items: (await listDocs(store, "users/t/")).map(t => ({ name: t.name, email: t.email, owner: !!t.owner, createdAt: t.createdAt })) });
    if (m === "POST") {
      const email = normEmail(body.email);
      if (!email.includes("@") || !body.name?.trim() || String(body.password || "").length < 8) return fail("Enter a name, an email and a starting password of at least 8 characters.");
      if (await store.get("users/t/" + email)) return fail("A teacher with this email already exists.");
      await store.set("users/t/" + email, { email, name: clean(body.name, 80).trim(), ...hashPw(body.password), createdAt: Date.now(), addedBy: me.email });
      return json({ ok: true });
    }
    if (m === "DELETE" && id) {
      const t = await store.get("users/t/" + normEmail(id));
      if (!t) return fail("Not found.", 404);
      if (t.owner) return fail("The first teacher account can't be removed.");
      if (t.email === me.email) return fail("You can't remove yourself.");
      await store.del("users/t/" + t.email);
      return json({ ok: true });
    }
  }
  return fail("Not found.", 404);
}
