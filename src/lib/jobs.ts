import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFile, type ChildProcess } from "node:child_process";
import { ensureDirectory, getDefaultDownloadDir, resolveFfmpeg, resolveYtDlp } from "./binaries";
import {
  normalizeMediaUrl,
  sanitizeFilename,
  type CookiesBrowser,
} from "./formatters";

export type JobStatus =
  | "queued"
  | "downloading"
  | "merging"
  | "completed"
  | "error"
  | "cancelled";

export type OutputContainer = "mp4" | "mkv" | "webm" | "mp3" | "m4a" | "opus" | "wav";

export interface DownloadJob {
  id: string;
  userId: string | null;
  url: string;
  videoId: string;
  title: string;
  thumbnail: string | null;
  channel: string;
  duration: number | null;
  mode: "video" | "audio" | "custom";
  qualityLabel: string;
  container: OutputContainer;
  formatSelector: string;
  cookiesFromBrowser: CookiesBrowser | null;
  outputDir: string;
  filePath: string | null;
  fileName: string | null;
  status: JobStatus;
  progress: number;
  downloadedBytes: number | null;
  totalBytes: number | null;
  speedBytesPerSec: number | null;
  etaSeconds: number | null;
  phaseText: string;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CreateDownloadRequest {
  url: string;
  videoId?: string;
  title?: string;
  thumbnail?: string | null;
  channel?: string;
  duration?: number | null;
  mode: "video" | "audio" | "custom";
  qualityLabel: string;
  container: OutputContainer;
  formatSelector: string;
  outputDir?: string;
  cookiesFromBrowser?: CookiesBrowser | null;
  userId?: string | null;
}

type JobListener = (job: DownloadJob) => void;

interface GlobalJobState {
  initialized: boolean;
  jobs: Map<string, DownloadJob>;
  processes: Map<string, ChildProcess>;
  listeners: Map<string, Set<JobListener>>;
  globalListeners: Set<JobListener>;
}

declare global {
  var __maxtubeJobState: GlobalJobState | undefined;
}

function getJobsDbPath(): string {
  const dir = ensureDirectory(getDefaultDownloadDir());
  return path.join(dir, ".maxtube-jobs.json");
}

function getState(): GlobalJobState {
  if (!globalThis.__maxtubeJobState) {
    globalThis.__maxtubeJobState = {
      initialized: false,
      jobs: new Map(),
      processes: new Map(),
      listeners: new Map(),
      globalListeners: new Set(),
    };
  }

  const state = globalThis.__maxtubeJobState;
  if (!state.initialized) {
    state.initialized = true;
    try {
      const dbPath = getJobsDbPath();
      if (fs.existsSync(dbPath)) {
        const raw = fs.readFileSync(dbPath, "utf-8");
        const parsed = JSON.parse(raw) as DownloadJob[];
        for (const item of parsed) {
          if (item.status === "queued" || item.status === "downloading" || item.status === "merging") {
            item.status = "error";
            item.error = "Téléchargement interrompu suite au redémarrage du serveur.";
            item.phaseText = "Interrompu";
          }
          state.jobs.set(item.id, item);
        }
      }
    } catch {
      // Ignore corrupt/missing history file
    }
  }

  return state;
}

function persistJobs(): void {
  try {
    const state = getState();
    const list = Array.from(state.jobs.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 100);
    fs.writeFileSync(getJobsDbPath(), JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // Non-fatal persistence error
  }
}

function emitJobUpdate(job: DownloadJob): void {
  const state = getState();
  const snapshot = { ...job };
  const jobListeners = state.listeners.get(job.id);
  if (jobListeners) {
    for (const cb of jobListeners) {
      try {
        cb(snapshot);
      } catch {
        // Ignore subscriber error
      }
    }
  }
  for (const cb of state.globalListeners) {
    try {
      cb(snapshot);
    } catch {
      // Ignore subscriber error
    }
  }
}

function updateJob(id: string, patch: Partial<DownloadJob>, persist = false): DownloadJob | null {
  const state = getState();
  const current = state.jobs.get(id);
  if (!current) return null;

  const updated: DownloadJob = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  state.jobs.set(id, updated);
  if (persist) {
    persistJobs();
  }
  emitJobUpdate(updated);
  return updated;
}

export function listJobs(): DownloadJob[] {
  const state = getState();
  return Array.from(state.jobs.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getJob(id: string): DownloadJob | null {
  return getState().jobs.get(id) || null;
}

interface JobOwner {
  id: string;
  isAdmin: boolean;
}

function canAccessJob(job: DownloadJob | null, user: JobOwner | null): boolean {
  if (!job || !user) return false;
  if (job.userId === user.id) return true;
  // Les jobs hérités sans propriétaire restent visibles par les admins
  return job.userId === null && user.isAdmin;
}

export function listJobsForUser(user: JobOwner): DownloadJob[] {
  const state = getState();
  return Array.from(state.jobs.values())
    .filter((j) => canAccessJob(j, user))
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function getJobForUser(
  id: string,
  user: JobOwner | null
): DownloadJob | null {
  const job = getState().jobs.get(id) || null;
  return canAccessJob(job, user) ? job : null;
}

export function subscribeToJob(id: string, cb: JobListener): () => void {
  const state = getState();
  let set = state.listeners.get(id);
  if (!set) {
    set = new Set();
    state.listeners.set(id, set);
  }
  set.add(cb);

  return () => {
    set?.delete(cb);
    if (set && set.size === 0) {
      state.listeners.delete(id);
    }
  };
}

export function subscribeToAllJobs(cb: JobListener): () => void {
  const state = getState();
  state.globalListeners.add(cb);
  return () => {
    state.globalListeners.delete(cb);
  };
}

function parseNum(value: string | undefined): number | null {
  if (!value || value === "NA" || value === "None") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function killProcessTree(proc: ChildProcess): void {
  if (!proc.pid) return;
  if (process.platform === "win32") {
    execFile("taskkill", ["/pid", String(proc.pid), "/T", "/F"], () => {
      // Fallback
      try {
        proc.kill("SIGKILL");
      } catch {
        // Ignore
      }
    });
  } else {
    try {
      proc.kill("SIGTERM");
    } catch {
      // Ignore
    }
  }
}

export async function startDownloadJob(req: CreateDownloadRequest): Promise<DownloadJob> {
  const state = getState();
  const ytdlp = await resolveYtDlp();
  if (!ytdlp.available) {
    throw new Error("yt-dlp n'est pas disponible sur le serveur.");
  }

  const ffmpeg = await resolveFfmpeg();
  const targetDir = ensureDirectory(req.outputDir?.trim() || getDefaultDownloadDir());
  const url = normalizeMediaUrl(req.url);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const safeTitle = sanitizeFilename(req.title || "video");
  const safeQuality = sanitizeFilename(req.qualityLabel || req.container);
  const idTag = req.videoId ? ` [${sanitizeFilename(req.videoId)}]` : "";
  const baseTemplate = `${safeTitle}${idTag} (${safeQuality}).%(ext)s`;
  const outputTemplate = path.join(targetDir, baseTemplate);

  const job: DownloadJob = {
    id,
    userId: req.userId ?? null,
    url,
    videoId: req.videoId || "",
    title: req.title || "Vidéo",
    thumbnail: req.thumbnail || null,
    channel: req.channel || "Inconnu",
    duration: req.duration ?? null,
    mode: req.mode,
    qualityLabel: req.qualityLabel,
    container: req.container,
    formatSelector: req.formatSelector,
    cookiesFromBrowser: req.cookiesFromBrowser ?? null,
    outputDir: targetDir,
    filePath: null,
    fileName: null,
    status: "queued",
    progress: 0,
    downloadedBytes: null,
    totalBytes: null,
    speedBytesPerSec: null,
    etaSeconds: null,
    phaseText: "Initialisation de yt-dlp...",
    error: null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };

  state.jobs.set(id, job);
  persistJobs();
  emitJobUpdate(job);

  const args: string[] = [
    ...ytdlp.prefixArgs,
    "--newline",
    "--no-playlist",
    "--continue",
    "--no-mtime",
    "--concurrent-fragments",
    "4",
    "--retries",
    "infinite",
    "--fragment-retries",
    "infinite",
    "--retry-sleep",
    "3",
    "--progress-template",
    "download:MAXTUBE|%(progress.status)s|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s",
    "--progress-template",
    "postprocess:MAXTUBE_POST|%(progress.status)s|%(progress.postprocessor)s",
    "--print",
    "after_move:MAXTUBE_FILE|%(filepath)s",
  ];

  if (process.platform === "win32") {
    args.push("--windows-filenames");
  }

  if (ffmpeg.available && ffmpeg.location) {
    args.push("--ffmpeg-location", path.dirname(ffmpeg.location));
  }

  if (req.mode === "audio") {
    args.push("-f", req.formatSelector || "bestaudio/best");
    args.push("-x", "--audio-format", req.container);
    if (req.container === "mp3") {
      args.push("--audio-quality", "0");
    }
    args.push("--embed-metadata");
    if (req.container === "mp3" || req.container === "m4a") {
      args.push("--embed-thumbnail");
    }
  } else {
    args.push("-f", req.formatSelector || "bestvideo+bestaudio/best");
    if (req.container === "mp4" || req.container === "mkv" || req.container === "webm") {
      args.push("--merge-output-format", req.container);
    }
  }

  if (req.cookiesFromBrowser) {
    args.push("--cookies-from-browser", req.cookiesFromBrowser);
  }

  args.push("-o", outputTemplate, url);

  const child = spawn(ytdlp.command, args, {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  state.processes.set(id, child);
  updateJob(id, {
    status: "downloading",
    phaseText: "Connexion au site...",
  });

  let stdoutBuffer = "";
  let stderrTail = "";
  let detectedFilePath: string | null = null;
  let lastPersistTime = Date.now();

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.startsWith("MAXTUBE|")) {
      const parts = line.split("|");
      const status = parts[1];
      const downloaded = parseNum(parts[2]);
      const exactTotal = parseNum(parts[3]);
      const approxTotal = parseNum(parts[4]);
      const speed = parseNum(parts[5]);
      const eta = parseNum(parts[6]);
      const total = exactTotal ?? approxTotal;

      let pct = getJob(id)?.progress || 0;
      if (downloaded !== null && total !== null && total > 0) {
        pct = Math.min(99.5, Math.max(0, (downloaded / total) * 100));
      } else if (status === "finished") {
        pct = 99;
      }

      const nowMs = Date.now();
      const shouldPersist = nowMs - lastPersistTime > 4000;
      if (shouldPersist) lastPersistTime = nowMs;

      updateJob(
        id,
        {
          status: status === "finished" ? "merging" : "downloading",
          progress: Number(pct.toFixed(1)),
          downloadedBytes: downloaded,
          totalBytes: total,
          speedBytesPerSec: speed,
          etaSeconds: eta,
          phaseText:
            status === "finished"
              ? "Finalisation du flux..."
              : req.mode === "audio"
                ? "Téléchargement du flux audio..."
                : "Téléchargement en cours (écriture directe sur disque)...",
        },
        shouldPersist
      );
      return;
    }

    if (line.startsWith("MAXTUBE_POST|")) {
      const parts = line.split("|");
      const postStatus = parts[1];
      const processor = parts[2] || "FFmpeg";
      updateJob(id, {
        status: "merging",
        progress: 99.5,
        speedBytesPerSec: null,
        etaSeconds: null,
        phaseText:
          postStatus === "finished"
            ? "Traitement terminé, vérification du fichier..."
            : `Traitement ${processor} (fusion/conversion sans limite de taille)...`,
      });
      return;
    }

    if (line.startsWith("MAXTUBE_FILE|")) {
      const filePath = line.slice("MAXTUBE_FILE|".length).trim();
      if (filePath) {
        detectedFilePath = filePath;
      }
      return;
    }

    // Fallback destination detection
    const mergerMatch = line.match(/\[Merger\] Merging formats into "(.+)"/);
    if (mergerMatch?.[1]) {
      detectedFilePath = mergerMatch[1];
      updateJob(id, {
        status: "merging",
        progress: 99.2,
        phaseText: "Fusion vidéo + audio avec FFmpeg...",
      });
      return;
    }

    const extractMatch = line.match(/\[ExtractAudio\] Destination: (.+)/);
    if (extractMatch?.[1]) {
      detectedFilePath = extractMatch[1].trim();
      updateJob(id, {
        status: "merging",
        progress: 99.2,
        phaseText: `Conversion audio en ${req.container.toUpperCase()}...`,
      });
      return;
    }

    const destMatch = line.match(/\[download\] Destination: (.+)/);
    if (destMatch?.[1] && !detectedFilePath) {
      detectedFilePath = destMatch[1].trim();
    }
  };

  child.stdout?.on("data", (chunk: Buffer) => {
    stdoutBuffer += chunk.toString("utf-8");
    const lines = stdoutBuffer.split(/\r?\n/);
    stdoutBuffer = lines.pop() || "";
    for (const line of lines) {
      processLine(line);
    }
  });

  child.stderr?.on("data", (chunk: Buffer) => {
    const text = chunk.toString("utf-8");
    stderrTail = (stderrTail + text).slice(-2000);
  });

  child.on("close", (code) => {
    state.processes.delete(id);
    if (stdoutBuffer.trim()) {
      processLine(stdoutBuffer);
    }

    const current = getJob(id);
    if (!current || current.status === "cancelled") {
      return;
    }

    if (code === 0) {
      let finalPath = detectedFilePath;
      // Verify file exists; if extension changed during merge, search matching file in targetDir
      if (!finalPath || !fs.existsSync(/*turbopackIgnore: true*/ finalPath)) {
        const prefix = `${safeTitle}${idTag} (${safeQuality})`;
        try {
          const candidates = fs
            .readdirSync(targetDir)
            .filter((name) => name.startsWith(prefix) && !name.endsWith(".part") && !name.endsWith(".ytdl"));
          if (candidates.length > 0) {
            finalPath = path.join(targetDir, candidates[0]);
          }
        } catch {
          // Ignore dir scan error
        }
      }

      let finalSize: number | null = current.totalBytes;
      let finalName: string | null = null;
      if (finalPath && fs.existsSync(/*turbopackIgnore: true*/ finalPath)) {
        try {
          const stat = fs.statSync(/*turbopackIgnore: true*/ finalPath);
          finalSize = stat.size;
          finalName = path.basename(finalPath);
        } catch {
          finalName = path.basename(finalPath);
        }
      }

      updateJob(
        id,
        {
          status: "completed",
          progress: 100,
          downloadedBytes: finalSize,
          totalBytes: finalSize,
          speedBytesPerSec: null,
          etaSeconds: 0,
          filePath: finalPath,
          fileName: finalName,
          phaseText: "Enregistré en local avec succès",
          completedAt: new Date().toISOString(),
        },
        true
      );
    } else {
      const cleanError =
        stderrTail
          .split(/\r?\n/)
          .filter((l) => l.includes("ERROR:"))
          .pop()
          ?.replace(/^ERROR:\s*/, "") ||
        stderrTail.trim().split(/\r?\n/).pop() ||
        `Échec du téléchargement (code ${code})`;

      updateJob(
        id,
        {
          status: "error",
          speedBytesPerSec: null,
          etaSeconds: null,
          error: cleanError,
          phaseText: "Échec du téléchargement",
        },
        true
      );
    }
  });

  child.on("error", (err) => {
    state.processes.delete(id);
    updateJob(
      id,
      {
        status: "error",
        error: err.message,
        phaseText: "Impossible de lancer yt-dlp",
      },
      true
    );
  });

  return job;
}

export function cancelDownloadJob(id: string): DownloadJob | null {
  const state = getState();
  const job = state.jobs.get(id);
  if (!job) return null;

  const proc = state.processes.get(id);
  if (proc) {
    killProcessTree(proc);
    state.processes.delete(id);
  }

  return updateJob(
    id,
    {
      status: "cancelled",
      speedBytesPerSec: null,
      etaSeconds: null,
      phaseText: "Annulé par l'utilisateur",
    },
    true
  );
}

export function deleteDownloadJob(id: string, removeFile = false): boolean {
  const state = getState();
  const job = state.jobs.get(id);
  if (!job) return false;

  const proc = state.processes.get(id);
  if (proc) {
    killProcessTree(proc);
    state.processes.delete(id);
  }

  if (removeFile && job.filePath && fs.existsSync(job.filePath)) {
    try {
      fs.unlinkSync(job.filePath);
    } catch {
      // Ignore unlink failure
    }
  }

  state.jobs.delete(id);
  persistJobs();
  return true;
}
