import { PersistentResourcePlayer } from "@/components/resources/PersistentResourcePlayer";
import { DocumentsPrompt } from "@/components/documents/DocumentsPrompt";

import {
  DashboardShell,
} from "@/components/dashboard/DashboardShell";

import {
  getDashboardNavigation,
} from "@/lib/dashboard-navigation";

import {
  getAccountProfile,
} from "@/server/auth/account";

import {
  requireUser,
} from "@/server/auth/guard";

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session =
    await requireUser();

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
    <PersistentResourcePlayer>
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
      <DocumentsPrompt />
      </DashboardShell>
    </PersistentResourcePlayer>
  );
}
