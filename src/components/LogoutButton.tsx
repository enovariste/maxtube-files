"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton({ withLabel = false }: { withLabel?: boolean }) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      title="Se déconnecter"
      className={`inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer ${
        withLabel ? "px-3.5 py-2 text-xs font-medium" : "w-9 h-9 justify-center"
      }`}
    >
      <LogOut className="w-4 h-4" />
      {withLabel && "Déconnexion"}
    </button>
  );
}
