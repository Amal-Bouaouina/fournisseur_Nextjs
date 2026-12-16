"use client";

import {
  createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { ALERTS_CHANGED } from "@/lib/alerts-events";

export type LatestAlert = {
  id: string;
  message: string;
  severity: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  supplierId?: string | null;
  supplier?: { name: string } | null;
};

type Ctx = {
  unread: number;
  urgent: number;
  latest: LatestAlert[];
  hasNew: boolean;
  clearNew: () => void;
  refreshNow: () => Promise<void>;
};

const AlertsContext = createContext<Ctx>({
  unread: 0,
  urgent: 0,
  latest: [],
  hasNew: false,
  clearNew: () => {},
  refreshNow: async () => {},
});

export const useAlerts = () => useContext(AlertsContext);

const POLL_MS = 15000;

export function AlertsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const sigRef = useRef<string | null>(null);

  const [unread, setUnread] = useState(0);
  const [urgent, setUrgent] = useState(0);
  const [latest, setLatest] = useState<LatestAlert[]>([]);
  const [hasNew, setHasNew] = useState(false);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  const loadLatest = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts/latest", { cache: "no-store" });
      if (res.ok) setLatest(await res.json());
    } catch {}
  }, []);

  const refreshPageIfNeeded = useCallback(() => {
    if (pathRef.current?.startsWith("/alerts")) router.refresh();
  }, [router]);

  const apply = useCallback(
    async (data: { unread: number; urgent: number; sig: string }) => {
      setUnread(data.unread);
      setUrgent(data.urgent);

      if (sigRef.current !== data.sig) {
        const isFirst = sigRef.current === null;
        const previousUnread = sigRef.current ? Number(sigRef.current.split(":")[0]) : 0;
        sigRef.current = data.sig;

        await loadLatest();
        if (!isFirst) {
          refreshPageIfNeeded();
          if (data.unread > previousUnread) setHasNew(true);
        }
      }
    },
    [loadLatest, refreshPageIfNeeded]
  );

  const refreshNow = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts/unread-count", { cache: "no-store" });
      if (res.ok) {
        const { unread, urgent } = await res.json();
        setUnread(unread);
        setUrgent(urgent);
      }
    } catch {}
    await loadLatest();
    refreshPageIfNeeded();
  }, [loadLatest, refreshPageIfNeeded]);

  // SSE avec repli automatique en polling
  useEffect(() => {
    let es: EventSource | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;
    let stopped = false;

    const startPolling = () => {
      if (poll || stopped) return;
      const run = async () => {
        if (document.visibilityState !== "visible") return;
        try {
          const res = await fetch("/api/alerts/unread-count", { cache: "no-store" });
          if (res.ok) {
            const { unread, urgent } = await res.json();
            await apply({ unread, urgent, sig: `${unread}:${urgent}` });
          }
        } catch {}
      };
      run();
      poll = setInterval(run, POLL_MS);
    };

    const stopPolling = () => {
      if (poll) clearInterval(poll);
      poll = null;
    };

    const connect = () => {
      if (stopped || typeof EventSource === "undefined") {
        startPolling();
        return;
      }
      es = new EventSource("/api/alerts/stream");

      es.addEventListener("alerts", (e) => {
        stopPolling();
        try {
          apply(JSON.parse((e as MessageEvent).data));
        } catch {}
      });

      es.onerror = () => {
        // EventSource tente de se reconnecter seul ; en attendant, on poll
        startPolling();
      };
    };

    connect();

    const onLocalChange = () => refreshNow();
    const onFocus = () => refreshNow();
    window.addEventListener(ALERTS_CHANGED, onLocalChange);
    window.addEventListener("focus", onFocus);

    return () => {
      stopped = true;
      es?.close();
      stopPolling();
      window.removeEventListener(ALERTS_CHANGED, onLocalChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [apply, refreshNow]);

  return (
    <AlertsContext.Provider
      value={{ unread, urgent, latest, hasNew, clearNew: () => setHasNew(false), refreshNow }}
    >
      {children}
    </AlertsContext.Provider>
  );
}