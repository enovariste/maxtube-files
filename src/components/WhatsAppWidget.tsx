"use client";

import { useState } from "react";
import { Headphones, MessageCircle, Send, X } from "lucide-react";

const WHATSAPP_NUMBER = "221709540764";
const WHATSAPP_DISPLAY = "+221 70 954 07 64";

const QUICK_REPLIES = [
  "Bonjour, j'ai un problème de téléchargement",
  "Question sur les formats vidéo/audio",
  "Demande d'aide générale",
];

export function WhatsAppWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const openWhatsApp = (text?: string) => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""
      }`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    openWhatsApp(trimmed);
    setMessage("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Chat panel */}
      {open && (
        <div className="wa-panel w-[22rem] max-w-[calc(100vw-2.5rem)] rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-zinc-800/60 bg-white dark:bg-zinc-900 flex flex-col">
          {/* Header */}
          <div className="bg-[#075e54] px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">
                Support MaxTube
              </p>
              <p className="text-[11px] text-emerald-200/90">
                En ligne — répond généralement en quelques minutes
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer la discussion"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="wa-chat-bg px-3 py-4 space-y-2.5 min-h-[10rem]">
            <div className="flex">
              <div className="max-w-[85%] bg-[#dcf8c6] rounded-xl rounded-tl-sm px-3.5 py-2.5 shadow-sm">
                <p className="text-[13px] leading-snug text-zinc-800">
                  Bonjour ! Bienvenue sur MaxTube. Besoin d&apos;aide pour un
                  téléchargement, une conversion MP3 ou un problème de site ?
                  Écrivez-nous, nous répondons sur WhatsApp.
                </p>
                <p className="text-[10px] text-zinc-500 mt-1 text-right">
                  {WHATSAPP_DISPLAY}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  onClick={() => openWhatsApp(reply)}
                  className="text-[11px] px-2.5 py-1.5 rounded-full bg-white border border-zinc-200 text-zinc-600 hover:border-[#25D366] hover:text-[#128c7e] transition-colors cursor-pointer shadow-sm"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="bg-[#f0f2f5] px-3 py-2.5 flex items-center gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
              placeholder="Écrivez votre message..."
              className="flex-1 min-w-0 bg-white border border-zinc-200 rounded-full px-4 py-2 text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-[#25D366]"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!message.trim()}
              aria-label="Envoyer sur WhatsApp"
              className="w-10 h-10 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={open ? "Fermer le chat WhatsApp" : "Discuter sur WhatsApp"}
        aria-label={open ? "Fermer le chat WhatsApp" : "Ouvrir le chat WhatsApp"}
        className={`wa-fab w-14 h-14 rounded-full text-white flex items-center justify-center shadow-lg shadow-emerald-900/40 hover:scale-105 transition-all cursor-pointer ${open ? "bg-zinc-700" : "bg-gradient-to-br from-[#25D366] to-[#128c7e]"
          }`}
      >
        {open ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-7 h-7" />
        )}
      </button>
    </div>
  );
}
