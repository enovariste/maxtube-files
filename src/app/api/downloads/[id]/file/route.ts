import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { getJobForUser } from "@/lib/jobs";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_MAP: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mkv": "video/x-matroska",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".opus": "audio/opus",
  ".wav": "audio/wav",
};

function nodeStreamToWebStream(
  nodeStream: fs.ReadStream,
  signal: AbortSignal
): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const onAbort = () => {
        nodeStream.destroy();
      };
      signal.addEventListener("abort", onAbort, { once: true });

      nodeStream.on("data", (chunk: string | Buffer) => {
        const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
        controller.enqueue(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength));
      });

      nodeStream.on("end", () => {
        signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // Ignore already closed
        }
      });

      nodeStream.on("error", (err) => {
        signal.removeEventListener("abort", onAbort);
        try {
          controller.error(err);
        } catch {
          // Ignore
        }
      });
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  const job = user ? getJobForUser(id, user) : null;

  if (!job || job.status !== "completed" || !job.filePath) {
    return new Response(
      JSON.stringify({ error: "Fichier introuvable ou téléchargement non terminé." }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const resolvedPath = path.resolve(job.filePath);
  if (!fs.existsSync(resolvedPath)) {
    return new Response(
      JSON.stringify({ error: "Le fichier local n'existe plus sur le disque." }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const stat = fs.statSync(resolvedPath);
  const totalSize = stat.size;
  const fileName = job.fileName || path.basename(resolvedPath);
  const ext = path.extname(fileName).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";
  const encodedName = encodeURIComponent(fileName);
  const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");

  const baseHeaders: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`,
    "Cache-Control": "no-store",
  };

  const rangeHeader = req.headers.get("range");
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;

    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= totalSize) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const stream = fs.createReadStream(resolvedPath, {
      start,
      end,
      highWaterMark: 1024 * 1024, // 1 MB chunks for high-throughput multi-GB streaming
    });

    return new Response(nodeStreamToWebStream(stream, req.signal), {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Content-Length": String(chunkSize),
      },
    });
  }

  const stream = fs.createReadStream(resolvedPath, {
    highWaterMark: 1024 * 1024,
  });

  return new Response(nodeStreamToWebStream(stream, req.signal), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(totalSize),
    },
  });
}

