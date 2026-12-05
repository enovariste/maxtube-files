import { NextRequest, NextResponse } from "next/server";
import {
  listConversionJobsForUser,
  startConversionJob,
  type CreateConversionRequest,
} from "@/lib/converter";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Connexion requise." },
      { status: 401 }
    );
  }
  return NextResponse.json({ jobs: listConversionJobsForUser(user) });
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Connexion requise. Créez un compte gratuit pour convertir des vidéos." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Partial<CreateConversionRequest>;

    if (!body.filePath || typeof body.filePath !== "string") {
      return NextResponse.json(
        { error: "Chemin du fichier vidéo requis." },
        { status: 400 }
      );
    }

    const job = await startConversionJob({
      filePath: body.filePath,
      bitrateKbps: body.bitrateKbps,
      userId: sessionUser.id,
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de démarrer la conversion.",
      },
      { status: 500 }
    );
  }
}
