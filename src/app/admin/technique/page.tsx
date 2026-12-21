import { TechnicalPage } from "@/components/technical/TechnicalPage";
import { requirePermission } from "@/lib/auth";
import { getMaintenance } from "@/server/maintenance";
import { getTechnicalStats } from "@/server/technical/repository";

export const dynamic = "force-dynamic";

export default async function TechnicalAdminPage() {
  await requirePermission("technical");

  const [stats, maintenance] = await Promise.all([getTechnicalStats(), getMaintenance()]);

  return <TechnicalPage stats={stats} maintenance={maintenance} />;
}
