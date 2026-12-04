import { NextRequest, NextResponse } from "next/server";
import {
  cancelConversionJob,
  deleteConversionJob,
  getConversionJob,
} from "@/lib/converter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const job = getConversionJob(id);
  if (!job) {
    return NextResponse.json({ error: "Tâche introuvable." }, { status: 404 });
  }
  return NextResponse.json({ job });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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
  const removeFile = req.nextUrl.searchParams.get("removeFile") === "1";
  const ok = deleteConversionJob(id, removeFile);
  if (!ok) {
    return NextResponse.json({ error: "Tâche introuvable." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
