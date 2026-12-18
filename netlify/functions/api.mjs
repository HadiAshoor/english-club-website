import { getStore } from "@netlify/blobs";
import { handle } from "../../lib/core.mjs";

export default async req => {
  const s = getStore({ name: "club", consistency: "strong" });
  const store = {
    get: k => s.get(k, { type: "json" }),
    set: (k, v) => s.setJSON(k, v),
    del: k => s.delete(k),
    list: async prefix => (await s.list({ prefix })).blobs.map(b => b.key)
  };
  try { return await handle(req, store); }
  catch (e) { console.error(e); return new Response(JSON.stringify({ error: "Something went wrong. Please try again." }), { status: 500, headers: { "content-type": "application/json" } }); }
};
export const config = { path: "/api/*" };
