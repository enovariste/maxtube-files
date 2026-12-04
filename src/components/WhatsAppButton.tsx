import { MessageCircle } from "lucide-react";

const WHATSAPP_NUMBER = "221709540764";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Discuter avec nous sur WhatsApp (+221 77 954 07 64)"
      aria-label="Ouvrir WhatsApp"
      className="fixed bottom-5 right-5 z-50 inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-emerald-900/40 hover:scale-105 transition-all cursor-pointer"
    >
      <MessageCircle className="w-7 h-7" />
    </a>
  );
}
