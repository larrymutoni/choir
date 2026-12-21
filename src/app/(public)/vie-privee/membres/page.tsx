import type { Metadata } from "next";

import { LegalPage } from "@/components/public/LegalPage";
import { contentArrayToMap } from "@/lib/content";
import { PRIVACY_DEFAULTS, parsePrivacyText } from "@/lib/privacy-policy";
import { listSiteContent } from "@/server/content/repository";

export const metadata: Metadata = {
  title: "Vie privée des membres | Chorale Rayon de Soleil Lyon 6",
  robots: { index: false, follow: false },
};

export default async function MembersPrivacyPage() {
  const content = contentArrayToMap(await listSiteContent());
  const field = (key: string) => content[key] || PRIVACY_DEFAULTS[key];

  return (
    <LegalPage
      eyebrow="Espace membre"
      title="Vie privée des membres"
      details={[
        `Responsable : ${field("privacy_owner")}`,
        `Contact : ${field("privacy_contact_email")}`,
        `Dernière mise à jour : ${field("privacy_members_updated_at")}`,
      ]}
      sections={parsePrivacyText(field("privacy_members_text"))}
    />
  );
}
