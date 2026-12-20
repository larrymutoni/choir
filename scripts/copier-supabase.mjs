import { readFileSync } from "node:fs";

const SLOTS = ["home_hero", "about_main", "choir_director", "activities_main", "contact_banner"];
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function readEnv() {
  const env = {};

  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);

    if (match) {
      env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }

  return env;
}

const env = readEnv();
const args = process.argv.slice(2);
const emailIndex = args.indexOf("--email");
const adminEmail = emailIndex >= 0 ? args[emailIndex + 1] : "";
const force = args.includes("--force");

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY;
const workerUrl = env.DB_PROXY_URL?.replace(/\/$/, "");
const workerSecret = env.DB_PROXY_SECRET;

if (!supabaseUrl || !supabaseKey || !workerUrl || !workerSecret) {
  console.error("Il manque des variables dans .env.local (Supabase ou DB_PROXY).");
  process.exit(1);
}

if (!adminEmail) {
  console.error("Usage : node scripts/copier-supabase.mjs --email ton-adresse");
  process.exit(1);
}

async function supabase(table, query = "select=*") {
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}?${query}`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
  });

  if (!response.ok) {
    throw new Error(`Supabase ${table} : ${response.status} ${await response.text()}`);
  }

  return response.json();
}

async function worker(path, options = {}) {
  const response = await fetch(`${workerUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${workerSecret}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Worker ${path} : ${response.status} ${await response.text()}`);
  }

  return response.json();
}

const { items: existingContent } = await worker("/v1/site-content");

if (existingContent.some((item) => item.key === "supabase_copied_at" && item.value) && !force) {
  console.log("La copie a déjà été faite. Ajoute --force pour la refaire.");
  process.exit(0);
}

const contentItems = [];

console.log("1/3 Images des pages publiques");

const siteImages = await supabase("site_images");

for (const image of siteImages) {
  if (!SLOTS.includes(image.key) || !image.path) {
    continue;
  }

  const download = await fetch(
    `${supabaseUrl}/storage/v1/object/chorale-images/${image.path}`,
    { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } },
  );

  if (!download.ok) {
    console.log(`   ⚠️ ${image.key} : introuvable dans Supabase (${download.status}), ignorée`);
    continue;
  }

  const contentType = download.headers.get("content-type")?.split(";")[0] ?? "";

  if (!IMAGE_TYPES.has(contentType)) {
    console.log(`   ⚠️ ${image.key} : format ${contentType} non accepté, ignorée`);
    continue;
  }

  await worker(`/v1/public-files/site/${image.key}`, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: await download.arrayBuffer(),
  });

  contentItems.push(
    { key: `image_${image.key}_version`, value: image.updated_at ?? new Date().toISOString() },
    { key: `image_${image.key}_alt`, value: image.alt_text ?? "" },
  );

  console.log(`   ✅ ${image.key}`);
}

console.log("2/3 Informations de contact");

const [settings] = await supabase("contact_settings", "select=*&limit=1");
const people = await supabase("contact_people", "select=*&order=position.asc");

if (settings) {
  contentItems.push(
    { key: "contact_email", value: settings.email ?? "" },
    { key: "contact_admin_address", value: settings.admin_address ?? "" },
    { key: "contact_rehearsal_address", value: settings.rehearsal_address ?? "" },
    { key: "contact_accessibility_note", value: settings.accessibility_note ?? "" },
    { key: "contact_show_map", value: settings.show_map === false ? "0" : "1" },
    { key: "contact_map_query", value: settings.map_query ?? "" },
  );
}

contentItems.push({
  key: "contact_people",
  value: JSON.stringify(
    people.map((person) => ({
      name: person.name ?? "",
      role_label: person.role_label ?? "",
      phone: person.phone ?? "",
      is_visible: person.is_visible !== false,
    })),
  ),
});

console.log(`   ✅ ${settings ? "réglages" : "aucun réglage"} et ${people.length} personne(s)`);

console.log("3/3 Prochaines dates");

const { user } = await worker("/v1/users/by-email", {
  method: "POST",
  body: JSON.stringify({ email: adminEmail }),
});

if (!user) {
  throw new Error(`Aucun compte avec l'adresse ${adminEmail}`);
}

const today = new Date().toISOString().slice(0, 10);
const events = await supabase("events", "select=*&is_visible=eq.true&order=event_date.asc");
let copiedEvents = 0;

for (const event of events) {
  if (!event.event_date || String(event.event_date).slice(0, 10) < today) {
    continue;
  }

  const dateOnly = String(event.event_date).length === 10;

  await worker("/v1/calendar-events", {
    method: "POST",
    body: JSON.stringify({
      title: event.title,
      startAt: dateOnly
        ? new Date(`${event.event_date}T00:00:00`).toISOString()
        : new Date(event.event_date).toISOString(),
      endAt: null,
      allDay: dateOnly,
      location: event.location || null,
      notes: event.description || null,
      isPublic: true,
      eventKind: "single",
      createdByUserId: user.id,
    }),
  });

  copiedEvents++;
  console.log(`   ✅ ${event.event_date} ${event.title}`);
}

console.log(`   ${copiedEvents} date(s) à venir copiée(s) sur ${events.length} dans Supabase`);

contentItems.push({ key: "supabase_copied_at", value: new Date().toISOString() });

await worker("/v1/site-content", {
  method: "PUT",
  body: JSON.stringify({ items: contentItems }),
});

console.log("Terminé. Rien n'a été supprimé dans Supabase.");
