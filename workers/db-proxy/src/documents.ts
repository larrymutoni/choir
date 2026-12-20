import { Env, json, readJson } from "./http";

type Body = Record<string, unknown>;

function text(value: unknown, max = 300) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

function questions(value: unknown) {
  if (!Array.isArray(value) || value.length > 10) {
    return null;
  }

  const list = value.map((item) => text(item, 200));

  return list.every((item) => item !== null) ? (list as string[]) : null;
}

export async function listDocuments(_request: Request, env: Env) {
  const [categories, documents] = await Promise.all([
    env.DB.prepare("SELECT id, name, sort_order FROM document_categories ORDER BY sort_order, name").all(),
    env.DB.prepare(
      `
      SELECT id, file_id, category_id, title, type, questions, status, published_at, created_at, updated_at
      FROM member_documents
      ORDER BY created_at DESC
      `,
    ).all(),
  ]);

  return json({ categories: categories.results ?? [], documents: documents.results ?? [] });
}

export async function createDocument(request: Request, env: Env) {
  const body = await readJson<Body>(request);
  const title = text(body.title, 150);
  const list = body.type === "sign" ? questions(body.questions) : [];

  if (
    typeof body.fileId !== "string" ||
    typeof body.categoryId !== "string" ||
    !title ||
    (body.type !== "read" && body.type !== "sign") ||
    !list ||
    (body.type === "sign" && list.length === 0)
  ) {
    return json({ error: "Invalid document" }, 400);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await env.DB.prepare(
    `
    INSERT INTO member_documents (id, file_id, category_id, title, type, questions, status, created_by_user_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
    `,
  )
    .bind(id, body.fileId, body.categoryId, title, body.type, JSON.stringify(list), text(body.createdByUserId), now, now)
    .run();

  return json({ id }, 201);
}

export async function updateDocument(request: Request, env: Env) {
  const body = await readJson<Body>(request);

  if (typeof body.id !== "string") {
    return json({ error: "Invalid document" }, 400);
  }

  const current = await env.DB.prepare("SELECT file_id, status FROM member_documents WHERE id = ?")
    .bind(body.id)
    .first<{ file_id: string; status: string }>();

  if (!current) {
    return json({ error: "Not found" }, 404);
  }

  const sets: string[] = [];
  const values: unknown[] = [];

  if (body.title !== undefined) {
    const title = text(body.title, 150);

    if (!title) {
      return json({ error: "Invalid title" }, 400);
    }

    sets.push("title = ?");
    values.push(title);
  }

  if (typeof body.categoryId === "string") {
    sets.push("category_id = ?");
    values.push(body.categoryId);
  }

  if (body.questions !== undefined) {
    const list = questions(body.questions);

    if (!list || list.length === 0) {
      return json({ error: "Invalid questions" }, 400);
    }

    sets.push("questions = ?");
    values.push(JSON.stringify(list));
  }

  if (typeof body.fileId === "string") {
    sets.push("file_id = ?");
    values.push(body.fileId);
  }

  if (body.status === "published" && current.status !== "published") {
    sets.push("status = 'published'", "published_at = ?");
    values.push(new Date().toISOString());
  }

  if (sets.length === 0) {
    return json({ ok: true, previousFileId: current.file_id });
  }

  sets.push("updated_at = ?");
  values.push(new Date().toISOString());

  await env.DB.prepare(`UPDATE member_documents SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...values, body.id)
    .run();

  return json({ ok: true, previousFileId: current.file_id });
}

export async function createCategory(request: Request, env: Env) {
  const body = await readJson<Body>(request);
  const name = text(body.name, 80);

  if (!name) {
    return json({ error: "Invalid category" }, 400);
  }

  const last = await env.DB.prepare("SELECT COALESCE(MAX(sort_order), 0) AS value FROM document_categories").first<{
    value: number;
  }>();

  const id = crypto.randomUUID();

  await env.DB.prepare("INSERT INTO document_categories (id, name, sort_order, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, name, (last?.value ?? 0) + 1, new Date().toISOString())
    .run();

  return json({ id }, 201);
}

export async function updateCategory(request: Request, env: Env) {
  const body = await readJson<Body>(request);
  const name = text(body.name, 80);

  if (typeof body.id !== "string" || !name) {
    return json({ error: "Invalid category" }, 400);
  }

  await env.DB.prepare("UPDATE document_categories SET name = ? WHERE id = ?").bind(name, body.id).run();

  return json({ ok: true });
}

export async function deleteCategory(request: Request, env: Env) {
  const body = await readJson<Body>(request);

  if (typeof body.id !== "string") {
    return json({ error: "Invalid category" }, 400);
  }

  const used = await env.DB.prepare("SELECT COUNT(*) AS value FROM member_documents WHERE category_id = ?")
    .bind(body.id)
    .first<{ value: number }>();

  if ((used?.value ?? 0) > 0) {
    return json({ error: "Category not empty" }, 409);
  }

  await env.DB.prepare("DELETE FROM document_categories WHERE id = ?").bind(body.id).run();

  return json({ ok: true });
}

export async function listResponses(request: Request, env: Env) {
  const params = new URL(request.url).searchParams;
  const filters: string[] = [];
  const values: string[] = [];

  for (const [param, column] of [
    ["documentId", "document_id"],
    ["userId", "user_id"],
  ] as const) {
    const value = params.get(param);

    if (value) {
      filters.push(`${column} = ?`);
      values.push(value);
    }
  }

  if (params.get("archived") !== "1") {
    filters.push("archived_at IS NULL");
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

  const result = await env.DB.prepare(
    `
    SELECT id, document_id, user_id, answers, signature_name, source, note, recorded_by_user_id,
      withdrawal, handled_at, handled_by_user_id, archived_at, created_at
    FROM document_responses
    ${where}
    ORDER BY created_at DESC
    `,
  )
    .bind(...values)
    .all();

  return json({ responses: result.results ?? [] });
}

export async function createResponse(request: Request, env: Env) {
  const body = await readJson<Body>(request);

  const answers =
    body.answers === null || body.answers === undefined
      ? null
      : Array.isArray(body.answers) && body.answers.length <= 10 && body.answers.every((item) => typeof item === "boolean")
        ? (body.answers as boolean[])
        : undefined;

  if (
    typeof body.documentId !== "string" ||
    typeof body.userId !== "string" ||
    typeof body.recordedByUserId !== "string" ||
    (body.source !== "member" && body.source !== "admin") ||
    answers === undefined
  ) {
    return json({ error: "Invalid response" }, 400);
  }

  const previous = await env.DB.prepare(
    `
    SELECT answers FROM document_responses
    WHERE document_id = ? AND user_id = ? AND archived_at IS NULL
    ORDER BY created_at DESC LIMIT 1
    `,
  )
    .bind(body.documentId, body.userId)
    .first<{ answers: string | null }>();

  const before = previous?.answers ? (JSON.parse(previous.answers) as boolean[]) : [];
  const withdrawal =
    body.source === "member" && answers !== null && answers.some((value, index) => before[index] === true && !value);

  const id = crypto.randomUUID();

  await env.DB.prepare(
    `
    INSERT INTO document_responses (
      id, document_id, user_id, answers, signature_name, source, note, recorded_by_user_id, withdrawal, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  )
    .bind(
      id,
      body.documentId,
      body.userId,
      answers === null ? null : JSON.stringify(answers),
      text(body.signatureName, 150),
      body.source,
      text(body.note),
      body.recordedByUserId,
      withdrawal ? 1 : 0,
      new Date().toISOString(),
    )
    .run();

  return json({ id, withdrawal }, 201);
}

export async function archiveResponses(request: Request, env: Env) {
  const body = await readJson<Body>(request);

  if (typeof body.documentId !== "string" || (body.userId !== undefined && typeof body.userId !== "string")) {
    return json({ error: "Invalid data" }, 400);
  }

  const now = new Date().toISOString();

  const statement =
    typeof body.userId === "string"
      ? env.DB.prepare(
          "UPDATE document_responses SET archived_at = ? WHERE document_id = ? AND user_id = ? AND archived_at IS NULL",
        ).bind(now, body.documentId, body.userId)
      : env.DB.prepare(
          "UPDATE document_responses SET archived_at = ? WHERE document_id = ? AND archived_at IS NULL",
        ).bind(now, body.documentId);

  const result = await statement.run();

  return json({ ok: true, archived: result.meta.changes });
}

export async function handleResponse(request: Request, env: Env) {
  const body = await readJson<Body>(request);

  if (typeof body.id !== "string" || typeof body.userId !== "string") {
    return json({ error: "Invalid data" }, 400);
  }

  const result = await env.DB.prepare(
    `
    UPDATE document_responses SET handled_at = ?, handled_by_user_id = ?
    WHERE id = ? AND withdrawal = 1 AND handled_at IS NULL
    `,
  )
    .bind(new Date().toISOString(), body.userId, body.id)
    .run();

  if (result.meta.changes === 0) {
    return json({ error: "Not found" }, 404);
  }

  return json({ ok: true });
}
