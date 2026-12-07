import { Suspense } from "react";
import { AdminSkeleton, AdminSkeletonFromUrl } from "@/app/admin/_components/skeleton";

export default function Loading() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminSkeletonFromUrl />
    </Suspense>
  );
}
