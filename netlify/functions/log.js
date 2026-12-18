// language: JavaScript (ESM), file: netlify/functions/log.js
// POST = record a visit; DELETE = wipe all visits (requires x-admin-key)
import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  const store = getStore("visits");

  if (req.method === "DELETE") {
    const supplied = req.headers.get("x-admin-key") || "";
    const expected = process.env.ADMIN_KEY || "";
    if (expected && supplied !== expected) {
      return new Response("Unauthorized", { status: 401 });
    }
    const { blobs } = await store.list();
    for (const b of blobs) await store.delete(b.key);
    return new Response(JSON.stringify({ ok: true, deleted: blobs.length }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const geo = context.geo || {};
    const ip =
      context.ip ||
      req.headers.get("x-nf-client-connection-ip") ||
      "unknown";

    const record = {
      time: new Date().toISOString(),
      ip,
      country: (geo.country && geo.country.name) || "",
      region: (geo.subdivision && geo.subdivision.name) || "",
      city: geo.city || "",
      device: req.headers.get("user-agent") || "",
      referer: req.headers.get("referer") || ""
    };

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await store.setJSON(id, record);

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { "content-type": "application/json" }
    });
  }
};

export const config = { path: "/.netlify/functions/log" };
