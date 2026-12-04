"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  AudioLines,
  CheckCircle2,
  Download,
  FolderOpen,
  Loader2,
  Music,
  RotateCcw,
  Trash2,
  XCircle,
  AlertCircle,
  Ban,
} from "lucide-react";
import type { ConversionJob } from "@/lib/converter";

const BITRATE_OPTIONS = [
  { value: 128, label: "128 kbps — Compact" },
  { value: 192, label: "192 kbps — Standard" },
  { value: 256, label: "256 kbps — Haute qualité" },
  { value: 320, label: "320 kbps — Maximale" },
];

function ConversionRow({
  job,
  onJobUpdated,
  onRetry,
  onCancel,
  onDelete,
}: {
  job: ConversionJob;
  onJobUpdated: (job: ConversionJob) => void;
  onRetry: (job: ConversionJob) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const isActive =
    job.status === "queued" || job.status === "converting";

  useEffect(() => {
    if (!isActive) return;

    const es = new EventSource(`/api/convert/${job.id}/events`);
    es.onmessage = (event) => {
      try {
        const updated = JSON.parse(event.data) as ConversionJob;
        onJobUpdated(updated);
      } catch {
        // Ignore malformed frame
      }
    };
    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [job.id, isActive, onJobUpdated]);

  const handleOpenFolder = async () => {
    await fetch("/api/system/open-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filePath: job.outputPath || undefined,
        dirPath: job.outputPath
          ? undefined
          : job.sourcePath
            ? job.sourcePath.replace(/[^\\/]+$/, "")
            : undefined,
      }),
    });
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
            <Music className="w-5 h-5 text-white" />
          </div>

          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-semibold text-zinc-100 truncate">
              {job.sourceName}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-200 font-medium">
                MP3 {job.bitrateKbps}k
              </span>
              {job.outputName && (
                <span className="font-mono text-zinc-300 truncate max-w-[220px]">
                  → {job.outputName}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isActive && (
            <button
              type="button"
              onClick={() => onCancel(job.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-red-500/20 hover:text-red-300 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              Annuler
            </button>
          )}

          {job.status === "completed" && (
            <>
              <a
                href={`/api/convert/${job.id}/file`}
                download={job.outputName || undefined}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Télécharger le MP3
              </a>
              <button
                type="button"
                onClick={handleOpenFolder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                Ouvrir le dossier
              </button>
            </>
          )}

          {(job.status === "error" || job.status === "cancelled") && (
            <button
              type="button"
              onClick={() => onRetry(job)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réessayer
            </button>
          )}

          {!isActive && (
            <button
              type="button"
              onClick={() => onDelete(job.id)}
              title="Retirer de la liste"
              className="p-1.5 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-zinc-950 overflow-hidden border border-zinc-800/80">
          <div
            className={`h-full transition-all duration-300 ${job.status === "completed"
              ? "bg-emerald-500"
              : job.status === "error"
                ? "bg-red-500"
                : job.status === "cancelled"
                  ? "bg-zinc-600"
                  : "bg-gradient-to-r from-amber-500 to-orange-500"
              }`}
            style={{
              width: `${job.status === "completed" ? 100 : Math.max(2, job.progress)}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-zinc-400 truncate">
            {isActive && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
            )}
            {job.status === "completed" && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            {job.status === "error" && (
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            )}
            {job.status === "cancelled" && (
              <Ban className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            )}
            <span className="truncate">
              {job.error ? job.error : job.phaseText}
            </span>
          </span>
          <span className="font-mono text-zinc-400 shrink-0">
            {job.status === "completed" ? "100%" : `${job.progress.toFixed(0)}%`}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ConvertPanel() {
  const [filePath, setFilePath] = useState("");
  const [bitrateKbps, setBitrateKbps] = useState(256);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<ConversionJob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/convert", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { jobs: ConversionJob[] };
        setJobs(data.jobs);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadJobs();
    });
  }, [loadJobs]);

  const handleJobUpdated = useCallback((updated: ConversionJob) => {
    setJobs((prev) => {
      const exists = prev.some((j) => j.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((j) => (j.id === updated.id ? updated : j));
    });
  }, []);

  const handleStart = async () => {
    const trimmed = filePath.trim();
    if (!trimmed) {
      setError("Veuillez indiquer le chemin du fichier vidéo.");
      return;
    }
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: trimmed, bitrateKbps }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de démarrer la conversion.");
        return;
      }
      const created = data.job as ConversionJob;
      setJobs((prev) => [created, ...prev.filter((j) => j.id !== created.id)]);
      setFilePath("");
    } finally {
      setStarting(false);
    }
  };

  const handlePickFile = () => {
    fileInputRef.current?.click();
  };

  const handleFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Browsers don't expose the absolute path; keep the name as a hint
      setFilePath(file.name);
      setError(
        "Le navigateur ne fournit pas le chemin absolu. Collez le chemin complet du fichier (ex. C:\\Videos\\film.mpg)."
      );
    }
    e.target.value = "";
  };

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/convert/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) {
      const data = (await res.json()) as { job: ConversionJob };
      handleJobUpdated(data.job);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/convert/${id}`, { method: "DELETE" });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== id));
    }
  };

  const handleRetry = async (job: ConversionJob) => {
    const res = await fetch("/api/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filePath: job.sourcePath,
        bitrateKbps: job.bitrateKbps,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { job: ConversionJob };
      setJobs((prev) => [data.job, ...prev]);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
          <AudioLines className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">
            Convertisseur Vidéo → MP3
          </h2>
          <p className="text-xs text-zinc-400">
            Extrayez la piste audio de vos fichiers MPEG, MPEG-4, MP4, MKV et
            plus — via FFmpeg local, sans limite de taille.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 relative">
            <input
              type="text"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleStart();
              }}
              placeholder="C:\\Videos\\mon-film.mpg ou /home/user/video.mpeg"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 font-mono focus:outline-none focus:border-amber-500/60"
            />
            <button
              type="button"
              onClick={handlePickFile}
              title="Parcourir"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mpg,.mpeg,.mpe,.m4v,.m2ts,.ts"
              className="hidden"
              onChange={handleFilePicked}
            />
          </div>

          <select
            value={bitrateKbps}
            onChange={(e) => setBitrateKbps(Number(e.target.value))}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 cursor-pointer"
          >
            {BITRATE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleStart}
            disabled={starting || !filePath.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-sm font-semibold text-zinc-950 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {starting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Music className="w-4 h-4" />
            )}
            Convertir en MP3
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-400 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </p>
        )}

        <p className="text-[11px] text-zinc-500">
          Formats acceptés : MPG, MPEG, MP4, M4V, MKV, WEBM, AVI, MOV, WMV,
          FLV, TS, M2TS, 3GP, OGV. Le fichier MP3 est créé à côté de la vidéo
          source.
        </p>
      </div>

      {jobs.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-300">
              Conversions{" "}
              <span className="text-zinc-500 font-normal">
                ({jobs.length})
              </span>
            </h3>
            <button
              type="button"
              onClick={loadJobs}
              className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Actualiser
            </button>
          </div>
          {jobs.map((job) => (
            <ConversionRow
              key={job.id}
              job={job}
              onJobUpdated={handleJobUpdated}
              onRetry={handleRetry}
              onCancel={handleCancel}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
