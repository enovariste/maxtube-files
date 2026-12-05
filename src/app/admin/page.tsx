import { redirect } from "next/navigation";
import {
  Shield,
  ShieldAlert,
  Users,
  Crown,
  CalendarDays,
  LogIn,
  Youtube,
} from "lucide-react";
import { getSessionUser, listUsers } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administration — MaxTube",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (!user.isAdmin) {
    redirect("/app");
  }

  const users = listUsers();
  const admins = users.filter((u) => u.isAdmin).length;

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
          <ThemeToggle />
        </div>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{users.length}</p>
            <p className="text-xs text-zinc-400">Comptes utilisateurs</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Crown className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{admins}</p>
            <p className="text-xs text-zinc-400">Administrateurs</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <LogIn className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">
              {users.filter((u) => u.lastLoginAt).length}
            </p>
            <p className="text-xs text-zinc-400">Comptes connectés</p>
          </div>
        </div>
      </div>

      {/* Users table */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/70 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Comptes utilisateurs</h2>
          <span className="text-xs text-zinc-500">
            Mis à jour en temps réel à chaque chargement
          </span>
        </div>

        {users.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-zinc-500">
            Aucun compte pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500 border-b border-zinc-800/70">
                  <th className="px-5 py-3 font-medium">Utilisateur</th>
                  <th className="px-5 py-3 font-medium">E-mail</th>
                  <th className="px-5 py-3 font-medium">Rôle</th>
                  <th className="px-5 py-3 font-medium">Créé le</th>
                  <th className="px-5 py-3 font-medium">Dernière connexion</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/30 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                          {u.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-zinc-100">
                          {u.username}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {u.email || "—"}
                    </td>
                    <td className="px-5 py-3">
                      {u.isAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
                          <Crown className="w-3 h-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs font-medium">
                          <Users className="w-3 h-3" />
                          Utilisateur
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-zinc-400 text-xs">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {formatDate(u.createdAt)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-zinc-400 text-xs">
                      {formatDate(u.lastLoginAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/90 leading-relaxed">
          Le premier compte créé sur cette instance devient automatiquement
          administrateur. Les mots de passe sont stockés sous forme de hash
          scrypt — jamais en clair. Les sessions expirent après 30 jours.
        </p>
      </div>

      <WhatsAppWidget />
    </main>
  );
}
