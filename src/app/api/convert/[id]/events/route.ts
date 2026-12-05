import { NextRequest } from "next/server";
import {
  getConversionJobForUser,
  subscribeToConversionJob,
} from "@/lib/converter";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  const initialJob = user ? getConversionJobForUser(id, user) : null;

  if (!initialJob) {
    return new Response(JSON.stringify({ error: "Tâche introuvable." }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const send = (data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      send(initialJob);

      const isTerminal = (status: string) =>
        status === "completed" || status === "error" || status === "cancelled";

      if (isTerminal(initialJob.status)) {
        closed = true;
        controller.close();
        return;
      }

      const unsubscribe = subscribeToConversionJob(id, (job) => {
        send(job);
        if (isTerminal(job.status)) {
          cleanup();
          try {
            controller.close();
          } catch {
            // Already closed
          }
        }
      });

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          cleanup();
        }
      }, 15000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
      };

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
