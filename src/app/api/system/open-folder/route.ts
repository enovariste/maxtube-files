import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { NextRequest, NextResponse } from "next/server";
import { ensureDirectory, getDefaultDownloadDir } from "@/lib/binaries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      filePath?: string;
      dirPath?: string;
    };

    const targetFile = body.filePath ? path.resolve(body.filePath) : null;
    const targetDir = body.dirPath
      ? ensureDirectory(body.dirPath)
      : targetFile
      ? path.dirname(targetFile)
      : ensureDirectory(getDefaultDownloadDir());

    if (process.platform === "win32") {
      if (targetFile && fs.existsSync(targetFile)) {
        spawn("explorer.exe", [`/select,${targetFile}`], {
          detached: true,
          stdio: "ignore",
        }).unref();
      } else {
        spawn("explorer.exe", [targetDir], {
          detached: true,
          stdio: "ignore",
        }).unref();
      }
    } else if (process.platform === "darwin") {
      spawn("open", [targetFile && fs.existsSync(targetFile) ? "-R" : targetDir, ...(targetFile && fs.existsSync(targetFile) ? [targetFile] : [])], {
        detached: true,
        stdio: "ignore",
      }).unref();
    } else {
      spawn("xdg-open", [targetDir], {
        detached: true,
        stdio: "ignore",
      }).unref();
    }

    return NextResponse.json({ ok: true, opened: targetFile || targetDir });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Impossible d'ouvrir le dossier local.",
      },
      { status: 500 }
    );
  }
}

