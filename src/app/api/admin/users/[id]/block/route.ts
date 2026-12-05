import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, setUserBlocked } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }
  if (!admin.isAdmin) {
    return NextResponse.json(
      { error: "Réservé aux administrateurs." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { blocked?: boolean };

  const ok = setUserBlocked(id, body.blocked === true);
  if (!ok) {
    return NextResponse.json(
      { error: "Action impossible : administrateur protégé ou utilisateur introuvable." },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true });
}
