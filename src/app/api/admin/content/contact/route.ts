import { NextResponse } from "next/server";
import { z } from "zod";

import { requirePermission } from "@/lib/auth";
import { contactToContentItems } from "@/lib/contact";
import { updateSiteContent } from "@/server/content/repository";

const personSchema = z.object({
  name: z.string().trim(),
  role_label: z.string().trim(),
  phone: z.string().trim(),
  is_visible: z.boolean(),
});

const contentItemSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
});

const schema = z.object({
  content_items: z.array(contentItemSchema).default([]),
  email: z.string().email().or(z.literal("")),
  admin_address: z.string(),
  rehearsal_address: z.string(),
  accessibility_note: z.string(),
  show_map: z.boolean(),
  map_query: z.string(),
  contact_people: z.array(personSchema),
});

export async function PUT(request: Request) {
  await requirePermission("content");

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Données invalides." },
      { status: 400 },
    );
  }

  const { content_items, ...contact } = parsed.data;

  try {
    await updateSiteContent([
      ...content_items,
      ...contactToContentItems(contact),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact update failed:", error);

    return NextResponse.json(
      { message: "Impossible d’enregistrer les informations de contact." },
      { status: 500 },
    );
  }
}
