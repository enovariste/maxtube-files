import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, setUserPassword } from "@/lib/auth";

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
  const body = (await req.json().catch(() => ({}))) as {
    password?: string;
  };

  if (!body.password || body.password.length < 6) {
    return NextResponse.json(
      { error: "Le mot de passe doit contenir au moins 6 caractères." },
      { status: 400 }
    );
  }

  const ok = setUserPassword(id, body.password);
  if (!ok) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
