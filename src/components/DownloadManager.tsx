"use client";

import { useEffect, useRef } from "react";
import {
  CheckCircle2,
  Download,
  FolderOpen,
  Loader2,
  RotateCcw,
  Trash2,
  XCircle,
  AlertCircle,
  Ban,
} from "lucide-react";
import { formatBytes, formatEta, formatSpeed } from "@/lib/formatters";
import type { DownloadJob } from "@/lib/jobs";

interface DownloadManagerProps {
  jobs: DownloadJob[];
  autoDownloadIds: Set<string>;
  onJobUpdated: (job: DownloadJob) => void;
  onAutoDownloadConsumed: (id: string) => void;
  onRetry: (job: DownloadJob) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
}

function JobRow({
  job,
  shouldAutoDownload,
  onJobUpdated,
  onAutoDownloadConsumed,
  onRetry,
  onCancel,
  onDelete,
}: {
  job: DownloadJob;
  shouldAutoDownload: boolean;
  onJobUpdated: (job: DownloadJob) => void;
  onAutoDownloadConsumed: (id: string) => void;
  onRetry: (job: DownloadJob) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const triggeredAutoRef = useRef(false);
  const isActive =
    job.status === "queued" ||
    job.status === "downloading" ||
    job.status === "merging";

  useEffect(() => {
    if (!isActive) return;

    const es = new EventSource(`/api/downloads/${job.id}/events`);
    es.onmessage = (event) => {
      try {
        const updated = JSON.parse(event.data) as DownloadJob;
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

  useEffect(() => {
    if (
      shouldAutoDownload &&
      job.status === "completed" &&
      job.filePath &&
      !triggeredAutoRef.current
    ) {
      triggeredAutoRef.current = true;
      onAutoDownloadConsumed(job.id);
      const link = document.createElement("a");
      link.href = `/api/downloads/${job.id}/file`;
      link.download = job.fileName || "";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }, [
    shouldAutoDownload,
    job.status,
    job.filePath,
    job.id,
    job.fileName,
    onAutoDownloadConsumed,
  ]);

  const handleOpenFolder = async () => {
    await fetch("/api/system/open-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filePath: job.filePath || undefined,
        dirPath: job.outputDir,
      }),
    });
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {job.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={job.thumbnail}
              alt={job.title}
              className="w-20 aspect-video rounded-lg object-cover bg-zinc-950 border border-zinc-800 shrink-0"
            />
          ) : (
            <div className="w-20 aspect-video rounded-lg bg-zinc-950 border border-zinc-800 shrink-0" />
          )}

          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-semibold text-zinc-100 truncate">
              {job.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-200 font-medium">
                {job.qualityLabel}
              </span>
              <span className="font-mono uppercase text-zinc-300">
                .{job.container}
              </span>
              {job.totalBytes !== null && (
                <span className="font-mono text-zinc-300">
                  {job.downloadedBytes !== null && isActive
                    ? `${formatBytes(job.downloadedBytes)} / ${formatBytes(job.totalBytes)}`
                    : formatBytes(job.totalBytes)}
                </span>
              )}
              {job.speedBytesPerSec ? (
                <span className="font-mono text-emerald-400">
                  {formatSpeed(job.speedBytesPerSec)}
                </span>
              ) : null}
              {job.etaSeconds && isActive ? (
                <span className="font-mono text-zinc-400">
                  ETA {formatEta(job.etaSeconds)}
                </span>
              ) : null}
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
                href={`/api/downloads/${job.id}/file`}
                download={job.fileName || undefined}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Enregistrer sous...
              </a>
              <button
                type="button"
                onClick={handleOpenFolder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-rose-400" />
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

      {/* Progress & Status Footer */}
      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-zinc-950 overflow-hidden border border-zinc-800/80">
          <div
            className={`h-full transition-all duration-300 ${job.status === "completed"
              ? "bg-emerald-500"
              : job.status === "error"
                ? "bg-red-500"
                : job.status === "cancelled"
                  ? "bg-zinc-600"
                  : job.status === "merging"
                    ? "bg-amber-500 animate-pulse"
                    : "bg-gradient-to-r from-rose-600 to-red-500"
              }`}
            style={{
              width: `${job.status === "completed" ? 100 : Math.max(2, job.progress)}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-zinc-400 truncate">
            {isActive && <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400 shrink-0" />}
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
              {job.status === "error" && job.error ? job.error : job.phaseText}
            </span>
          </span>

          <span className="font-mono text-zinc-300 shrink-0">
            {job.status === "completed" ? "100%" : `${job.progress.toFixed(1)}%`}
          </span>
        </div>

        {job.status === "completed" && job.filePath && (
          <p className="text-[11px] font-mono text-zinc-500 truncate" title={job.filePath}>
            Fichier local : {job.filePath}
          </p>
        )}
      </div>
    </div>
  );
}

export function DownloadManager({
  jobs,
  autoDownloadIds,
  onJobUpdated,
  onAutoDownloadConsumed,
  onRetry,
  onCancel,
  onDelete,
}: DownloadManagerProps) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
        <p className="text-sm text-zinc-400">
          Aucun téléchargement pour le moment. Collez une URL vidéo ci-dessus pour démarrer.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-200 inline-flex items-center gap-2">
          Téléchargements & Enregistrements locaux ({jobs.length})
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Temps réel
          </span>
        </h2>
      </div>

      <div className="space-y-3">
        {jobs.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            shouldAutoDownload={autoDownloadIds.has(job.id)}
            onJobUpdated={onJobUpdated}
            onAutoDownloadConsumed={onAutoDownloadConsumed}
            onRetry={onRetry}
            onCancel={onCancel}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}

