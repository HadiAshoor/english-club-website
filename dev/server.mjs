// Local test server: serves public/ and routes /api to the handler with a file-based store.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { handle } from "../lib/core.mjs";
const dir = process.env.DATA || "/tmp/ecdata"; fs.mkdirSync(dir, { recursive: true });
const f = k => path.join(dir, encodeURIComponent(k));
const store = {
  get: async k => fs.existsSync(f(k)) ? JSON.parse(fs.readFileSync(f(k), "utf8")) : null,
  set: async (k, v) => fs.writeFileSync(f(k), JSON.stringify(v)),
  del: async k => fs.rmSync(f(k), { force: true }),
  list: async p => fs.readdirSync(dir).map(decodeURIComponent).filter(k => k.startsWith(p))
};
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await handle(new Request("http://x" + req.url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), store);
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  let p = path.join("public", decodeURIComponent(new URL(req.url, "http://x").pathname)); if (p.endsWith("/")) p += "index.html";
  if (!fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(process.env.PORT || 8787, () => console.log("up"));
