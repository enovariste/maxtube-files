import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolveYtDlp } from "./binaries";
import { normalizeMediaUrl, type CookiesBrowser } from "./formatters";

const execFileAsync = promisify(execFile);

export interface RawFormat {
  formatId: string;
  ext: string;
  resolution: string;
  width: number | null;
  height: number | null;
  fps: number | null;
  vcodec: string;
  acodec: string;
  hasVideo: boolean;
  hasAudio: boolean;
  tbr: number | null;
  abr: number | null;
  vbr: number | null;
  filesize: number | null;
  isEstimatedSize: boolean;
  formatNote: string;
  dynamicRange: string | null;
}

export interface QualityPreset {
  id: string;
  mode: "video" | "audio";
  label: string;
  badge: string;
  description: string;
  height: number | null;
  fps: number | null;
  ext: string;
  recommendedContainer: "mp4" | "mkv" | "webm" | "mp3" | "m4a" | "opus" | "wav";
  formatSelector: string;
  estimatedBytes: number | null;
  isEstimatedSize: boolean;
  requiresMerge: boolean;
  hdr: boolean;
}

export interface VideoInfo {
  id: string;
  url: string;
  title: string;
  channel: string;
  channelUrl: string | null;
  duration: number | null;
  viewCount: number | null;
  uploadDate: string | null;
  thumbnail: string | null;
  isLive: boolean;
  wasLive: boolean;
  isShort: boolean;
  presets: QualityPreset[];
  audioPresets: QualityPreset[];
  rawFormats: RawFormat[];
}

interface YtDlpJsonFormat {
  format_id?: string;
  ext?: string;
  width?: number;
  height?: number;
  fps?: number;
  vcodec?: string;
  acodec?: string;
  tbr?: number;
  abr?: number;
  vbr?: number;
  filesize?: number;
  filesize_approx?: number;
  format_note?: string;
  dynamic_range?: string;
  protocol?: string;
}

interface YtDlpJsonOutput {
  id?: string;
  webpage_url?: string;
  title?: string;
  uploader?: string;
  channel?: string;
  creator?: string;
  channel_url?: string;
  uploader_url?: string;
  duration?: number;
  view_count?: number;
  upload_date?: string;
  thumbnail?: string;
  thumbnails?: Array<{ url?: string; width?: number; height?: number }>;
  is_live?: boolean;
  was_live?: boolean;
  formats?: YtDlpJsonFormat[];
}

function estimateBytes(
  fmt: YtDlpJsonFormat,
  duration?: number | null
): { bytes: number | null; estimated: boolean } {
  if (typeof fmt.filesize === "number" && fmt.filesize > 0) {
    return { bytes: fmt.filesize, estimated: false };
  }
  if (typeof fmt.filesize_approx === "number" && fmt.filesize_approx > 0) {
    return { bytes: fmt.filesize_approx, estimated: true };
  }
  const bitrate = fmt.tbr || ((fmt.vbr || 0) + (fmt.abr || 0));
  if (bitrate > 0 && duration && duration > 0) {
    return {
      bytes: Math.round(((bitrate * 1000) / 8) * duration),
      estimated: true,
    };
  }
  return { bytes: null, estimated: true };
}

function heightLabel(height: number): { label: string; badge: string } {
  if (height >= 4320) return { label: "8K Ultra HD", badge: "4320p 8K" };
  if (height >= 2160) return { label: "4K Ultra HD", badge: "2160p 4K" };
  if (height >= 1440) return { label: "2K Quad HD", badge: "1440p QHD" };
  if (height >= 1080) return { label: "Full HD", badge: "1080p HD" };
  if (height >= 720) return { label: "HD", badge: "720p HD" };
  if (height >= 480) return { label: "SD Standard", badge: "480p" };
  if (height >= 360) return { label: "Économique", badge: "360p" };
  if (height >= 240) return { label: "Basse", badge: "240p" };
  return { label: "Très basse", badge: `${height}p` };
}

