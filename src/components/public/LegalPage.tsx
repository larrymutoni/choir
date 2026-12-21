import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import type { PrivacySection } from "@/lib/privacy-policy";

export function LegalPage({
  eyebrow,
  title,
  details,
  sections,
  children,
}: {
  eyebrow: string;
  title: string;
  details: string[];
  sections: PrivacySection[];
  children?: React.ReactNode;
}) {
  return (
    <>
      <Navbar />

      <main className="section-space">
        <div className="page-shell">
          <article className="max-w-3xl">
            <p className="eyebrow">{eyebrow}</p>

            <h1 className="editorial-title mt-5 text-5xl leading-tight text-[#1f1f1a] sm:text-6xl">
              {title}
            </h1>

            <div className="mt-6 grid gap-1 text-sm text-[#6d6b63]">
              {details.map((detail) => (
                <p key={detail}>{detail}</p>
              ))}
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
                      <p key={blockIndex} className="whitespace-pre-line">
                        {block.text}
                      </p>
                    ),
                  )}
                </div>
              </section>
            ))}

            {children}
          </article>
        </div>
      </main>

      <Footer />
    </>
  );
}
