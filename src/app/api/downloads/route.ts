import { NextRequest, NextResponse } from "next/server";
import { isValidMediaUrl, normalizeCookiesBrowser } from "@/lib/formatters";
import { getSessionUser } from "@/lib/auth";
import {
  listJobsForUser,
  startDownloadJob,
  type CreateDownloadRequest,
  type OutputContainer,
} from "@/lib/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_CONTAINERS = new Set<OutputContainer>([
  "mp4",
  "mkv",
  "webm",
  "mp3",
  "m4a",
  "opus",
  "wav",
]);

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Connexion requise." },
      { status: 401 }
    );
  }
  return NextResponse.json({ jobs: listJobsForUser(user) });
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Connexion requise. Créez un compte gratuit pour télécharger des vidéos." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Partial<CreateDownloadRequest>;

    if (!body.url || !isValidMediaUrl(body.url)) {
      return NextResponse.json(
        { error: "URL de vidéo invalide." },
        { status: 400 }
      );
    }

    const container = body.container || "mp4";
    if (!ALLOWED_CONTAINERS.has(container)) {
      return NextResponse.json(
        { error: "Format de conteneur non pris en charge." },
        { status: 400 }
      );
    }

    const job = await startDownloadJob({
      url: body.url,
      videoId: body.videoId,
      title: body.title,
      thumbnail: body.thumbnail,
      channel: body.channel,
      duration: body.duration,
      mode: body.mode || "video",
      qualityLabel: body.qualityLabel || container.toUpperCase(),
      container,
      formatSelector: body.formatSelector || "bestvideo+bestaudio/best",
      outputDir: body.outputDir,
      cookiesFromBrowser: normalizeCookiesBrowser(body.cookiesFromBrowser),
      userId: sessionUser.id,
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de démarrer le téléchargement.",
      },
      { status: 500 }
    );
  }
}

