import { Env, json, readJson } from "./http";

type ThrottleRule = {
  key: string;
  limit: number;
  windowSeconds: number;
  blockSeconds: number;
};

function validKeys(keys: unknown): keys is string[] {
  return (
    Array.isArray(keys) &&
    keys.length > 0 &&
    keys.length <= 5 &&
    keys.every((key) => typeof key === "string" && key.length <= 300)
  );
}

function validRule(rule: Partial<ThrottleRule>): rule is ThrottleRule {
  return (
    typeof rule.key === "string" &&
    rule.key.length <= 300 &&
    Number.isInteger(rule.limit) &&
    Number.isInteger(rule.windowSeconds) &&
    Number.isInteger(rule.blockSeconds)
  );
}

export async function checkThrottle(request: Request, env: Env) {
  const body = await readJson<{ keys?: unknown }>(request);

  if (!validKeys(body.keys)) {
    return json({ error: "Invalid throttle keys" }, 400);
  }

  const now = new Date().toISOString();
  const placeholders = body.keys.map(() => "?").join(", ");

  const row = await env.DB.prepare(
    `
    SELECT MAX(blocked_until) AS blocked_until
    FROM auth_throttle
    WHERE key IN (${placeholders})
      AND blocked_until > ?
    `,
  )
    .bind(...body.keys, now)
    .first<{ blocked_until: string | null }>();

  return json({ blockedUntil: row?.blocked_until ?? null });
}

export async function recordThrottle(request: Request, env: Env) {
  const body = await readJson<{ rules?: Partial<ThrottleRule>[] }>(request);

  if (
    !Array.isArray(body.rules) ||
    body.rules.length === 0 ||
    body.rules.length > 5 ||
    !body.rules.every(validRule)
  ) {
    return json({ error: "Invalid throttle rules" }, 400);
  }

  const now = Date.now();

  const statements = (body.rules as ThrottleRule[]).map((rule) =>
    env.DB.prepare(
      `
      INSERT INTO auth_throttle (key, attempts, window_started_at, blocked_until)
      VALUES (?1, 1, ?2, CASE WHEN ?4 <= 1 THEN ?5 ELSE NULL END)
      ON CONFLICT(key) DO UPDATE SET
        attempts = CASE
          WHEN window_started_at <= ?3 THEN 1
          ELSE attempts + 1
        END,
        window_started_at = CASE
          WHEN window_started_at <= ?3 THEN ?2
          ELSE window_started_at
        END,
        blocked_until = CASE
          WHEN (CASE WHEN window_started_at <= ?3 THEN 1 ELSE attempts + 1 END) >= ?4 THEN ?5
          ELSE blocked_until
        END
      `,
    ).bind(
      rule.key,
      new Date(now).toISOString(),
      new Date(now - rule.windowSeconds * 1000).toISOString(),
      rule.limit,
      new Date(now + rule.blockSeconds * 1000).toISOString(),
    ),
  );

  await env.DB.batch(statements);

  return json({ ok: true });
}

export async function clearThrottle(request: Request, env: Env) {
  const body = await readJson<{ keys?: unknown }>(request);

  if (!validKeys(body.keys)) {
    return json({ error: "Invalid throttle keys" }, 400);
  }

  const placeholders = body.keys.map(() => "?").join(", ");

  await env.DB.prepare(`DELETE FROM auth_throttle WHERE key IN (${placeholders})`)
    .bind(...body.keys)
    .run();

  return json({ ok: true });
}
