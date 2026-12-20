import { Env, json } from "./http";

const SITE_IMAGE_PATTERN = /^site\/[a-z_]{1,40}$/;
const MAX_SITE_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function servePublicFile(request: Request, env: Env) {
  const url = new URL(request.url);

  if (request.method !== "GET" || !url.pathname.startsWith("/public/")) {
    return null;
  }

  const key = decodeURIComponent(url.pathname.slice("/public/".length));

  if (!SITE_IMAGE_PATTERN.test(key)) {
    return new Response("Not found", { status: 404 });
  }

  const object = await env.PUBLIC_STORAGE.get(key);

  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers();

  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");

  return new Response(object.body, { headers });
}

export async function putPublicFile(request: Request, env: Env, key: string) {
  if (!SITE_IMAGE_PATTERN.test(key)) {
    return json({ error: "Invalid key" }, 400);
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (!ALLOWED_TYPES.has(contentType)) {
    return json({ error: "Invalid file type" }, 400);
  }

  const body = await request.arrayBuffer();

  if (body.byteLength === 0 || body.byteLength > MAX_SITE_IMAGE_SIZE) {
    return json({ error: "Invalid file size" }, 400);
  }

  await env.PUBLIC_STORAGE.put(key, body, {
    httpMetadata: { contentType },
  });

  return json({ ok: true });
}

export async function deletePublicFile(env: Env, key: string) {
  if (!SITE_IMAGE_PATTERN.test(key)) {
    return json({ error: "Invalid key" }, 400);
  }

  await env.PUBLIC_STORAGE.delete(key);

  return json({ ok: true });
}
