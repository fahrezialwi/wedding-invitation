import { Suspense } from "react";
import { AdminSkeleton, AdminSkeletonFromUrl } from "./skeleton";

export default function Loading() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminSkeletonFromUrl />
    </Suspense>
  );
}
