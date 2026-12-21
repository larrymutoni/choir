import {
  DashboardShell,
} from "@/components/dashboard/DashboardShell";

import {
  getDashboardNavigation,
} from "@/lib/dashboard-navigation";

import {
  requireAdmin,
} from "@/lib/auth";

import {
  getAccountProfile,
} from "@/server/auth/account";

import { MaintenanceNotice } from "@/components/technical/MaintenanceNotice";
import { MaintenanceScreen } from "@/components/technical/MaintenanceScreen";
import { canBypassMaintenance, getMaintenance } from "@/server/maintenance";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session =
    await requireAdmin();

  const maintenance =
    await getMaintenance();

  if (
    maintenance.enabled &&
    !canBypassMaintenance(session)
  ) {
    return (
      <MaintenanceScreen
        message={maintenance.message}
      />
    );
  }

  const profile =
    await getAccountProfile(
      session.email,
    );

  const links =
    getDashboardNavigation(
      session.role,
      session.permissions,
    );

  return (
    <DashboardShell
      links={links}
      user={{
        firstname:
          profile?.firstname ??
          session.firstname,

        lastname:
          profile?.lastname ??
          session.lastname,

        email:
          profile?.email ??
          session.email,

        role:
          profile?.role ??
          session.role,

        avatarKey:
          profile?.avatarKey ??
          null,
      }}
    >
      {children}
      {maintenance.enabled && <MaintenanceNotice />}
    </DashboardShell>
  );
}
