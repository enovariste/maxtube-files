import { NextRequest, NextResponse } from "next/server";
import {
  ensureBootstrapAdmin,
  loginUser,
  setSessionCookie,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    ensureBootstrapAdmin();
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };

    if (!body.username || !body.password) {
      return NextResponse.json(
        { error: "Nom d'utilisateur et mot de passe requis." },
        { status: 400 }
      );
    }

    const { user, token } = loginUser(body.username, body.password);

    const res = NextResponse.json({ user });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de se connecter.",
      },
      { status: 401 }
    );
  }
}
