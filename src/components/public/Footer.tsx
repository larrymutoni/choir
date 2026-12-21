import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { PUBLIC_NAV_ITEMS } from "@/lib/constants";
import { contentArrayToMap } from "@/lib/content";
import { readContact } from "@/lib/contact";
import { listSiteContent } from "@/server/content/repository";

export async function Footer() {
  const contact = readContact(contentArrayToMap(await listSiteContent()));

  const email = contact.email || "rayondesoleillyon6@gmail.com";
  const address = contact.rehearsal_address || "37 rue Bossuet, 69006 Lyon";
  const phone =
    contact.contact_people.find((person) => person.is_visible && person.phone)?.phone ?? "";

  return (
    <footer className="mt-14 bg-[#1f1f1a] text-white">
      <div className="page-shell grid gap-10 py-10 md:grid-cols-[1.1fr_0.8fr_1.1fr]">
        <div>
          <img
            src="/images/logo-chorale.png"
            alt="Chorale Rayon de Soleil Lyon 6"
            className="h-auto w-[135px] object-contain brightness-110"
          />

          <p className="mt-5 max-w-md text-sm leading-7 text-white/68">
            Une chorale conviviale à Lyon 6, autour du plaisir de chanter
            ensemble et de partager un répertoire varié.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white/42">
            Navigation
          </h3>

          <div className="mt-4 grid gap-2">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-white/70 transition hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white/42">
            Infos pratiques
          </h3>

          <div className="mt-4 grid gap-3 text-sm text-white/70">
            <p className="flex gap-3">
              <MapPin size={17} className="mt-0.5 text-[#d8bf7a]" />
              {address}
            </p>

            <p className="flex gap-3">
              <Mail size={17} className="mt-0.5 text-[#d8bf7a]" />
              {email}
            </p>

            {phone && (
              <p className="flex gap-3">
                <Phone size={17} className="mt-0.5 text-[#d8bf7a]" />
                {phone}
              </p>
            )}

            <p className="text-white/55">
              Cours collectifs hebdomadaires le mardi.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-3 py-4 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 Chorale Rayon de Soleil Lyon 6.{" "}
            <Link
              href="/vie-privee"
              className="font-semibold text-[#d8bf7a] underline decoration-[#d8bf7a]/40 underline-offset-4 transition hover:decoration-[#d8bf7a]"
            >
              Vie privée
            </Link>
            {" · "}
            <Link
              href="/mentions-legales"
              className="font-semibold text-[#d8bf7a] underline decoration-[#d8bf7a]/40 underline-offset-4 transition hover:decoration-[#d8bf7a]"
            >
              Mentions légales
            </Link>
          </p>

          <a
            href="mailto:larrycarnot@gmail.com"
            className="inline-flex w-fit rounded-full border border-white/10 px-3 py-1.5 text-white/70 transition hover:bg-white hover:text-[#1f1f1a]"
          >
            Site développé par Larry
          </a>
        </div>
      </div>
    </footer>
  );
}