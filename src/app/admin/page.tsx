import { redirect } from "next/navigation";
import { Shield, ShieldAlert, Youtube } from "lucide-react";
import {
  ensureBootstrapAdmin,
  getSessionUser,
  listUsers,
} from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/LogoutButton";
import { AdminUsersBoard } from "@/components/AdminUsersBoard";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administration — MaxTube",
};

export default async function AdminPage() {
  ensureBootstrapAdmin();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (!user.isAdmin) {
    redirect("/app");
  }

  const users = listUsers();

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center shadow-lg shadow-rose-900/40">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Tableau de bord
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Administration MaxTube — {users.length} compte
              {users.length > 1 ? "s" : ""} enregistré
              {users.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/app"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <Youtube className="w-3.5 h-3.5 text-rose-400" />
            Retour à l&apos;app
          </a>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-200">
            {user.username}
          </span>
          <LogoutButton />
          <ThemeToggle />
        </div>
      </header>

      {/* Tableau temps réel : stats + comptes */}
      <AdminUsersBoard initialUsers={users} />

      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/90 leading-relaxed">
          Les comptes administrateurs sont créés via les variables
          d&apos;environnement <code>MAXTUBE_ADMIN_USERNAME</code> et{" "}
          <code>MAXTUBE_ADMIN_PASSWORD</code> — jamais via le formulaire
          public. Les mots de passe sont stockés sous forme de hash
          (scrypt ou bcrypt) et les sessions expirent après 30 jours.
        </p>
      </div>

      <WhatsAppWidget />
    </main>
  );
}
