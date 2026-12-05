import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFile, type ChildProcess } from "node:child_process";
import { ensureDirectory, getDefaultDownloadDir, resolveFfmpeg } from "./binaries";
import { sanitizeFilename } from "./formatters";

export type ConversionStatus =
  | "queued"
  | "converting"
  | "completed"
  | "error"
  | "cancelled";

export interface ConversionJob {
  id: string;
  userId: string | null;
  sourcePath: string;
  sourceName: string;
  outputPath: string | null;
  outputName: string | null;
  status: ConversionStatus;
  progress: number;
  phaseText: string;
  bitrateKbps: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CreateConversionRequest {
  filePath: string;
  bitrateKbps?: number;
  userId?: string | null;
}

type JobListener = (job: ConversionJob) => void;

const VIDEO_EXTENSIONS = new Set([
  ".mpg",
  ".mpeg",
  ".mpe",
  ".mp4",
  ".m4v",
  ".mkv",
  ".webm",
  ".avi",
  ".mov",
  ".wmv",
  ".flv",
  ".ts",
  ".m2ts",
  ".3gp",
  ".ogv",
]);

const ALLOWED_BITRATES = new Set([128, 192, 256, 320]);

interface GlobalConvertState {
  initialized: boolean;
  jobs: Map<string, ConversionJob>;
  processes: Map<string, ChildProcess>;
  listeners: Map<string, Set<JobListener>>;
  globalListeners: Set<JobListener>;
}

declare global {
  var __maxtubeConvertState: GlobalConvertState | undefined;
}

function getJobsDbPath(): string {
  const dir = ensureDirectory(getDefaultDownloadDir());
  return path.join(dir, ".maxtube-conversions.json");
}

function getState(): GlobalConvertState {
  if (!globalThis.__maxtubeConvertState) {
    globalThis.__maxtubeConvertState = {
      initialized: false,
      jobs: new Map(),
      processes: new Map(),
      listeners: new Map(),
      globalListeners: new Set(),
    };
  }

  const state = globalThis.__maxtubeConvertState;
  if (!state.initialized) {
    state.initialized = true;
    try {
      const dbPath = getJobsDbPath();
      if (fs.existsSync(dbPath)) {
        const raw = fs.readFileSync(dbPath, "utf-8");
        const parsed = JSON.parse(raw) as ConversionJob[];
        for (const item of parsed) {
          if (
            item.status === "queued" ||
            item.status === "converting"
          ) {
            item.status = "error";
            item.error =
              "Conversion interrompue suite au redémarrage du serveur.";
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
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 100);
    fs.writeFileSync(getJobsDbPath(), JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // Non-fatal persistence error
  }
}

function emitJobUpdate(job: ConversionJob): void {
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

function updateJob(
  id: string,
  patch: Partial<ConversionJob>,
  persist = false
): ConversionJob | null {
  const state = getState();
  const current = state.jobs.get(id);
  if (!current) return null;

  const updated: ConversionJob = {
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

export function listConversionJobs(): ConversionJob[] {
  const state = getState();
  return Array.from(state.jobs.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getConversionJob(id: string): ConversionJob | null {
  return getState().jobs.get(id) || null;
}

interface JobOwner {
  id: string;
  isAdmin: boolean;
}

function canAccessJob(job: ConversionJob | null, user: JobOwner | null): boolean {
  if (!job || !user) return false;
  if (job.userId === user.id) return true;
  return job.userId === null && user.isAdmin;
}

export function listConversionJobsForUser(user: JobOwner): ConversionJob[] {
  const state = getState();
  return Array.from(state.jobs.values())
    .filter((j) => canAccessJob(j, user))
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function getConversionJobForUser(
  id: string,
  user: JobOwner | null
): ConversionJob | null {
  const job = getState().jobs.get(id) || null;
  return canAccessJob(job, user) ? job : null;
}

export function subscribeToConversionJob(
  id: string,
  cb: JobListener
): () => void {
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

export function subscribeToAllConversionJobs(cb: JobListener): () => void {
  const state = getState();
  state.globalListeners.add(cb);
  return () => {
    state.globalListeners.delete(cb);
  };
}

function killProcessTree(proc: ChildProcess): void {
  if (!proc.pid) return;
  if (process.platform === "win32") {
    execFile("taskkill", ["/pid", String(proc.pid), "/T", "/F"], () => {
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

function uniqueOutputPath(dir: string, baseName: string): string {
  const candidate = path.join(dir, `${baseName}.mp3`);
  if (!fs.existsSync(candidate)) return candidate;
  for (let i = 1; i < 1000; i++) {
    const alt = path.join(dir, `${baseName} (${i}).mp3`);
    if (!fs.existsSync(alt)) return alt;
  }
  return path.join(dir, `${baseName}-${Date.now()}.mp3`);
}

export async function startConversionJob(
  req: CreateConversionRequest
): Promise<ConversionJob> {
  const state = getState();
  const ffmpeg = await resolveFfmpeg();
  if (!ffmpeg.available || !ffmpeg.location) {
    throw new Error(
      "FFmpeg est introuvable sur le système. Installez FFmpeg pour convertir des vidéos en MP3."
    );
  }

  const filePath = path.resolve(req.filePath.trim());
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error("Le fichier vidéo spécifié est introuvable.");
  }

  const ext = path.extname(filePath).toLowerCase();
  if (!VIDEO_EXTENSIONS.has(ext)) {
    throw new Error(
      `Format non pris en charge (.${ext.slice(1) || "?"}). Formats acceptés : ${Array.from(
        VIDEO_EXTENSIONS
      )
        .map((e) => e.slice(1).toUpperCase())
        .join(", ")}.`
    );
  }

  const bitrateKbps = ALLOWED_BITRATES.has(req.bitrateKbps ?? 0)
    ? (req.bitrateKbps as number)
    : 256;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const sourceName = path.basename(filePath);
  const outputDir = path.dirname(filePath);
  const baseName = sanitizeFilename(path.basename(filePath, ext)) || "audio";
  const outputPath = uniqueOutputPath(outputDir, baseName);
  const outputName = path.basename(outputPath);

  const job: ConversionJob = {
    id,
    userId: req.userId ?? null,
    sourcePath: filePath,
    sourceName,
    outputPath: null,
    outputName: null,
    status: "queued",
    progress: 0,
    phaseText: "Initialisation de FFmpeg...",
    bitrateKbps,
    error: null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };

  state.jobs.set(id, job);
  persistJobs();
  emitJobUpdate(job);

  const args: string[] = [
    "-hide_banner",
    "-y",
    "-i",
    filePath,
    "-vn",
    "-map_metadata",
    "0",
    "-id3v2_version",
    "3",
    "-codec:a",
    "libmp3lame",
    "-b:a",
    `${bitrateKbps}k`,
    "-progress",
    "pipe:1",
    "-nostats",
    outputPath,
  ];

  const child = spawn(ffmpeg.location, args, {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  state.processes.set(id, child);
  updateJob(id, {
    status: "converting",
    phaseText: "Extraction de la piste audio...",
  });

  let stdoutBuffer = "";
  let stderrTail = "";
  let durationUs: number | null = null;
  let lastPersistTime = Date.now();

  const processStdoutLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) return;

    const eq = line.indexOf("=");
    if (eq === -1) return;
    const key = line.slice(0, eq);
    const value = line.slice(eq + 1);

    if (key === "out_time_us" || key === "out_time_ms") {
      const outUs =
        key === "out_time_us" ? Number(value) : Number(value) * 1000;
      if (Number.isFinite(outUs) && outUs > 0) {
        const nowMs = Date.now();
        const shouldPersist = nowMs - lastPersistTime > 4000;
        if (shouldPersist) lastPersistTime = nowMs;

        let pct = 0;
        if (durationUs && durationUs > 0) {
          pct = Math.min(99.5, Math.max(0, (outUs / durationUs) * 100));
        }
        updateJob(
          id,
          {
            progress: Number(pct.toFixed(1)),
            phaseText:
              durationUs && durationUs > 0
                ? `Conversion en cours (${bitrateKbps} kbps)...`
                : "Conversion en cours (durée inconnue)...",
          },
          shouldPersist
        );
      }
      return;
    }

    if (key === "progress" && value === "end") {
      updateJob(id, {
        status: "converting",
        progress: 99.5,
        phaseText: "Finalisation du fichier MP3...",
      });
    }
  };

  child.stdout?.on("data", (chunk: Buffer) => {
    stdoutBuffer += chunk.toString("utf-8");
    const lines = stdoutBuffer.split(/\r?\n/);
    stdoutBuffer = lines.pop() || "";
    for (const line of lines) {
      processStdoutLine(line);
    }
  });

  child.stderr?.on("data", (chunk: Buffer) => {
    const text = chunk.toString("utf-8");
    stderrTail = (stderrTail + text).slice(-3000);

    // Parse duration from ffmpeg banner: "Duration: 00:03:33.45, ..."
    if (durationUs === null) {
      const match = stderrTail.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
      if (match) {
        const h = Number(match[1]);
        const m = Number(match[2]);
        const s = Number(match[3]);
        durationUs = Math.round((h * 3600 + m * 60 + s) * 1_000_000);
      }
    }
  });

  child.on("close", (code) => {
    state.processes.delete(id);
    if (stdoutBuffer.trim()) {
      processStdoutLine(stdoutBuffer);
    }

    const current = getConversionJob(id);
    if (!current || current.status === "cancelled") {
      return;
    }

    if (code === 0 && fs.existsSync(outputPath)) {
      updateJob(
        id,
        {
          status: "completed",
          progress: 100,
          outputPath,
          outputName,
          phaseText: "Conversion terminée avec succès",
          completedAt: new Date().toISOString(),
        },
        true
      );
    } else {
      const cleanError =
        stderrTail
          .split(/\r?\n/)
          .filter((l) => /error|invalid|failed/i.test(l))
          .pop()
          ?.trim()
          .slice(0, 300) ||
        `Échec de la conversion (code ${code})`;

      updateJob(
        id,
        {
          status: "error",
          error: cleanError,
          phaseText: "Échec de la conversion",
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
        phaseText: "Impossible de lancer FFmpeg",
      },
      true
    );
  });

  return job;
}

export function cancelConversionJob(id: string): ConversionJob | null {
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
      phaseText: "Annulé par l'utilisateur",
    },
    true
  );
}

export function deleteConversionJob(id: string, removeFile = false): boolean {
  const state = getState();
  const job = state.jobs.get(id);
  if (!job) return false;

  const proc = state.processes.get(id);
  if (proc) {
    killProcessTree(proc);
    state.processes.delete(id);
  }

  if (removeFile && job.outputPath && fs.existsSync(job.outputPath)) {
    try {
      fs.unlinkSync(job.outputPath);
    } catch {
      // Ignore unlink failure
    }
  }

  state.jobs.delete(id);
  persistJobs();
  return true;
}
