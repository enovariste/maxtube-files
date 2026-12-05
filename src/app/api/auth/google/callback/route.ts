import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  findOrCreateGoogleUser,
  setSessionCookie,
  type GoogleProfile,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "maxtube_oauth_state";

export async function GET(req: NextRequest) {
  const loginError = (msg: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(msg)}`, req.nextUrl.origin)
    );

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return loginError("Connexion Google non configurée sur le serveur.");
    }

    const { searchParams } = req.nextUrl;
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const oauthError = searchParams.get("error");

    if (oauthError) {
      return loginError("Connexion Google annulée.");
    }
    if (!code || !state) {
      return loginError("Réponse OAuth invalide.");
    }

    // Vérification CSRF du state
    const store = await cookies();
    const savedState = store.get(STATE_COOKIE)?.value;
    if (!savedState || savedState !== state) {
      return loginError("Session OAuth expirée, réessayez.");
    }

    const redirectUri = `${req.nextUrl.origin}/api/auth/google/callback`;

    // Échange du code contre un jeton d'accès
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return loginError("Échec de l'échange du code OAuth.");
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return loginError("Jeton d'accès manquant.");
    }

    // Profil utilisateur Google
    const infoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      { headers: { Authorization: `Bearer ${tokens.access_token}` } }
    );
    if (!infoRes.ok) {
      return loginError("Impossible de récupérer le profil Google.");
    }

    const profile = (await infoRes.json()) as GoogleProfile & {
      email_verified?: boolean;
    };
    if (!profile.email || profile.email_verified === false) {
      return loginError("Adresse e-mail Google non vérifiée.");
    }

    const { token } = findOrCreateGoogleUser({
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
      picture: profile.picture,
    });

    const res = NextResponse.redirect(new URL("/app", req.nextUrl.origin));
    setSessionCookie(res, token);
    res.cookies.set(STATE_COOKIE, "", { maxAge: 0, path: "/" });
    return res;
  } catch {
    return loginError("Erreur lors de la connexion Google.");
  }
}
