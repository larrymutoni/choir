import "server-only";

import { dbRequest } from "@/server/db/client";

export type TechnicalStats = {
  year: number;
  databaseBytes: number | null;
  files: { kind: "audio" | "score" | "document"; files: number; bytes: number }[];
  albums: { id: string; title: string; files: number; bytes: number }[];
  unassigned: { files: number; bytes: number };
  logins: { month: string; logins: number; users: number }[];
  measuredAt: string;
};

export function getTechnicalStats() {
  return dbRequest<TechnicalStats>("/v1/technical/stats", { method: "GET", cache: "no-store" });
}
