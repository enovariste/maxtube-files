import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "maxtube_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 jours

export interface UserRecord {
  id: string;
  username: string;
  email: string | null;
  avatarUrl?: string | null;
  passwordHash: string; // "salt:hash" en hexadécimal ou hash bcrypt
  isAdmin: boolean;
  isBlocked?: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  sessionToken: string | null;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string | null;
  avatarUrl?: string | null;
  isAdmin: boolean;
  isBlocked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

const DATA_DIR = path.join(os.homedir(), ".maxtube");
const USERS_PATH = path.join(DATA_DIR, "users.json");

function loadUsers(): UserRecord[] {
  try {
    if (!fs.existsSync(USERS_PATH)) return [];
    const raw = fs.readFileSync(USERS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserRecord[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: UserRecord[]): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(USERS_PATH, JSON.stringify(users, null, 2), "utf-8");
  } catch {
    // Non-fatal persistence error
  }
}

function toPublic(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    isAdmin: user.isAdmin,
    isBlocked: user.isBlocked === true,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  try {
    // Hash bcrypt externe ($2a$/$2b$) — ex. compte admin provisionné manuellement
    if (stored.startsWith("$2")) {
      return bcrypt.compareSync(password, stored);
    }
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return (
      candidate.length === expected.length &&
      crypto.timingSafeEqual(candidate, expected)
    );
  } catch {
    return false;
  }
}

function validateUsername(username: string): string | null {
  if (username.length < 3 || username.length > 30) {
    return "Le nom d'utilisateur doit contenir entre 3 et 30 caractères.";
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    return "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, points, tirets et underscores.";
  }
  return null;
}

export interface RegisterInput {
  username: string;
  email?: string;
  password: string;
}

export function registerUser(input: RegisterInput): {
  user: PublicUser;
  token: string;
} {
  const username = input.username.trim();
  const usernameError = validateUsername(username);
  if (usernameError) throw new Error(usernameError);

  if (input.password.length < 6) {
    throw new Error("Le mot de passe doit contenir au moins 6 caractères.");
  }

  const users = loadUsers();
  const exists = users.some(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
  if (exists) {
    throw new Error("Ce nom d'utilisateur est déjà pris.");
  }

  const email = input.email?.trim() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Adresse e-mail invalide.");
  }

  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date().toISOString();
  const record: UserRecord = {
    id: crypto.randomUUID(),
    username,
    email,
    passwordHash: hashPassword(input.password),
    isAdmin: false, // Les admins sont provisionnés via variables d'environnement
    isBlocked: false,
    createdAt: now,
    lastLoginAt: now,
    sessionToken: token,
  };

  users.push(record);
  saveUsers(users);

  return { user: toPublic(record), token };
}

export function loginUser(username: string, password: string): {
  user: PublicUser;
  token: string;
} {
  const users = loadUsers();
  const user = users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Nom d'utilisateur ou mot de passe incorrect.");
  }
  if (user.isBlocked) {
    throw new Error("Ce compte a été bloqué par un administrateur.");
  }

  user.sessionToken = crypto.randomBytes(32).toString("hex");
  user.lastLoginAt = new Date().toISOString();
  saveUsers(users);

  return { user: toPublic(user), token: user.sessionToken };
}

export function logoutByToken(token: string): void {
  const users = loadUsers();
  const user = users.find((u) => u.sessionToken === token);
  if (user) {
    user.sessionToken = null;
    saveUsers(users);
  }
}

export function listUsers(): PublicUser[] {
  return loadUsers()
    .map(toPublic)
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

/**
 * Provisionne le compte administrateur défini par variables d'environnement.
 * Appelé paresseusement : crée le compte s'il n'existe pas, et garantit
 * qu'il possède bien le rôle admin s'il existe déjà.
 */
export function getUserById(id: string): UserRecord | null {
  return loadUsers().find((u) => u.id === id) || null;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

/**
 * Connecte un utilisateur via son compte Google : rattache le compte
 * existant par e-mail ou en crée un nouveau (sans mot de passe local).
 */
export function findOrCreateGoogleUser(profile: GoogleProfile): {
  user: PublicUser;
  token: string;
} {
  const email = profile.email.toLowerCase();
  const users = loadUsers();
  const now = new Date().toISOString();

  const user = users.find((u) => u.email?.toLowerCase() === email);

  if (user) {
    if (profile.picture && user.avatarUrl !== profile.picture) {
      user.avatarUrl = profile.picture;
    }
    user.sessionToken = crypto.randomBytes(32).toString("hex");
    user.lastLoginAt = now;
    saveUsers(users);
    return { user: toPublic(user), token: user.sessionToken };
  }

  const base =
    (profile.name || email.split("@")[0])
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 20) || "user";

  let username = base;
  let suffix = 1;
  while (
    users.some((u) => u.username.toLowerCase() === username.toLowerCase())
  ) {
    suffix += 1;
    username = `${base}${suffix}`;
  }

  const sessionToken = crypto.randomBytes(32).toString("hex");
  const record: UserRecord = {
    id: crypto.randomUUID(),
    username,
    email,
    avatarUrl: profile.picture || null,
    passwordHash: hashPassword(crypto.randomBytes(24).toString("hex")), // inutilisable
    isAdmin: false,
    isBlocked: false,
    createdAt: now,
    lastLoginAt: now,
    sessionToken,
  };

  users.push(record);
  saveUsers(users);

  return { user: toPublic(record), token: sessionToken };
}

export function setUserPassword(id: string, newPassword: string): boolean {
  if (newPassword.length < 6) return false;
  const users = loadUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return false;
  user.passwordHash = hashPassword(newPassword);
  saveUsers(users);
  return true;
}

export function setUserBlocked(id: string, blocked: boolean): boolean {
  const users = loadUsers();
  const user = users.find((u) => u.id === id);
  // Les administrateurs ne peuvent jamais être bloqués
  if (!user || user.isAdmin) return false;
  user.isBlocked = blocked;
  if (blocked) {
    user.sessionToken = null; // Déconnexion immédiate
  }
  saveUsers(users);
  return true;
}

export function deleteUserAccount(id: string): boolean {
  const users = loadUsers();
  const user = users.find((u) => u.id === id);
  // Les administrateurs ne peuvent jamais être supprimés
  if (!user || user.isAdmin) return false;
  saveUsers(users.filter((u) => u.id !== id));
  return true;
}

export function ensureBootstrapAdmin(): void {
  const username = process.env.MAXTUBE_ADMIN_USERNAME?.trim();
  const password = process.env.MAXTUBE_ADMIN_PASSWORD;
  if (!username || !password) return;

  const users = loadUsers();
  const existing = users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );

  if (existing) {
    if (!existing.isAdmin) {
      existing.isAdmin = true;
      saveUsers(users);
    }
    return;
  }

  const now = new Date().toISOString();
  users.push({
    id: crypto.randomUUID(),
    username,
    email: null,
    passwordHash: hashPassword(password),
    isAdmin: true,
    isBlocked: false,
    createdAt: now,
    lastLoginAt: null,
    sessionToken: null,
  });
  saveUsers(users);
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = loadUsers().find((u) => u.sessionToken === token);
  if (!user || user.isBlocked) return null;
  return toPublic(user);
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false, // Application 100% locale en HTTP
    maxAge: SESSION_MAX_AGE_SEC,
    path: "/",
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}
