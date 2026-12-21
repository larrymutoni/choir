import type { Metadata } from "next";

import { LegalPage } from "@/components/public/LegalPage";
import { contentArrayToMap } from "@/lib/content";
import { PRIVACY_DEFAULTS, parsePrivacyText } from "@/lib/privacy-policy";
import { listSiteContent } from "@/server/content/repository";

export const metadata: Metadata = {
  title: "Vie privée | Chorale Rayon de Soleil Lyon 6",
};

export default async function PrivacyPage() {
  const content = contentArrayToMap(await listSiteContent());
  const field = (key: string) => content[key] || PRIVACY_DEFAULTS[key];

  return (
    <LegalPage
      eyebrow="Données personnelles"
      title="Vie privée"
      details={[
        `Responsable : ${field("privacy_owner")}`,
        `Contact : ${field("privacy_contact_email")}`,
        `Dernière mise à jour : ${field("privacy_visitors_updated_at")}`,
      ]}
      sections={parsePrivacyText(field("privacy_visitors_text"))}
    />
  );
}
