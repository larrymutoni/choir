import { MaintenanceNotice } from "@/components/technical/MaintenanceNotice";
import { MaintenanceScreen } from "@/components/technical/MaintenanceScreen";
import { getCurrentSession } from "@/server/auth/session";
import { canBypassMaintenance, getMaintenance } from "@/server/maintenance";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const maintenance = await getMaintenance();

  if (!maintenance.enabled) {
    return children;
  }

  if (!canBypassMaintenance(await getCurrentSession())) {
    return <MaintenanceScreen message={maintenance.message} />;
  }

  return (
    <>
      {children}
      <MaintenanceNotice />
    </>
  );
}
