"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PasswordRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/profile");
  }, [router]);

  return (
    <div className="p-6 text-center text-sm text-slate-500">
      Mengalihkan ke halaman profil...
    </div>
  );
}