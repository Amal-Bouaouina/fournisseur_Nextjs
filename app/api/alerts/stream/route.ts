import { prisma } from "@/lib/prisma";

const CHECK_EVERY_MS = 3000;
const HEARTBEAT_MS = 25000;

export async function GET(req: Request) {
  const encoder = new TextEncoder();
  let last = "";
  let timer: ReturnType<typeof setInterval> | undefined;
  let beat: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const cleanup = () => {
    closed = true;
    if (timer) clearInterval(timer);
    if (beat) clearInterval(beat);
  };

  const stream = new ReadableStream({
    async start(controller) {
      const write = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const send = (event: string, data: unknown) =>
        write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      const tick = async () => {
        if (closed) return;
        try {
          const [unread, urgent, agg] = await Promise.all([
            prisma.alert.count({ where: { isRead: false } }),
            prisma.alert.count({
              where: { isRead: false, severity: { in: ["CRITIQUE", "HAUTE"] } },
            }),
            prisma.alert.aggregate({ _count: { _all: true }, _max: { createdAt: true } }),
          ]);

          const sig = `${unread}:${urgent}:${agg._count._all}:${agg._max.createdAt?.getTime() ?? 0}`;
          if (sig !== last) {
            last = sig;
            send("alerts", { unread, urgent, sig });
          }
        } catch {
          // on ignore, le prochain tick réessaiera
        }
      };

      write("retry: 5000\n\n");
      await tick();
      timer = setInterval(tick, CHECK_EVERY_MS);
      beat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      cleanup();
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