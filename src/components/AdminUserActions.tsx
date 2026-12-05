"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  KeyRound,
  Ban,
  UserCheck,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface AdminUserActionsProps {
  userId: string;
  username: string;
  isBlocked: boolean;
  isAdmin: boolean;
}

type Modal = "password" | "delete" | null;

export function AdminUserActions({
  userId,
  username,
  isBlocked,
  isAdmin,
}: AdminUserActionsProps) {
  const [modal, setModal] = useState<Modal>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const closeModal = () => {
    if (loading) return;
    setModal(null);
    setMessage(null);
    setPassword("");
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setMessage({
        type: "error",
        text: "Le mot de passe doit contenir au moins 6 caractères.",
      });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Échec de la modification.",
        });
        return;
      }
      setMessage({
        type: "success",
        text: `Mot de passe de « ${username} » modifié.`,
      });
      setPassword("");
      setTimeout(closeModal, 1400);
    } catch {
      setMessage({ type: "error", text: "Erreur réseau." });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async () => {
    setToggling(true);
    try {
      await fetch(`/api/admin/users/${userId}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: !isBlocked }),
      });
      // Le polling temps réel du dashboard rafraîchit la liste
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Échec de la suppression.",
        });
        return;
      }
      // Le polling temps réel du dashboard retire l'utilisateur de la liste
    } catch {
      setMessage({ type: "error", text: "Erreur réseau." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      {/* Mot de passe */}
      <button
        type="button"
        onClick={() => {
          setModal("password");
          setMessage(null);
          setPassword("");
        }}
        title={`Modifier le mot de passe de ${username}`}
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-800 hover:bg-amber-500/20 hover:text-amber-300 text-zinc-400 transition-colors cursor-pointer"
      >
        <KeyRound className="w-4 h-4" />
      </button>

      {/* Bloquer / Débloquer — jamais pour un admin */}
      {!isAdmin && (
        <button
          type="button"
          onClick={handleToggleBlock}
          disabled={toggling}
          title={isBlocked ? `Débloquer ${username}` : `Bloquer ${username}`}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${isBlocked
            ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
            : "bg-zinc-800 text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
            }`}
        >
          {toggling ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isBlocked ? (
            <UserCheck className="w-4 h-4" />
          ) : (
            <Ban className="w-4 h-4" />
          )}
        </button>
      )}

      {/* Supprimer — jamais pour un admin */}
      {!isAdmin && (
        <button
          type="button"
          onClick={() => {
            setModal("delete");
            setMessage(null);
          }}
          title={`Supprimer le compte ${username}`}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-800 text-zinc-400 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      {/* Modale mot de passe */}
      {modal === "password" && (
        <ModalShell title={`Mot de passe — ${username}`} onClose={closeModal}>
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Nouveau mot de passe (6+ caractères)"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
            <ModalMessage message={message} />
            <SubmitButton loading={loading} label="Enregistrer" />
          </form>
        </ModalShell>
      )}

      {/* Modale suppression */}
      {modal === "delete" && (
        <ModalShell
          title={`Supprimer « ${username} » ?`}
          onClose={closeModal}
        >
          <p className="text-sm text-zinc-400 leading-relaxed">
            Cette action est irréversible : le compte et son historique de
            session seront définitivement supprimés.
          </p>
          <ModalMessage message={message} />
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={closeModal}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Supprimer
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalMessage({
  message,
}: {
  message: { type: "success" | "error"; text: string } | null;
}) {
  if (!message) return null;
  return (
    <p
      className={`text-xs flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 border ${message.type === "success"
        ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
        : "text-red-300 bg-red-500/10 border-red-500/30"
        }`}
    >
      {message.type === "success" ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      )}
      {message.text}
    </p>
  );
}

function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-sm font-semibold text-zinc-950 transition-all disabled:opacity-60 cursor-pointer"
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {label}
    </button>
  );
}
