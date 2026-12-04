import { NextRequest, NextResponse } from "next/server";
import { isValidYouTubeUrl } from "@/lib/formatters";
import { fetchVideoInfo } from "@/lib/ytdlp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { url?: string };
    const url = body.url?.trim() || "";

    if (!url || !isValidYouTubeUrl(url)) {
      return NextResponse.json(
        {
          error:
            "Veuillez entrer une URL YouTube valide (youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/...).",
        },
        { status: 400 }
      );
    }

    const info = await fetchVideoInfo(url);
    return NextResponse.json(info);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erreur lors de l'analyse de la vidéo YouTube.",
      },
      { status: 500 }
    );
  }
}

