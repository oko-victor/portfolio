import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";

async function AdminRequestMarker() {
  await connection();
  return null;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <AdminRequestMarker />
      </Suspense>
      {children}
    </>
  );
}
