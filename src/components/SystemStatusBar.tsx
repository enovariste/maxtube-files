"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  HardDrive,
  RefreshCw,
  Check,
  Pencil,
} from "lucide-react";
import { formatBytes } from "@/lib/formatters";
import type { SystemCapabilities } from "@/lib/binaries";

interface SystemStatusBarProps {
  capabilities: SystemCapabilities | null;
  loading: boolean;
  outputDir: string;
  onChangeOutputDir: (dir: string) => void;
  onRefresh: () => void;
}

export function SystemStatusBar({
  capabilities,
  loading,
  outputDir,
  onChangeOutputDir,
  onRefresh,
}: SystemStatusBarProps) {
  const [editingDir, setEditingDir] = useState(false);
  const [draftDir, setDraftDir] = useState(outputDir);
  const [opening, setOpening] = useState(false);

  const effectiveDir = outputDir || capabilities?.defaultDownloadDir || "";

  const handleSaveDir = () => {
    const trimmed = draftDir.trim();
    onChangeOutputDir(trimmed);
    setEditingDir(false);
  };

  const handleOpenFolder = async () => {
    setOpening(true);
    try {
      await fetch("/api/system/open-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dirPath: effectiveDir }),
      });
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${capabilities?.ytdlp.available
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                : "bg-red-500/10 text-red-300 border-red-500/30"
              }`}
          >
            {capabilities?.ytdlp.available ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            yt-dlp {capabilities?.ytdlp.version ? `v${capabilities.ytdlp.version}` : "indisponible"}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${capabilities?.ffmpeg.available
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                : "bg-amber-500/10 text-amber-300 border-amber-500/30"
              }`}
          >
            {capabilities?.ffmpeg.available ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            FFmpeg {capabilities?.ffmpeg.available ? "prêt (4K/8K & Audio)" : "absent"}
          </span>

          {capabilities?.diskFreeBytes !== null && capabilities?.diskFreeBytes !== undefined && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-800/80 text-zinc-300 border border-zinc-700/70">
              <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
              {formatBytes(capabilities.diskFreeBytes)} libres
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Actualiser
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FolderOpen className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-xs text-zinc-400 shrink-0">Dossier local :</span>
          {editingDir ? (
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <input
                type="text"
                value={draftDir}
                onChange={(e) => setDraftDir(e.target.value)}
                placeholder={capabilities?.defaultDownloadDir || "C:\\Users\\...\\Downloads\\MaxTube"}
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-100 font-mono focus:outline-none focus:border-rose-500"
              />
              <button
                type="button"
                onClick={handleSaveDir}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Valider
              </button>
            </div>
          ) : (
            <span
              className="text-xs font-mono text-zinc-200 truncate"
              title={effectiveDir}
              suppressHydrationWarning
            >
              {effectiveDir || "Chargement..."}
            </span>
          )}
        </div>

        {!editingDir && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftDir(effectiveDir);
                setEditingDir(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              Changer
            </button>
            <button
              type="button"
              onClick={handleOpenFolder}
              disabled={opening || !effectiveDir}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <FolderOpen className="w-3.5 h-3.5 text-rose-400" />
              Ouvrir
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

