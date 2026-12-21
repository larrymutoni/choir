import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/public/LegalPage";
import { contentArrayToMap } from "@/lib/content";
import { PRIVACY_DEFAULTS, type PrivacySection } from "@/lib/privacy-policy";
import { listSiteContent } from "@/server/content/repository";

export const metadata: Metadata = {
  title: "Mentions légales | Chorale Rayon de Soleil Lyon 6",
};

export default async function LegalNoticePage() {
  const content = contentArrayToMap(await listSiteContent());
  const field = (key: string) => (content[key] ?? PRIVACY_DEFAULTS[key] ?? "").trim();

  const publisher = [
    field("privacy_owner"),
    field("legal_address") && `Adresse : ${field("legal_address")}`,
    field("legal_rna") && `Numéro RNA : ${field("legal_rna")}`,
    field("privacy_contact_email") && `Contact : ${field("privacy_contact_email")}`,
  ].filter(Boolean) as string[];

  const blocks: Omit<PrivacySection, "number">[] = [
    { title: "Éditeur du site", blocks: [{ type: "paragraph", text: publisher.join("\n") }] },
  ];

  if (field("legal_director")) {
    blocks.push({
      title: "Responsable de la publication",
      blocks: [{ type: "paragraph", text: field("legal_director") }],
    });
  }

  if (field("legal_host")) {
    blocks.push({ title: "Hébergement", blocks: [{ type: "paragraph", text: field("legal_host") }] });
  }

  blocks.push({
    title: "Stockage des données",
    blocks: [{ type: "paragraph", text: "Les données et les fichiers du site sont stockés chez Cloudflare, Inc." }],
  });

  return (
    <LegalPage
      eyebrow="Informations"
      title="Mentions légales"
      details={[]}
      sections={blocks.map((block, index) => ({ ...block, number: index + 1 }))}
    >
      <section className="mt-12">
        <h2 className="editorial-title text-2xl text-[#1f1f1a] sm:text-3xl">
          {blocks.length + 1}. Données personnelles
        </h2>
        <p className="mt-4 text-base leading-8 text-[#6d6b63]">
          Voir la page{" "}
          <Link
            href="/vie-privee"
            className="font-semibold text-[#687a5e] underline decoration-[#687a5e]/40 underline-offset-4"
          >
            Vie privée
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  );
}
