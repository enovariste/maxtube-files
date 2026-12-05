import { NextRequest, NextResponse } from "next/server";
import {
  cancelConversionJob,
  deleteConversionJob,
  getConversionJobForUser,
} from "@/lib/converter";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireJob(
  id: string
): Promise<{ job: NonNullable<ReturnType<typeof getConversionJobForUser>> } | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }
  const job = getConversionJobForUser(id, user);
  if (!job) {
    return NextResponse.json({ error: "Tâche introuvable." }, { status: 404 });
  }
  return { job };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await requireJob(id);
  if (result instanceof NextResponse) return result;
  return NextResponse.json({ job: result.job });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await requireJob(id);
  if (result instanceof NextResponse) return result;

  const body = (await req.json().catch(() => ({}))) as { action?: string };

  if (body.action === "cancel") {
    const job = cancelConversionJob(id);
    if (!job) {
      return NextResponse.json({ error: "Tâche introuvable." }, { status: 404 });
    }
    return NextResponse.json({ job });
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await requireJob(id);
  if (result instanceof NextResponse) return result;

  const removeFile = req.nextUrl.searchParams.get("removeFile") === "1";
  const ok = deleteConversionJob(id, removeFile);
  if (!ok) {
    return NextResponse.json({ error: "Tâche introuvable." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
