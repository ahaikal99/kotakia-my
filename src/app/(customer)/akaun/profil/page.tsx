import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { Card } from "@/components/admin/card";
import { PageHeader } from "@/components/customer/ui";
import { PasswordForm, ProfileForm } from "@/components/customer/profile-forms";
import { customerLogout } from "@/lib/customer-auth-actions";
import { getMyProfile } from "@/lib/customer";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const p = await getMyProfile();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Akaun saya" title="Profil" description={`Ahli sejak ${fmtDate(p.createdAt)}`} />
      <ProfileForm initial={{ name: p.name, email: p.email, phone: p.phone ?? "" }} />
      <PasswordForm />
      <Card>
        <form action={customerLogout} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Log keluar</p>
            <p className="text-sm text-muted">Tamatkan sesi pada peranti ini.</p>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
            <LogOut className="size-4" /> Log keluar
          </button>
        </form>
      </Card>
    </div>
  );
}
