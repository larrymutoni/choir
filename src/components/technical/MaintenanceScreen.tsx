import Image from "next/image";
import Link from "next/link";
import { Wrench } from "lucide-react";

export function MaintenanceScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f5ef] px-5 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <Image
          src="/images/logo-chorale.png"
          alt="Chorale Rayon de Soleil Lyon 6"
          width={96}
          height={96}
          className="mx-auto h-20 w-auto"
        />
        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Wrench size={22} />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-950">Site en maintenance</h1>
        <p className="mt-3 whitespace-pre-line text-base leading-7 text-slate-600">
          {message || "Le site est en cours de maintenance. Merci de revenir un peu plus tard."}
        </p>
        <Link href="/connexion" className="mt-6 inline-block text-sm font-semibold text-slate-500 hover:text-slate-800">
          Connexion
        </Link>
      </div>
    </main>
  );
}