function scoreVideoCodec(vcodec: string): number {
  const vc = vcodec.toLowerCase();
  if (vc.startsWith("avc1") || vc.includes("h264")) return 3;
  if (vc.startsWith("vp9") || vc.startsWith("vp09")) return 2;
  if (vc.startsWith("av01") || vc.includes("av1")) return 1;
  return 0;
}

export async function fetchVideoInfo(
  rawUrl: string,
  cookiesBrowser?: CookiesBrowser | null
): Promise<VideoInfo> {
  const url = normalizeMediaUrl(rawUrl);
  const ytdlp = await resolveYtDlp();
  if (!ytdlp.available) {
    throw new Error(
      "yt-dlp est introuvable sur le système. Vérifiez l'installation de yt-dlp."
    );
  }

  const args = [
    ...ytdlp.prefixArgs,
    "--dump-single-json",
    "--no-warnings",
    "--no-playlist",
    "--skip-download",
  ];
  if (cookiesBrowser) {
    args.push("--cookies-from-browser", cookiesBrowser);
  }
  args.push(url);

  let stdout = "";
  try {
    const result = await execFileAsync(ytdlp.command, args, {
      timeout: 45000,
      maxBuffer: 25 * 1024 * 1024,
    });
    stdout = result.stdout;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Impossible d'analyser cette URL.";
    if (message.includes("Video unavailable") || message.includes("is private")) {
      throw new Error("Cette vidéo est indisponible ou privée.");
    }
    if (message.includes("Sign in to confirm") || message.includes("login required") || message.includes("only works when logged-in")) {
      const hint = cookiesBrowser
        ? ""
        : " Activez l'option « cookies du navigateur » ci-dessous si vous êtes connecté sur ce site.";
      throw new Error(
        `Le site demande une vérification ou une connexion pour cette vidéo.${hint}`
      );
    }
    if (message.includes("cookie")) {
      throw new Error(
        `Impossible de lire les cookies du navigateur (${cookiesBrowser}). Fermez complètement le navigateur puis réessayez, ou choisissez un autre navigateur.`
      );
    }
    if (message.includes("Unsupported URL")) {
      throw new Error(
        "Ce site n'est pas pris en charge par yt-dlp. Essayez un autre lien."
      );
    }
    throw new Error(`Erreur lors de l'analyse de la vidéo : ${message}`);
  }

  const data = JSON.parse(stdout) as YtDlpJsonOutput;
  const duration = typeof data.duration === "number" ? data.duration : null;

  const rawFormats: RawFormat[] = (data.formats || [])
    .filter((f) => f.format_id && f.ext !== "mhtml")
    .map((f) => {
      const vcodec = f.vcodec && f.vcodec !== "none" ? f.vcodec : "none";
      const acodec = f.acodec && f.acodec !== "none" ? f.acodec : "none";
      const hasVideo = vcodec !== "none";
      const hasAudio = acodec !== "none";
      const sizeInfo = estimateBytes(f, duration);
      const height = typeof f.height === "number" && f.height > 0 ? f.height : null;
      const width = typeof f.width === "number" && f.width > 0 ? f.width : null;

      return {
        formatId: f.format_id || "",
        ext: f.ext || "mp4",
        resolution: hasVideo
          ? height
            ? `${width || "?"}x${height}`
            : f.format_note || "Vidéo"
          : "Audio seul",
        width,
        height,
        fps: typeof f.fps === "number" ? Math.round(f.fps) : null,
        vcodec,
        acodec,
        hasVideo,
        hasAudio,
        tbr: typeof f.tbr === "number" ? Math.round(f.tbr) : null,
        abr: typeof f.abr === "number" ? Math.round(f.abr) : null,
        vbr: typeof f.vbr === "number" ? Math.round(f.vbr) : null,
        filesize: sizeInfo.bytes,
        isEstimatedSize: sizeInfo.estimated,
        formatNote: f.format_note || "",
        dynamicRange: f.dynamic_range || null,
      };
    })
    .sort((a, b) => {
      if ((b.height || 0) !== (a.height || 0)) {
        return (b.height || 0) - (a.height || 0);
      }
      return (b.tbr || 0) - (a.tbr || 0);
    });

  // Identify best audio stream for size estimation of video+audio merged streams
  const audioOnlyFormats = rawFormats.filter((f) => !f.hasVideo && f.hasAudio);
  const bestAudio = [...audioOnlyFormats].sort(
    (a, b) => (b.abr || b.tbr || 0) - (a.abr || a.tbr || 0)
  )[0];
  const bestAudioM4a = [...audioOnlyFormats]
    .filter((f) => f.ext === "m4a" || f.acodec.includes("mp4a"))
    .sort((a, b) => (b.abr || b.tbr || 0) - (a.abr || a.tbr || 0))[0];

  const bestAudioBytes = bestAudioM4a?.filesize ?? bestAudio?.filesize ?? null;

  // Group video streams by height
  const heightMap = new Map<number, RawFormat[]>();
  for (const fmt of rawFormats) {
    if (!fmt.hasVideo || !fmt.height) continue;
    const list = heightMap.get(fmt.height) || [];
    list.push(fmt);
    heightMap.set(fmt.height, list);
  }

  const sortedHeights = Array.from(heightMap.keys()).sort((a, b) => b - a);
  const presets: QualityPreset[] = [];

  for (const height of sortedHeights) {
    const candidates = heightMap.get(height) || [];
    // Pick best representative format for size & FPS info
    const sorted = [...candidates].sort((a, b) => {
      const fpsDiff = (b.fps || 0) - (a.fps || 0);
      if (fpsDiff !== 0) return fpsDiff;
      const codecDiff = scoreVideoCodec(b.vcodec) - scoreVideoCodec(a.vcodec);
      if (codecDiff !== 0) return codecDiff;
      return (b.tbr || 0) - (a.tbr || 0);
    });
    const best = sorted[0];
    if (!best) continue;

    const { label, badge } = heightLabel(height);
    const hasHdr = candidates.some(
      (c) => c.dynamicRange && c.dynamicRange !== "SDR"
    );
    const progressive = candidates.find((c) => c.hasVideo && c.hasAudio);

    let estimatedBytes: number | null = null;
    let isEstimatedSize = best.isEstimatedSize;
    if (best.hasAudio) {
      estimatedBytes = best.filesize;
    } else if (best.filesize !== null) {
      estimatedBytes = best.filesize + (bestAudioBytes || 0);
      isEstimatedSize = best.isEstimatedSize || bestAudioBytes === null;
    } else if (progressive?.filesize) {
      estimatedBytes = progressive.filesize;
      isEstimatedSize = progressive.isEstimatedSize;
    }

    const fpsSuffix = best.fps && best.fps > 30 ? ` ${best.fps}fps` : "";
    const hdrSuffix = hasHdr ? " HDR" : "";

    // Prefer compatible streams up to this height with fallback
    const formatSelector = `bestvideo[height<=${height}]+bestaudio/best[height<=${height}]/best`;

    presets.push({
      id: `video-${height}`,
      mode: "video",
      label: `${label}${fpsSuffix}${hdrSuffix}`,
      badge: `${badge}${fpsSuffix}`,
      description: `${best.width || "?"}×${height} • ${best.vcodec.split(".")[0].toUpperCase()} + Audio`,
      height,
      fps: best.fps,
      ext: "mp4",
      recommendedContainer: height > 1080 && best.vcodec.startsWith("vp") ? "mkv" : "mp4",
      formatSelector,
      estimatedBytes,
      isEstimatedSize,
      requiresMerge: !best.hasAudio,
      hdr: hasHdr,
    });
  }

  // Fallback preset if the extractor returned only a combined stream without height metadata
  if (presets.length === 0) {
    presets.push({
      id: "video-best",
      mode: "video",
      label: "Meilleure qualité disponible",
      badge: "BEST",
      description: "Sélection automatique du meilleur flux vidéo et audio",
      height: null,
      fps: null,
      ext: "mp4",
      recommendedContainer: "mp4",
      formatSelector: "bestvideo+bestaudio/best",
      estimatedBytes: null,
      isEstimatedSize: true,
      requiresMerge: true,
      hdr: false,
    });
  }

  // Audio presets
  const baseAudioBytes = bestAudio?.filesize || (duration ? Math.round(((160 * 1000) / 8) * duration) : null);
  const mp3Estimate = duration ? Math.round(((320 * 1000) / 8) * duration) : baseAudioBytes;
  const wavEstimate = duration ? Math.round(176400 * duration) : null;

  const audioPresets: QualityPreset[] = [
    {
      id: "audio-mp3",
      mode: "audio",
      label: "MP3 Haute Qualité",
      badge: "MP3 320k",
      description: "Compatible partout (téléphones, autoradios, lecteurs)",
      height: null,
      fps: null,
      ext: "mp3",
      recommendedContainer: "mp3",
      formatSelector: "bestaudio/best",
      estimatedBytes: mp3Estimate,
      isEstimatedSize: true,
      requiresMerge: false,
      hdr: false,
    },
    {
      id: "audio-m4a",
      mode: "audio",
      label: "M4A / AAC",
      badge: "M4A",
      description: "Audio natif rapide sans ré-encodage lourd",
      height: null,
      fps: null,
      ext: "m4a",
      recommendedContainer: "m4a",
      formatSelector: "bestaudio[ext=m4a]/bestaudio/best",
      estimatedBytes: bestAudioM4a?.filesize ?? baseAudioBytes,
      isEstimatedSize: bestAudioM4a?.isEstimatedSize ?? true,
      requiresMerge: false,
      hdr: false,
    },
    {
      id: "audio-opus",
      mode: "audio",
      label: "OPUS Original",
      badge: "OPUS",
      description: "Qualité audio d'origine maximale sans ré-encodage",
      height: null,
      fps: null,
      ext: "opus",
      recommendedContainer: "opus",
      formatSelector: "bestaudio/best",
      estimatedBytes: bestAudio?.filesize ?? baseAudioBytes,
      isEstimatedSize: bestAudio?.isEstimatedSize ?? true,
      requiresMerge: false,
      hdr: false,
    },
    {
      id: "audio-wav",
      mode: "audio",
      label: "WAV PCM Sans Perte",
      badge: "WAV",
      description: "Audio non compressé pour montage studio",
      height: null,
      fps: null,
      ext: "wav",
      recommendedContainer: "wav",
      formatSelector: "bestaudio/best",
      estimatedBytes: wavEstimate,
      isEstimatedSize: true,
      requiresMerge: false,
      hdr: false,
    },
  ];

  // Pick best thumbnail
  const bestThumb =
    data.thumbnail ||
    (data.thumbnails && data.thumbnails.length > 0
      ? data.thumbnails[data.thumbnails.length - 1]?.url || null
      : null);

  return {
    id: data.id || "",
    url: data.webpage_url || url,
    title: data.title || "Vidéo",
    channel: data.channel || data.uploader || data.creator || "Inconnu",
    channelUrl: data.channel_url || data.uploader_url || null,
    duration,
    viewCount: typeof data.view_count === "number" ? data.view_count : null,
    uploadDate: data.upload_date || null,
    thumbnail: bestThumb,
    isLive: Boolean(data.is_live),
    wasLive: Boolean(data.was_live),
    isShort: (() => {
      try {
        const host = new URL(url).hostname.toLowerCase();
        return (
          (host.includes("youtube.com") || host === "youtu.be") &&
          url.includes("/shorts/")
        );
      } catch {
        return false;
      }
    })(),
    presets,
    audioPresets,
    rawFormats,
  };
}

