const hopByHopHeaders = new Set([
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

async function readRequestBody(req) {
  if (req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === "string") return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  const backendValue = process.env.WORKMATE_BACKEND_URL;
  if (!backendValue) {
    res.statusCode = 503;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Workmate API is not connected. Set WORKMATE_BACKEND_URL in Vercel." }));
    return;
  }

  let backend;
  try {
    backend = new URL(backendValue);
    if (backend.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(backend.hostname)) throw new Error("HTTPS is required.");
  } catch {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "WORKMATE_BACKEND_URL must be a valid HTTPS server address." }));
    return;
  }

  try {
    const target = new URL(req.url || "/", backend.origin);
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (name.toLowerCase() === "host" || hopByHopHeaders.has(name.toLowerCase()) || value === undefined) continue;
      headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }

    const method = (req.method || "GET").toUpperCase();
    const body = ["GET", "HEAD"].includes(method) ? undefined : await readRequestBody(req);
    const upstream = await fetch(target, { method, headers, body, redirect: "manual" });

    res.statusCode = upstream.status;
    for (const [name, value] of upstream.headers) {
      if (name.toLowerCase() === "set-cookie" || hopByHopHeaders.has(name.toLowerCase())) continue;
      res.setHeader(name, value);
    }
    const cookies = upstream.headers.getSetCookie?.() || [];
    if (cookies.length) res.setHeader("set-cookie", cookies);
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.statusCode = 502;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.end(JSON.stringify({ error: "Workmate could not reach its API server. Check the Render service and WORKMATE_BACKEND_URL." }));
  }
}
