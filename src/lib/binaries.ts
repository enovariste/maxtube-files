import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface ResolvedBinary {
  command: string;
  prefixArgs: string[];
  available: boolean;
  version?: string;
  location?: string;
}

export interface SystemCapabilities {
  ytdlp: ResolvedBinary;
  ffmpeg: {
    available: boolean;
    location?: string;
    version?: string;
  };
  defaultDownloadDir: string;
  diskFreeBytes: number | null;
}

function fileExists(filePath: string): boolean {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

async function whereExecutable(name: string): Promise<string | null> {
  const tool = process.platform === "win32" ? "where.exe" : "which";
  try {
    const { stdout } = await execFileAsync(tool, [name], { timeout: 3000 });
    const first = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean);
    return first && fileExists(first) ? first : null;
  } catch {
    return null;
  }
}

function findWingetFfmpeg(): string | null {
  if (process.platform !== "win32") return null;
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;

  const wingetLink = path.join(localAppData, "Microsoft", "WinGet", "Links", "ffmpeg.exe");
  if (fileExists(wingetLink)) return wingetLink;

  const packagesDir = path.join(localAppData, "Microsoft", "WinGet", "Packages");
  try {
    const dirs = fs.readdirSync(packagesDir, { withFileTypes: true });
    for (const d of dirs) {
      if (!d.isDirectory() || !d.name.toLowerCase().includes("ffmpeg")) continue;
      const pkgRoot = path.join(packagesDir, d.name);
      const children = fs.readdirSync(pkgRoot, { withFileTypes: true });
      for (const child of children) {
        if (!child.isDirectory()) continue;
        const candidate = path.join(pkgRoot, child.name, "bin", "ffmpeg.exe");
        if (fileExists(candidate)) return candidate;
      }
      const directBin = path.join(pkgRoot, "bin", "ffmpeg.exe");
      if (fileExists(directBin)) return directBin;
    }
  } catch {
    // Ignore directory scan errors
  }

  return null;
}

export async function resolveYtDlp(): Promise<ResolvedBinary> {
  const candidates: string[] = [];
  if (process.env.YTDLP_PATH) candidates.push(process.env.YTDLP_PATH);
  candidates.push(path.join(process.cwd(), "bin", process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp"));

  const onPath = await whereExecutable("yt-dlp");
  if (onPath) candidates.push(onPath);

  if (process.platform === "win32") {
    candidates.push("C:\\Python315\\Scripts\\yt-dlp.exe");
    candidates.push("C:\\Python314\\Scripts\\yt-dlp.exe");
    candidates.push("C:\\Python313\\Scripts\\yt-dlp.exe");
    candidates.push("C:\\Python312\\Scripts\\yt-dlp.exe");
  }

  for (const candidate of candidates) {
    if (!fileExists(candidate)) continue;
    try {
      const { stdout } = await execFileAsync(candidate, ["--version"], { timeout: 5000 });
      return {
        command: candidate,
        prefixArgs: [],
        available: true,
        version: stdout.trim(),
        location: candidate,
      };
    } catch {
      // Try next candidate
    }
  }

  // Fallback to python -m yt_dlp
  for (const py of ["python", "python3", "py"]) {
    try {
      const { stdout } = await execFileAsync(py, ["-m", "yt_dlp", "--version"], { timeout: 5000 });
      return {
        command: py,
        prefixArgs: ["-m", "yt_dlp"],
        available: true,
        version: stdout.trim(),
        location: `${py} -m yt_dlp`,
      };
    } catch {
      // Try next python command
    }
  }

  return {
    command: "yt-dlp",
    prefixArgs: [],
    available: false,
  };
}

export async function resolveFfmpeg(): Promise<{
  available: boolean;
  location?: string;
  version?: string;
}> {
  const candidates: string[] = [];
  if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH);
  candidates.push(path.join(process.cwd(), "bin", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"));

  const onPath = await whereExecutable("ffmpeg");
  if (onPath) candidates.push(onPath);

  const wingetPath = findWingetFfmpeg();
  if (wingetPath) candidates.push(wingetPath);

  if (process.platform === "win32") {
    candidates.push("C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe");
    candidates.push("C:\\ffmpeg\\bin\\ffmpeg.exe");
  }

  for (const candidate of candidates) {
    if (!fileExists(candidate)) continue;
    try {
      const { stdout } = await execFileAsync(candidate, ["-version"], { timeout: 5000 });
      const firstLine = stdout.split(/\r?\n/)[0]?.trim();
      return {
        available: true,
        location: candidate,
        version: firstLine,
      };
    } catch {
      // Try next
    }
  }

  return { available: false };
}

export function getDefaultDownloadDir(): string {
  const configured = process.env.MAXTUBE_DOWNLOAD_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.join(os.homedir(), "Downloads", "MaxTube");
}

export function ensureDirectory(dirPath: string): string {
  const resolved = path.resolve(dirPath);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

export async function getDiskFreeBytes(targetDir: string): Promise<number | null> {
  try {
    const resolved = ensureDirectory(targetDir);
    const stats = fs.statfsSync(resolved);
    return stats.bavail * stats.bsize;
  } catch {
    return null;
  }
}

export async function getSystemCapabilities(customDir?: string): Promise<SystemCapabilities> {
  const defaultDownloadDir = getDefaultDownloadDir();
  const targetDir = customDir?.trim() ? path.resolve(customDir.trim()) : defaultDownloadDir;

  const [ytdlp, ffmpeg, diskFreeBytes] = await Promise.all([
    resolveYtDlp(),
    resolveFfmpeg(),
    getDiskFreeBytes(targetDir),
  ]);

  return {
    ytdlp,
    ffmpeg,
    defaultDownloadDir,
    diskFreeBytes,
  };
}

