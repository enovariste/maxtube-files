import { NextRequest, NextResponse } from "next/server";
import { getSystemCapabilities } from "@/lib/binaries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const customDir = req.nextUrl.searchParams.get("dir") || undefined;
    const capabilities = await getSystemCapabilities(customDir);
    return NextResponse.json(capabilities);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erreur lors de la vérification système",
      },
      { status: 500 }
    );
  }
}

