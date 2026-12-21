import "server-only";

import { listSiteContent } from "@/server/content/repository";

const CHOIR = "Chorale Rayon de Soleil Lyon 6";

type EmailContent = {
  paragraphs: string[];
  code?: string;
  button?: {
    label: string;
    url: string;
  };
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function contactEmail() {
  try {
    const items = await listSiteContent();

    return items.find((item) => item.key === "contact_email")?.value.trim() ?? "";
  } catch {
    return "";
  }
}

function logoUrl() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return host ? `https://${host}/images/logo-chorale.png` : null;
}

export function choirSubject(subject: string) {
  return `${CHOIR} : ${subject}`;
}

export async function renderEmail({ paragraphs, code, button }: EmailContent) {
  const contact = await contactEmail();
  const logo = logoUrl();

  const contactLine = contact
    ? `Si vous n'êtes pas à l'origine de cette demande ou de cette modification, vous pouvez contacter ${contact}.`
    : "Si vous n'êtes pas à l'origine de cette demande ou de cette modification, vous pouvez contacter la chorale.";

  const body = paragraphs
    .map((paragraph) => `<p style="margin:0 0 14px">${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`)
    .join("");

  const html = `
    <div style="background:#f7f5ef;padding:24px 12px;font-family:Arial,sans-serif">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;color:#18181b;font-size:15px;line-height:1.6">
        <div style="text-align:center;margin-bottom:24px">
          <p style="margin:0;font-size:18px;font-weight:700">${CHOIR}</p>
          ${logo ? `<img src="${logo}" alt="" width="72" style="display:block;margin:12px auto 0;height:auto">` : ""}
        </div>
        <p style="margin:0 0 14px">Bonjour cher Choriste,</p>
        ${body}
        ${code ? `<p style="margin:24px 0;font-size:30px;font-weight:700;letter-spacing:6px;text-align:center">${escapeHtml(code)}</p>` : ""}
        ${
          button
            ? `<p style="margin:24px 0;text-align:center"><a href="${escapeHtml(button.url)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${escapeHtml(button.label)}</a></p>`
            : ""
        }
        <p style="margin:28px 0 14px;color:#71717a;font-size:13px">${escapeHtml(contactLine)}</p>
        <p style="margin:0">À bientôt,<br>La chorale ${CHOIR.replace("Chorale ", "")}</p>
      </div>
    </div>
  `;

  const text = [
    CHOIR,
    "",
    "Bonjour cher Choriste,",
    "",
    ...paragraphs.flatMap((paragraph) => [paragraph, ""]),
    ...(code ? [code, ""] : []),
    ...(button ? [`${button.label} : ${button.url}`, ""] : []),
    contactLine,
    "",
    "À bientôt,",
    `La chorale ${CHOIR.replace("Chorale ", "")}`,
  ].join("\n");

  return { html, text };
}
