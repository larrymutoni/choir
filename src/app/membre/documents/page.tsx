import { DocumentsPage } from "@/components/documents/DocumentsPage";
import { requireUser } from "@/server/auth/guard";

export default async function MemberDocumentsPage() {
  await requireUser();

  return <DocumentsPage />;
}
