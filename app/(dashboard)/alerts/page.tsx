import { Suspense } from "react";
import AlertsContent from "./AlertsContent";
import AlertsSkeleton from "./AlertsSkeleton";

export default function AlertsPage() {
  return (
    <Suspense fallback={<AlertsSkeleton />}>
      <AlertsContent />
    </Suspense>
  );
}