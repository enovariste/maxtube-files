"use client";

import { useState, type FormEvent } from "react";
import { Search, ClipboardPaste, X, Loader2, Sparkles, Cookie } from "lucide-react";
import { isValidMediaUrl } from "@/lib/formatters";

interface UrlAnalyzerProps {
  loading: boolean;
  onAnalyze: (url: string) => void;
  error: string | null;
  cookiesBrowser: string;
  onCookiesBrowserChange: (value: string) => void;
}

const BROWSER_OPTIONS = [
  { value: "none", label: "Aucun (accès public)" },
  { value: "chrome", label: "Chrome" },
  { value: "firefox", label: "Firefox" },
  { value: "edge", label: "Edge" },
  { value: "brave", label: "Brave" },
  { value: "opera", label: "Opera" },
  { value: "vivaldi", label: "Vivaldi" },
];

export function UrlAnalyzer({
  loading,
  onAnalyze,
  error,
  cookiesBrowser,
  onCookiesBrowserChange,
}: UrlAnalyzerProps) {
  const [url, setUrl] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setLocalError("Collez un lien vidéo pour commencer.");
      return;
    }
    if (!isValidMediaUrl(trimmed)) {
      setLocalError(
        "Lien non reconnu. Collez une URL http(s) complète (youtube.com, tiktok.com, facebook.com...)."
      );
      return;
    }
    setLocalError(null);
    onAnalyze(trimmed);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setLocalError(null);
        if (isValidMediaUrl(text.trim())) {
          onAnalyze(text.trim());
        }
      }
    } catch {
      setLocalError("Impossible d'accéder au presse-papier. Collez avec Ctrl+V.");
    }
  };

  const displayError = localError || error;

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="relative flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 shadow-xl shadow-black/40 focus-within:border-rose-500/60 transition-colors"
      >
        <div className="relative flex-1 flex items-center">
          <Search className="w-5 h-5 text-zinc-500 ml-3 shrink-0" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="Collez n'importe quel lien vidéo (YouTube, Facebook, TikTok, Instagram, X...)"
            className="w-full bg-transparent px-3 py-3 text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          {url && (
            <button
              type="button"
              onClick={() => {
                setUrl("");
                setLocalError(null);
              }}
              aria-label="Effacer l'URL"
              className="p-1.5 mr-1 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 px-1 pb-1 sm:p-0">
          <button
            type="button"
            onClick={handlePaste}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs sm:text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4 text-zinc-400" />
            Coller
          </button>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyse...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyser
              </>
            )}
          </button>
        </div>
      </form>

      <div className="flex items-center gap-2 px-1 text-xs text-zinc-500">
        <Cookie className="w-3.5 h-3.5 shrink-0" />
        <label htmlFor="cookies-browser" className="shrink-0">
          Cookies navigateur :
        </label>
        <select
          id="cookies-browser"
          value={cookiesBrowser}
          onChange={(e) => onCookiesBrowserChange(e.target.value)}
          className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-rose-500/60 cursor-pointer"
        >
          {BROWSER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="hidden sm:inline truncate">
          pour les sites exigeant une connexion (Vimeo, Facebook privé...)
        </span>
      </div>

      {displayError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
          {displayError}
        </div>
      )}
    </div>
  );
}

