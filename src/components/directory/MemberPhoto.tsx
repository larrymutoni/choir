"use client";

import { Camera, LoaderCircle, Trash2 } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";

import { MAX_PICKED_PHOTO_SIZE, resizePhoto } from "@/lib/resize-image";
import { showToast } from "@/lib/toast";

const iconButton =
  "flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50";

export function MemberPhoto({
  userId,
  initials,
  canEdit,
}: {
  userId: string;
  initials: string;
  canEdit: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const path = `/api/member/members/avatar/${encodeURIComponent(userId)}`;

  async function send(method: "POST" | "DELETE", body?: FormData) {
    setBusy(true);

    try {
      const response = await fetch(path, { method, body });
      const result = (await response.json().catch(() => ({}))) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Impossible d’enregistrer la photo.");
      }

      setLoaded(false);
      setVersion(Date.now());
      showToast(method === "POST" ? "Photo enregistrée." : "Photo supprimée.");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Impossible d’enregistrer la photo.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    if (file.size > MAX_PICKED_PHOTO_SIZE) {
      showToast("La photo ne doit pas dépasser 20 Mo.", "error");
      return;
    }

    setBusy(true);

    const body = new FormData();

    body.set("file", await resizePhoto(file));
    void send("POST", body);
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-base font-semibold text-white">
        <span>{initials}</span>
        <img
          key={version}
          src={version ? `${path}?v=${version}` : path}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover ${loaded ? "" : "hidden"}`}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
        />
      </div>

      {canEdit && (
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className={iconButton}
            aria-label="Changer la photo"
            title="Changer la photo"
          >
            {busy ? <LoaderCircle size={13} className="animate-spin" /> : <Camera size={13} />}
          </button>
          {loaded && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void send("DELETE")}
              className={`${iconButton} text-red-600`}
              aria-label="Supprimer la photo"
              title="Supprimer la photo"
            >
              <Trash2 size={13} />
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => void upload(event)}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}
