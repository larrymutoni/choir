import Link from "next/link";
import { Wrench } from "lucide-react";

export function MaintenanceNotice() {
  return (
    <Link
      href="/admin/technique"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-amber-600"
    >
      <Wrench size={15} />
      Maintenance activée
    </Link>
  );
}
