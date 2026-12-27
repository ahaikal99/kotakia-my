import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, ShieldCheck, Ticket, UserCog } from "lucide-react";
import { PageHeader } from "@/components/admin/card";
import { ChangePasswordForm, ProfileForm, SessionsList } from "@/components/admin/account-forms";
import { SettingsForm } from "@/components/admin/settings-form";
import { getMyProfile, listMySessions } from "@/lib/admin-users";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Tetapan · Ecard Kotakia" };

const TABS = [
  { key: "akaun", label: "Akaun Saya", icon: UserCog },
  { key: "keselamatan", label: "Keselamatan", icon: ShieldCheck },
  { key: "perniagaan", label: "Perniagaan", icon: Building2 },
  { key: "kad", label: "Kad & Pesanan", icon: Ticket },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function SettingsPage({ searchParams }: PageProps<"/admin/tetapan">) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader eyebrow="Sistem" title="Tetapan" description="Akaun anda, keselamatan dan tetapan perniagaan Kotakia." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <SettingsView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SettingsView({ searchParams }: { searchParams: PageProps<"/admin/tetapan">["searchParams"] }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === raw) ? (raw as Tab) : "akaun";

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Bahagian tetapan" className="flex gap-1 overflow-x-auto lg:flex-col">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Link
              key={t.key}
              href={`/admin/tetapan?tab=${t.key}`}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm transition ${
                active ? "bg-ink font-medium text-white" : "text-muted hover:bg-white hover:text-ink"
              }`}
            >
              <t.icon className={`size-4 ${active ? "text-gold-400" : ""}`} />
              {t.label}
            </Link>
          );
        })}
      </nav>
      <div className="min-w-0 space-y-6">
        <TabContent tab={tab} />
      </div>
    </div>
  );
}

async function TabContent({ tab }: { tab: Tab }) {
  if (tab === "akaun") {
    const profile = await getMyProfile();
    return <ProfileForm profile={profile} />;
  }
  if (tab === "keselamatan") {
    const sessions = await listMySessions();
    return (
      <>
        <ChangePasswordForm />
        <SessionsList sessions={sessions} />
      </>
    );
  }
  const settings = await getSettings();
  if (tab === "perniagaan") {
    return (
      <SettingsForm
        settingsKey="perniagaan"
        initial={settings.perniagaan}
        title="Maklumat Perniagaan"
        description="Dipaparkan kepada pelanggan pada invois, emel dan halaman hubungi."
      />
    );
  }
  return (
    <>
      <SettingsForm
        settingsKey="kad"
        initial={settings.kad}
        title="Kad Jemputan"
        description="Nilai lalai untuk setiap kad baharu yang dibeli pelanggan."
      />
      <SettingsForm
        settingsKey="pesanan"
        initial={settings.pesanan}
        title="Pesanan & Invois"
        description="Format nombor pesanan, cukai dan notifikasi kepada pentadbir."
      />
    </>
  );
}
