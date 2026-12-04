"use client";

import { useState } from "react";
import {
  Download,
  Film,
  Music,
  SlidersHorizontal,
  Clock,
  Eye,
  User,
  Radio,
  Zap,
  Check,
  Loader2,
} from "lucide-react";
import { formatBytes, formatDuration } from "@/lib/formatters";
import type { VideoInfo, QualityPreset, RawFormat } from "@/lib/ytdlp";
import type { OutputContainer } from "@/lib/jobs";

interface VideoPreviewProps {
  video: VideoInfo;
  startingDownload: boolean;
  onStartDownload: (payload: {
    mode: "video" | "audio" | "custom";
    qualityLabel: string;
    container: OutputContainer;
    formatSelector: string;
    autoBrowserDownload: boolean;
  }) => Promise<void>;
}

type TabMode = "video" | "audio" | "raw";

export function VideoPreview({
  video,
  startingDownload,
  onStartDownload,
}: VideoPreviewProps) {
  const [tab, setTab] = useState<TabMode>("video");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    video.presets[0]?.id || "video-best"
  );
  const [videoContainer, setVideoContainer] = useState<"mp4" | "mkv" | "webm">(
    video.presets[0]?.recommendedContainer === "mkv" ? "mkv" : "mp4"
  );
  const [selectedAudioId, setSelectedAudioId] = useState<string>(
    video.audioPresets[0]?.id || "audio-mp3"
  );
  const [autoBrowserDownload, setAutoBrowserDownload] = useState(false);

  const activeVideoPreset: QualityPreset | undefined =
    video.presets.find((p) => p.id === selectedPresetId) || video.presets[0];

  const activeAudioPreset: QualityPreset | undefined =
    video.audioPresets.find((p) => p.id === selectedAudioId) || video.audioPresets[0];

  const handleVideoDownload = async () => {
    if (!activeVideoPreset) return;
    await onStartDownload({
      mode: "video",
      qualityLabel: activeVideoPreset.badge,
      container: videoContainer,
      formatSelector: activeVideoPreset.formatSelector,
      autoBrowserDownload,
    });
  };

  const handleAudioDownload = async () => {
    if (!activeAudioPreset) return;
    await onStartDownload({
      mode: "audio",
      qualityLabel: activeAudioPreset.badge,
      container: activeAudioPreset.recommendedContainer,
      formatSelector: activeAudioPreset.formatSelector,
      autoBrowserDownload,
    });
  };

  const handleRawDownload = async (fmt: RawFormat) => {
    const label = fmt.hasVideo
      ? `${fmt.height ? fmt.height + "p" : fmt.resolution} (${fmt.formatId})`
      : `Audio ${fmt.ext.toUpperCase()} (${fmt.formatId})`;
    const container: OutputContainer =
      fmt.ext === "webm"
        ? "webm"
        : fmt.ext === "m4a"
        ? "m4a"
        : fmt.ext === "opus"
        ? "opus"
        : "mp4";

    await onStartDownload({
      mode: "custom",
      qualityLabel: label,
      container: fmt.hasVideo ? (fmt.ext === "webm" ? "webm" : "mp4") : container,
      formatSelector: fmt.hasVideo && !fmt.hasAudio ? `${fmt.formatId}+bestaudio/best` : fmt.formatId,
      autoBrowserDownload,
    });
  };

  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/70 backdrop-blur-md overflow-hidden shadow-2xl shadow-black/50">
      {/* Header video info */}
      <div className="p-5 sm:p-6 flex flex-col md:flex-row gap-5 border-b border-zinc-800/80">
        <div className="relative w-full md:w-72 aspect-video rounded-2xl overflow-hidden bg-zinc-950 shrink-0 border border-zinc-800">
          {video.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600">
              <Film className="w-10 h-10" />
            </div>
          )}

          {video.duration !== null && (
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-xs font-mono font-medium text-white backdrop-blur-sm">
              {formatDuration(video.duration)}
            </span>
          )}

          <div className="absolute top-2 left-2 flex gap-1.5">
            {video.isShort && (
              <span className="px-2 py-0.5 rounded-md bg-rose-600/90 text-[11px] font-semibold text-white">
                SHORTS
              </span>
            )}
            {(video.isLive || video.wasLive) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600/90 text-[11px] font-semibold text-white">
                <Radio className="w-3 h-3" />
                {video.isLive ? "EN DIRECT" : "REDIFFUSION"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 min-w-0 flex-1">
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-zinc-50 leading-snug line-clamp-2">
              {video.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-300 font-medium">
                <User className="w-4 h-4 text-rose-400" />
                {video.channel}
              </span>
              {video.duration !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-zinc-500" />
                  {formatDuration(video.duration)}
                </span>
              )}
              {video.viewCount !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-zinc-500" />
                  {video.viewCount.toLocaleString("fr-FR")} vues
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="inline-flex p-1 rounded-xl bg-zinc-950/90 border border-zinc-800">
              <button
                type="button"
                onClick={() => setTab("video")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  tab === "video"
                    ? "bg-rose-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Film className="w-4 h-4" />
                Vidéo + Audio
              </button>
              <button
                type="button"
                onClick={() => setTab("audio")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  tab === "audio"
                    ? "bg-rose-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Music className="w-4 h-4" />
                Audio seul
              </button>
              <button
                type="button"
                onClick={() => setTab("raw")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  tab === "raw"
                    ? "bg-rose-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Tous les flux ({video.rawFormats.length})
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoBrowserDownload}
                onChange={(e) => setAutoBrowserDownload(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-rose-500"
              />
              Télécharger aussi via le navigateur à la fin
            </label>
          </div>
        </div>
      </div>

      {/* Formats section */}
      <div className="p-5 sm:p-6">
        {tab === "video" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {video.presets.map((preset) => {
                const selected = activeVideoPreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      if (preset.recommendedContainer === "mkv") {
                        setVideoContainer("mkv");
                      } else {
                        setVideoContainer("mp4");
                      }
                    }}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? "border-rose-500 bg-rose-500/10 shadow-lg shadow-rose-950/30"
                        : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-sm text-zinc-100">
                        {preset.badge}
                        {preset.hdr && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                            HDR
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-mono text-zinc-300">
                        {preset.estimatedBytes
                          ? `${preset.isEstimatedSize ? "~" : ""}${formatBytes(preset.estimatedBytes)}`
                          : "Taille auto"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <span className="truncate">{preset.label}</span>
                      {selected && <Check className="w-4 h-4 text-rose-400 shrink-0" />}
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500 truncate">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-zinc-800/80">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-zinc-400 mr-1">Conteneur de sortie :</span>
                {(["mp4", "mkv", "webm"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setVideoContainer(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold uppercase border transition-colors cursor-pointer ${
                      videoContainer === c
                        ? "border-rose-500 bg-rose-500/15 text-rose-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    .{c}
                  </button>
                ))}
                <span className="text-[11px] text-zinc-500 ml-1">
                  {videoContainer === "mp4"
                    ? "Compatibilité universelle"
                    : videoContainer === "mkv"
                    ? "Idéal 4K/8K très lourds sans perte"
                    : "Format web natif"}
                </span>
              </div>

              <button
                type="button"
                disabled={startingDownload || !activeVideoPreset}
                onClick={handleVideoDownload}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all cursor-pointer disabled:opacity-60"
              >
                {startingDownload ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Télécharger {activeVideoPreset?.badge} ({videoContainer.toUpperCase()})
              </button>
            </div>
          </div>
        )}

        {tab === "audio" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {video.audioPresets.map((preset) => {
                const selected = activeAudioPreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedAudioId(preset.id)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? "border-rose-500 bg-rose-500/10 shadow-lg shadow-rose-950/30"
                        : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-zinc-100">
                        {preset.badge}
                      </span>
                      <span className="text-xs font-mono text-zinc-300">
                        {preset.estimatedBytes
                          ? `~${formatBytes(preset.estimatedBytes)}`
                          : "Auto"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{preset.label}</p>
                    <p className="mt-1 text-[11px] text-zinc-500">{preset.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-zinc-800/80">
              <button
                type="button"
                disabled={startingDownload || !activeAudioPreset}
                onClick={handleAudioDownload}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all cursor-pointer disabled:opacity-60"
              >
                {startingDownload ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Music className="w-4 h-4" />
                )}
                Extraire en {activeAudioPreset?.badge}
              </button>
            </div>
          </div>
        )}

        {tab === "raw" && (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Pour les flux vidéo sans piste audio intégrée, MaxTube associe automatiquement la meilleure piste audio via FFmpeg.
            </p>
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 text-zinc-400 uppercase">
                  <tr>
                    <th className="px-3.5 py-2.5">ID</th>
                    <th className="px-3.5 py-2.5">Type / Résolution</th>
                    <th className="px-3.5 py-2.5">Ext</th>
                    <th className="px-3.5 py-2.5">Codecs</th>
                    <th className="px-3.5 py-2.5">Débit</th>
                    <th className="px-3.5 py-2.5">Poids</th>
                    <th className="px-3.5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 bg-zinc-900/40">
                  {video.rawFormats.map((fmt) => (
                    <tr key={fmt.formatId} className="hover:bg-zinc-800/40">
                      <td className="px-3.5 py-2.5 font-mono text-zinc-300">
                        {fmt.formatId}
                      </td>
                      <td className="px-3.5 py-2.5 text-zinc-200 font-medium">
                        {fmt.resolution}
                        {fmt.fps ? ` • ${fmt.fps}fps` : ""}
                        {fmt.formatNote ? ` (${fmt.formatNote})` : ""}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono uppercase text-zinc-300">
                        {fmt.ext}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-zinc-400">
                        {fmt.vcodec !== "none" ? fmt.vcodec.split(".")[0] : "—"} /{" "}
                        {fmt.acodec !== "none" ? fmt.acodec.split(".")[0] : "muet"}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-zinc-400">
                        {fmt.tbr ? `${fmt.tbr} kbps` : "—"}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-zinc-200">
                        {fmt.filesize
                          ? `${fmt.isEstimatedSize ? "~" : ""}${formatBytes(fmt.filesize)}`
                          : "Inconnu"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={startingDownload}
                          onClick={() => handleRawDownload(fmt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-rose-600 text-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Zap className="w-3 h-3" />
                          Télécharger
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

