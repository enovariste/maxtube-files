"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Youtube,
  ShieldCheck,
  Infinity as InfinityIcon,
  HardDriveDownload,
  Shield,
  LogOut,
} from "lucide-react";
import { SystemStatusBar } from "@/components/SystemStatusBar";
import { UrlAnalyzer } from "@/components/UrlAnalyzer";
import { VideoPreview } from "@/components/VideoPreview";
import { DownloadManager } from "@/components/DownloadManager";
import { ConvertPanel } from "@/components/ConvertPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";
import type { SystemCapabilities } from "@/lib/binaries";
import type { VideoInfo } from "@/lib/ytdlp";
import type { DownloadJob, OutputContainer } from "@/lib/jobs";

const STORAGE_DIR_KEY = "maxtube.outputDir";
const STORAGE_COOKIES_KEY = "maxtube.cookiesBrowser";

interface DownloaderAppProps {
  username: string;
  isAdmin: boolean;
}

export function DownloaderApp({ username, isAdmin }: DownloaderAppProps) {
  const router = useRouter();
  const [capabilities, setCapabilities] = useState<SystemCapabilities | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [outputDir, setOutputDir] = useState(() =>
    typeof window === "undefined"
      ? ""
      : localStorage.getItem(STORAGE_DIR_KEY) || ""
  );
  const [cookiesBrowser, setCookiesBrowser] = useState(() =>
    typeof window === "undefined"
      ? "none"
      : localStorage.getItem(STORAGE_COOKIES_KEY) || "none"
  );

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);

  const [startingDownload, setStartingDownload] = useState(false);
  const [jobs, setJobs] = useState<DownloadJob[]>([]);
  const [autoDownloadIds, setAutoDownloadIds] = useState<Set<string>>(new Set());

  const loadCapabilities = useCallback(async (dirOverride?: string) => {
    setStatusLoading(true);
    try {
      const qs = dirOverride ? `?dir=${encodeURIComponent(dirOverride)}` : "";
      const res = await fetch(`/api/system/status${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as SystemCapabilities;
        setCapabilities(data);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/downloads", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { jobs: DownloadJob[] };
        setJobs(data.jobs);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    const savedDir = localStorage.getItem(STORAGE_DIR_KEY) || "";
    queueMicrotask(() => {
      loadCapabilities(savedDir);
      loadJobs();
    });
  }, [loadCapabilities, loadJobs]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleChangeOutputDir = (newDir: string) => {
    setOutputDir(newDir);
    if (typeof window !== "undefined") {
      if (newDir) {
        localStorage.setItem(STORAGE_DIR_KEY, newDir);
      } else {
        localStorage.removeItem(STORAGE_DIR_KEY);
      }
    }
    loadCapabilities(newDir);
  };

  const handleCookiesBrowserChange = (value: string) => {
    setCookiesBrowser(value);
    if (typeof window !== "undefined") {
      if (value && value !== "none") {
        localStorage.setItem(STORAGE_COOKIES_KEY, value);
      } else {
        localStorage.removeItem(STORAGE_COOKIES_KEY);
      }
    }
  };

  const handleAnalyze = async (url: string) => {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch("/api/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          cookiesFromBrowser:
            cookiesBrowser !== "none" ? cookiesBrowser : undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setAnalyzeError(data.error || "Erreur lors de l'analyse de la vidéo.");
        return;
      }
      setVideoInfo(data as VideoInfo);
    } catch {
      setAnalyzeError("Erreur réseau lors de la connexion au serveur.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartDownload = async (payload: {
    mode: "video" | "audio" | "custom";
    qualityLabel: string;
    container: OutputContainer;
    formatSelector: string;
    autoBrowserDownload: boolean;
  }) => {
    if (!videoInfo) return;
    setStartingDownload(true);
    setAnalyzeError(null);
    try {
      const res = await fetch("/api/downloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: videoInfo.url,
          videoId: videoInfo.id,
          title: videoInfo.title,
          thumbnail: videoInfo.thumbnail,
          channel: videoInfo.channel,
          duration: videoInfo.duration,
          mode: payload.mode,
          qualityLabel: payload.qualityLabel,
          container: payload.container,
          formatSelector: payload.formatSelector,
          outputDir: outputDir || undefined,
          cookiesFromBrowser:
            cookiesBrowser !== "none" ? cookiesBrowser : undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setAnalyzeError(data.error || "Impossible de démarrer le téléchargement.");
        return;
      }
      const created = data.job as DownloadJob;
      setJobs((prev) => [created, ...prev.filter((j) => j.id !== created.id)]);
      if (payload.autoBrowserDownload) {
        setAutoDownloadIds((prev) => new Set(prev).add(created.id));
      }
    } finally {
      setStartingDownload(false);
    }
  };

  const handleJobUpdated = useCallback((updated: DownloadJob) => {
    setJobs((prev) => {
      const exists = prev.some((j) => j.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((j) => (j.id === updated.id ? updated : j));
    });
  }, []);

  const handleAutoDownloadConsumed = useCallback((id: string) => {
    setAutoDownloadIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const handleCancelJob = async (id: string) => {
    const res = await fetch(`/api/downloads/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) {
      const data = (await res.json()) as { job: DownloadJob };
      handleJobUpdated(data.job);
    }
  };

  const handleDeleteJob = async (id: string) => {
    const res = await fetch(`/api/downloads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== id));
    }
  };

  const handleRetryJob = async (job: DownloadJob) => {
    const res = await fetch("/api/downloads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: job.url,
        videoId: job.videoId,
        title: job.title,
        thumbnail: job.thumbnail,
        channel: job.channel,
        duration: job.duration,
        mode: job.mode,
        qualityLabel: job.qualityLabel,
        container: job.container,
        formatSelector: job.formatSelector,
        outputDir: job.outputDir,
        cookiesFromBrowser: job.cookiesFromBrowser ?? undefined,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { job: DownloadJob };
      setJobs((prev) => [data.job, ...prev]);
    }
  };

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center shadow-lg shadow-rose-900/40">
              <Youtube className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                MaxTube
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Téléchargement multi-sites (YouTube, Facebook, TikTok, Instagram...) — sans limite de poids ni de durée
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <InfinityIcon className="w-3.5 h-3.5 text-rose-400" />
              Vidéos 10 Go+ / 4K / 8K
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <HardDriveDownload className="w-3.5 h-3.5 text-emerald-400" />
              Streaming direct sur disque
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
              100% Local
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-200">
              {username}
            </span>
            {isAdmin && (
              <a
                href="/admin"
                title="Tableau de bord administrateur"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600/15 border border-rose-500/40 text-rose-300 hover:bg-rose-600/25 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </a>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <ThemeToggle />
          </div>
        </div>

        <SystemStatusBar
          capabilities={capabilities}
          loading={statusLoading}
          outputDir={outputDir}
          onChangeOutputDir={handleChangeOutputDir}
          onRefresh={() => loadCapabilities(outputDir)}
        />
      </header>

      {/* URL Input */}
      <UrlAnalyzer
        loading={analyzing}
        onAnalyze={handleAnalyze}
        error={analyzeError}
        cookiesBrowser={cookiesBrowser}
        onCookiesBrowserChange={handleCookiesBrowserChange}
      />

      {/* Analyzed Video Card */}
      {videoInfo && (
        <VideoPreview
          key={videoInfo.id || videoInfo.url}
          video={videoInfo}
          startingDownload={startingDownload}
          onStartDownload={handleStartDownload}
        />
      )}

      {/* Local Video → MP3 Converter */}
      <ConvertPanel />

      {/* Active & Past Downloads */}
      <DownloadManager
        jobs={jobs}
        autoDownloadIds={autoDownloadIds}
        onJobUpdated={handleJobUpdated}
        onAutoDownloadConsumed={handleAutoDownloadConsumed}
        onRetry={handleRetryJob}
        onCancel={handleCancelJob}
        onDelete={handleDeleteJob}
      />

      {/* Footer */}
      <footer className="pt-6 mt-4 border-t border-zinc-800/70 text-center text-xs text-zinc-500">
        <p>
          MaxTube — Téléchargement & conversion 100% locaux via yt-dlp et FFmpeg.
        </p>
      </footer>

      {/* Floating WhatsApp Chat Widget */}
      <WhatsAppWidget />
    </main>
  );
}
