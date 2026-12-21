"use client";

import { Database, HardDrive, Images, LoaderCircle, Music2, Users, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { showToast } from "@/lib/toast";
import type { Maintenance } from "@/server/maintenance";
import type { TechnicalStats } from "@/server/technical/repository";

const R2_FREE_BYTES = 10 * 1000 ** 3;
const D1_DATABASE_BYTES = 500 * 1000 ** 2;
const MONTHS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];

function formatBytes(bytes: number) {
  const units = ["o", "Ko", "Mo", "Go"];
  let value = bytes;
  let unit = 0;

  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }

  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: unit < 2 ? 0 : 1 })} ${units[unit]}`;
}

function percent(part: number, total: number) {
  return total > 0 ? (part / total) * 100 : 0;
}

function formatPercent(value: number) {
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: value < 10 ? 1 : 0 })} %`;
}

function barColor(value: number) {
  if (value >= 90) {
    return "bg-red-500";
  }

  if (value >= 80) {
    return "bg-amber-500";
  }

  return "bg-emerald-500";
}

function Card({
  title,
  icon: Icon,
  children,
  action,
}: {
  title: string;
  icon: typeof HardDrive;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-950">
          <Icon size={18} className="text-slate-500" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${barColor(value)}`} style={{ width: `${Math.min(value, 100)}%` }} />
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function Source({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-xs text-slate-400">{children}</p>;
}

const DEFAULT_MAINTENANCE_MESSAGE = "Le site est en cours de maintenance. Merci de revenir un peu plus tard.";

function MaintenanceCard({ maintenance }: { maintenance: Maintenance }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState(maintenance.message || DEFAULT_MAINTENANCE_MESSAGE);
  const [saving, setSaving] = useState(false);

  async function save(enabled: boolean) {
    setSaving(true);

    try {
      const response = await fetch("/api/admin/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, message }),
      });
      const result = (await response.json().catch(() => ({}))) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Impossible d’enregistrer.");
      }

      setConfirming(false);
      showToast(enabled ? "Maintenance activée." : "Maintenance désactivée.");
      router.refresh();
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Impossible d’enregistrer.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-950">
          <Wrench size={18} className="text-slate-500" />
          Maintenance
        </h2>
        <button
          type="button"
          role="switch"
          aria-checked={maintenance.enabled}
          aria-label="Fermer le site pour maintenance"
          disabled={saving}
          onClick={() => (maintenance.enabled ? void save(false) : setConfirming(true))}
          className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${
            maintenance.enabled ? "bg-amber-500" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
              maintenance.enabled ? "left-6" : "left-1"
            }`}
          />
        </button>
        <span
          className={`ml-auto rounded-full px-2.5 py-1 text-xs font-semibold ${
            maintenance.enabled ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {maintenance.enabled ? "Site fermé" : "Site ouvert"}
        </span>
      </div>

      {maintenance.enabled && (
        <p className="mt-2 text-sm text-slate-500">{maintenance.message || DEFAULT_MAINTENANCE_MESSAGE}</p>
      )}

      {confirming && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-950">Fermer le site ?</h2>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm text-slate-600">Les membres et les visiteurs verront ce message :</p>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={500}
                rows={3}
                className="w-full resize-none rounded-lg border border-slate-200 p-3 text-base outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={saving}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void save(true)}
                disabled={saving || message.trim().length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {saving && <LoaderCircle size={16} className="animate-spin" />}
                Fermer le site
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function StorageCard({ stats, total }: { stats: TechnicalStats; total: number }) {
  const used = percent(total, R2_FREE_BYTES);
  const bytes = (kind: string) => stats.files.find((group) => group.kind === kind)?.bytes ?? 0;
  const gallery = stats.albums.reduce((sum, album) => sum + album.bytes, 0) + stats.unassigned.bytes;

  const rows = [
    { label: "Audios", value: bytes("audio") },
    { label: "Partitions et paroles", value: bytes("score") },
    { label: "Documents", value: bytes("document") },
    { label: "Galerie", value: gallery },
  ];

  return (
    <Card title="Stockage des fichiers" icon={HardDrive}>
      <div className="flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold text-slate-950">{formatBytes(total)}</p>
        <p className="text-sm text-slate-500">sur 10 Go gratuits · {formatPercent(used)}</p>
      </div>
      <div className="mt-3">
        <Progress value={used} />
      </div>
      <ul className="mt-4 divide-y divide-slate-100">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between py-2 text-sm">
            <span className="text-slate-600">{row.label}</span>
            <span className="font-semibold text-slate-900">{formatBytes(row.value)}</span>
          </li>
        ))}
      </ul>
      <Source>Calculé par le site. Les photos de profil ne sont pas comptées.</Source>
    </Card>
  );
}

function DatabaseCard({ bytes }: { bytes: number | null }) {
  const used = bytes === null ? 0 : percent(bytes, D1_DATABASE_BYTES);

  return (
    <Card title="Base de données" icon={Database}>
      {bytes === null ? (
        <p className="text-sm text-slate-500">Taille indisponible.</p>
      ) : (
        <>
          <div className="flex items-end justify-between gap-3">
            <p className="text-2xl font-semibold text-slate-950">{formatBytes(bytes)}</p>
            <p className="text-sm text-slate-500">sur 500 Mo · {formatPercent(used)}</p>
          </div>
          <div className="mt-3">
            <Progress value={used} />
          </div>
        </>
      )}
      <Source>Donnée Cloudflare D1.</Source>
    </Card>
  );
}

function RepertoireCard({ stats, total }: { stats: TechnicalStats; total: number }) {
  const [tab, setTab] = useState<"audio" | "score">("audio");
  const group = stats.files.find((item) => item.kind === tab) ?? { files: 0, bytes: 0 };

  return (
    <Card
      title="Répertoire"
      icon={Music2}
      action={
        <div className="flex rounded-lg bg-slate-100 p-1">
          {(["audio", "score"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              {key === "audio" ? "Audios" : "Partitions"}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        <Figure label="Espace" value={formatBytes(group.bytes)} />
        <Figure label="Fichiers" value={group.files.toLocaleString("fr-FR")} />
        <Figure label="Part du total" value={formatPercent(percent(group.bytes, total))} />
      </div>
    </Card>
  );
}

function GalleryCard({ stats, total }: { stats: TechnicalStats; total: number }) {
  const [selected, setSelected] = useState("all");

  const all = {
    files: stats.albums.reduce((sum, album) => sum + album.files, 0) + stats.unassigned.files,
    bytes: stats.albums.reduce((sum, album) => sum + album.bytes, 0) + stats.unassigned.bytes,
  };

  const current =
    selected === "all"
      ? all
      : selected === "unassigned"
        ? stats.unassigned
        : (stats.albums.find((album) => album.id === selected) ?? { files: 0, bytes: 0 });

  return (
    <Card
      title="Galerie"
      icon={Images}
      action={
        <select
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          className="h-9 max-w-[220px] rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="all">Tous les albums</option>
          {stats.albums.map((album) => (
            <option key={album.id} value={album.id}>
              {album.title}
            </option>
          ))}
          {stats.unassigned.files > 0 && <option value="unassigned">Médias à classer</option>}
        </select>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        <Figure label="Espace" value={formatBytes(current.bytes)} />
        <Figure label="Photos et vidéos" value={current.files.toLocaleString("fr-FR")} />
        <Figure label="Part du total" value={formatPercent(percent(current.bytes, total))} />
      </div>
    </Card>
  );
}

function LoginsCard({ stats }: { stats: TechnicalStats }) {
  const months = MONTHS.map((label, index) => {
    const row = stats.logins.find((item) => Number(item.month) === index + 1);

    return { label, logins: row?.logins ?? 0, users: row?.users ?? 0 };
  });

  const now = new Date();
  const currentMonth = now.getFullYear() === stats.year ? now.getMonth() : 11;
  const first = months.findIndex((month) => month.logins > 0);
  const total = months.reduce((sum, month) => sum + month.logins, 0);
  const counted = first === -1 ? 0 : currentMonth - first + 1;
  const max = Math.max(1, ...months.map((month) => month.logins));

  return (
    <Card title={`Connexions ${stats.year}`} icon={Users}>
      <div className="grid grid-cols-3 gap-2">
        <Figure label="Ce mois-ci" value={months[currentMonth].logins.toLocaleString("fr-FR")} />
        <Figure
          label="Moyenne par mois"
          value={counted > 0 ? Math.round(total / counted).toLocaleString("fr-FR") : "0"}
        />
        <Figure label="Total de l’année" value={total.toLocaleString("fr-FR")} />
      </div>

      <div className="mt-5 flex h-44 items-end gap-1.5 sm:gap-2">
        {months.map((month) => (
          <div key={month.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              <div
                className="w-1/2 rounded-t bg-slate-800"
                style={{ height: `${(month.logins / max) * 100}%` }}
                title={`${month.logins} connexions`}
              />
              <div
                className="w-1/2 rounded-t bg-sky-300"
                style={{ height: `${(month.users / max) * 100}%` }}
                title={`${month.users} membres`}
              />
            </div>
            <span className="text-[10px] text-slate-500 sm:hidden">{month.label[0]}</span>
            <span className="hidden truncate text-[10px] text-slate-500 sm:inline">{month.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-800" />
          Connexions
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-300" />
          Membres différents
        </span>
      </div>
      <Source>Calculé par le site depuis le début de l’enregistrement.</Source>
    </Card>
  );
}

export function TechnicalPage({ stats, maintenance }: { stats: TechnicalStats; maintenance: Maintenance }) {
  const total =
    stats.files.reduce((sum, group) => sum + group.bytes, 0) +
    stats.albums.reduce((sum, album) => sum + album.bytes, 0) +
    stats.unassigned.bytes;

  return (
    <main className="space-y-4 pb-10">
      <MaintenanceCard maintenance={maintenance} />
      <div className="grid gap-4 lg:grid-cols-2">
        <StorageCard stats={stats} total={total} />
        <DatabaseCard bytes={stats.databaseBytes} />
        <RepertoireCard stats={stats} total={total} />
        <GalleryCard stats={stats} total={total} />
      </div>
      <LoginsCard stats={stats} />
      <p className="text-xs text-slate-400">
        Mis à jour le{" "}
        {new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }).format(
          new Date(stats.measuredAt),
        )}
      </p>
    </main>
  );
}
