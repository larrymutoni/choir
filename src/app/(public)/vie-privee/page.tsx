import type { Metadata } from "next";
import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import { contentArrayToMap } from "@/lib/content";
import { PRIVACY_DEFAULTS, parsePrivacyText } from "@/lib/privacy-policy";
import { listSiteContent } from "@/server/content/repository";

export const metadata: Metadata = {
  title: "Vie privée | Chorale Rayon de Soleil Lyon 6",
};

export default async function PrivacyPage() {
  const content = contentArrayToMap(await listSiteContent());

  const field = (key: string) => content[key] || PRIVACY_DEFAULTS[key];

  const sections = parsePrivacyText(field("privacy_text"));

  return (
    <>
      <Navbar />

      <main className="section-space">
        <div className="page-shell">
          <article className="max-w-3xl">
            <p className="eyebrow">Données personnelles</p>

            <h1 className="editorial-title mt-5 text-5xl leading-tight text-[#1f1f1a] sm:text-6xl">
              Vie privée
            </h1>

            <div className="mt-6 grid gap-1 text-sm text-[#6d6b63]">
              <p>Responsable du traitement : {field("privacy_owner")}</p>
              <p>Contact : {field("privacy_contact_email")}</p>
              <p>Dernière mise à jour : {field("privacy_updated_at")}</p>
            </div>

            {sections.map((section, index) => (
              <section key={index} className="mt-12">
                {section.title && (
                  <h2 className="editorial-title text-2xl text-[#1f1f1a] sm:text-3xl">
                    {section.number}. {section.title}
                  </h2>
                )}

                <div className="mt-4 grid gap-3 text-base leading-8 text-[#6d6b63]">
                  {section.blocks.map((block, blockIndex) =>
                    block.type === "list" ? (
                      <ul key={blockIndex} className="list-disc space-y-1 pl-6">
                        {block.items.map((item, itemIndex) => (
                          <li key={itemIndex}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p key={blockIndex}>{block.text}</p>
                    ),
                  )}
                </div>
              </section>
            ))}
          </article>
        </div>
      </main>

      <Footer />
    </>
  );
}
