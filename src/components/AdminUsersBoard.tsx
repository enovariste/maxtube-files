"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Crown,
  LogIn,
  Ban,
  CalendarDays,
  Radio,
} from "lucide-react";
import { AdminUserActions } from "@/components/AdminUserActions";
import type { PublicUser } from "@/lib/auth";

const POLL_INTERVAL_MS = 4000;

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

function AccountsTable({
  title,
  subtitle,
  users,
  emptyText,
}: {
  title: string;
  subtitle: string;
  users: PublicUser[];
  emptyText: string;
}) {
  return (
    <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-800/70">
        <h2 className="text-sm font-bold text-white">{title}</h2>
        <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>
      </div>

      {users.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-zinc-500">
          {emptyText}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 border-b border-zinc-800/70">
                <th className="px-5 py-3 font-medium">Utilisateur</th>
                <th className="px-5 py-3 font-medium">E-mail</th>
                <th className="px-5 py-3 font-medium">Statut</th>
                <th className="px-5 py-3 font-medium">Créé le</th>
                <th className="px-5 py-3 font-medium">Dernière connexion</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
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
                  <td className="px-5 py-3 text-zinc-400">{u.email || "—"}</td>
                  <td className="px-5 py-3">
                    {u.isBlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
                        <Ban className="w-3 h-3" />
                        Bloqué
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                        Actif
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
                  <td className="px-5 py-3 text-right">
                    <AdminUserActions
                      userId={u.id}
                      username={u.username}
                      isBlocked={u.isBlocked}
                      isAdmin={u.isAdmin}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminUsersBoard({
  initialUsers,
}: {
  initialUsers: PublicUser[];
}) {
  const [users, setUsers] = useState<PublicUser[]>(initialUsers);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let stopped = false;

    const poll = async () => {
      try {
        const res = await fetch("/api/admin/users", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { users?: PublicUser[] };
        if (!stopped && Array.isArray(data.users)) {
          setUsers(data.users);
          setLive(true);
        }
      } catch {
        if (!stopped) setLive(false);
      }
    };

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, []);

  const admins = users.filter((u) => u.isAdmin);
  const clients = users.filter((u) => !u.isAdmin);
  const connectedCount = users.filter((u) => u.lastLoginAt).length;
  const blockedCount = users.filter((u) => u.isBlocked).length;

  return (
    <>
      {/* Indicateur temps réel */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
          <Radio
            className={`w-3.5 h-3.5 ${live ? "text-emerald-400 animate-pulse" : "text-zinc-600"}`}
          />
          {live
            ? "Synchronisation automatique active (4s)"
            : "Hors ligne — nouvelle tentative…"}
        </div>
        <span className="text-xs text-zinc-500">
          {users.length} compte{users.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{users.length}</p>
            <p className="text-xs text-zinc-400">Comptes au total</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Crown className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{admins.length}</p>
            <p className="text-xs text-zinc-400">Administrateurs</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <LogIn className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{connectedCount}</p>
            <p className="text-xs text-zinc-400">Comptes connectés</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
            <Ban className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{blockedCount}</p>
            <p className="text-xs text-zinc-400">Comptes bloqués</p>
          </div>
        </div>
      </div>

      {/* Comptes administrateurs */}
      <AccountsTable
        title="Comptes administrateurs"
        subtitle="Provisionnés via variables d'environnement — protégé : impossible à bloquer ou supprimer."
        users={admins}
        emptyText="Aucun compte administrateur. Définissez MAXTUBE_ADMIN_USERNAME et MAXTUBE_ADMIN_PASSWORD."
      />

      {/* Comptes clients */}
      <AccountsTable
        title="Comptes clients"
        subtitle="Inscrits via /register — bloquables et supprimables par l'administrateur."
        users={clients}
        emptyText="Aucun compte client pour le moment."
      />
    </>
  );
}
