"use client";

import { Eye, Pencil } from "lucide-react";
import { useState } from "react";

import { parsePrivacyText } from "@/lib/privacy-policy";

export function DocumentTextField({
  label,
  value,
  rows,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  onChange: (value: string) => void;
}) {
  const [preview, setPreview] = useState(false);

  const tab = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
      active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
    }`;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        <div className="flex rounded-lg bg-slate-100 p-1">
          <button type="button" onClick={() => setPreview(false)} className={tab(!preview)}>
            <Pencil size={13} />
            Écrire
          </button>
          <button type="button" onClick={() => setPreview(true)} className={tab(preview)}>
            <Eye size={13} />
            Aperçu
          </button>
        </div>
      </div>

      {preview ? (
        <div className="max-h-[640px] space-y-6 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5">
          {parsePrivacyText(value).map((section, index) => (
            <section key={index}>
              {section.title && (
                <h3 className="mb-2 text-base font-semibold text-slate-900">
                  {section.number}. {section.title}
                </h3>
              )}
              <div className="space-y-2 text-sm leading-6 text-slate-600">
                {section.blocks.map((block, blockIndex) =>
                  block.type === "list" ? (
                    <ul key={blockIndex} className="list-disc space-y-1 pl-5">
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
        </div>
      ) : (
        <>
          <textarea
            rows={rows ?? 20}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Titre : ## au début de la ligne · Liste : - au début de la ligne · Ligne vide : nouveau paragraphe
          </p>
        </>
      )}
      <p className="mt-1.5 text-xs text-slate-500">La date de mise à jour change toute seule à l’enregistrement.</p>
    </div>
  );
}
