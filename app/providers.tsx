"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { AlertsProvider } from "@/components/AlertsProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AlertsProvider>{children}</AlertsProvider>
    </SessionProvider>
  );
}