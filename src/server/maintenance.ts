import "server-only";

import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";

import { hasRolePermission } from "@/lib/permissions";
import { listSiteContent, updateSiteContent } from "@/server/content/repository";

export type Maintenance = {
  enabled: boolean;
  message: string;
};

export async function getMaintenance(): Promise<Maintenance> {
  await connection();

  try {
    const items = await listSiteContent();
    const value = (key: string) => items.find((item) => item.key === key)?.value ?? "";

    return {
      enabled: value("maintenance_enabled") === "1",
      message: value("maintenance_message"),
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Maintenance state:", error);

    return { enabled: false, message: "" };
  }
}

export function canBypassMaintenance(session: Parameters<typeof hasRolePermission>[0] | null) {
  return session !== null && hasRolePermission(session, "technical");
}

export function saveMaintenance(input: Maintenance) {
  return updateSiteContent([
    { key: "maintenance_enabled", value: input.enabled ? "1" : "0" },
    { key: "maintenance_message", value: input.message.trim() },
  ]);
}
