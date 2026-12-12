import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AccountsClient } from "@/components/settings/accounts-client";

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  const me = await getCurrentUser();
  if (!me || me.role !== "OWNER") {
    return (
      <div className="rounded-2xl border border-[#E6E8F0] bg-white p-6 text-sm text-slate-600 dark:border-[#232838] dark:bg-[#0F121A] dark:text-slate-300">
        Halaman ini hanya untuk Owner.
      </div>
    );
  }

  const users = await prisma.appUser.findMany({
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: { id: true, username: true, displayName: true, role: true, active: true },
  });

  return <AccountsClient meId={me.id} users={users} />;
}
