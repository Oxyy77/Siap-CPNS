import { redirect } from "next/navigation";
import { ProfilFormClient } from "@/components/ProfilFormClient";
import { getCurrentUserWithProfile } from "@/lib/auth";

export const metadata = {
  title: "Profil Kelayakan & Privasi",
};

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const auth = await getCurrentUserWithProfile();
  if (!auth) redirect("/login?next=/profil");

  return (
    <div className="max-w-[960px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-hairline">
        <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
          Akun &amp; Kepatuhan UU PDP
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
          Profil{" "}
          <span className="font-serif italic font-normal text-pine">
            Kelayakan Pelamar
          </span>
        </h1>
      </div>

      <ProfilFormClient user={auth.user} profile={auth.profile} />
    </div>
  );
}

