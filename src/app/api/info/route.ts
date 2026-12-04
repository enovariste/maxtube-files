import { NextRequest, NextResponse } from "next/server";
import { isValidMediaUrl, normalizeCookiesBrowser } from "@/lib/formatters";
import { fetchVideoInfo } from "@/lib/ytdlp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      url?: string;
      cookiesFromBrowser?: string;
    };
    const url = body.url?.trim() || "";

    if (!url || !isValidMediaUrl(url)) {
      return NextResponse.json(
        {
          error:
            "Veuillez entrer une URL de vidéo valide (YouTube, Facebook, TikTok, Instagram, etc.).",
        },
        { status: 400 }
      );
    }

    const info = await fetchVideoInfo(
      url,
      normalizeCookiesBrowser(body.cookiesFromBrowser)
    );
    return NextResponse.json(info);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erreur lors de l'analyse de la vidéo.",
      },
      { status: 500 }
    );
  }
}

