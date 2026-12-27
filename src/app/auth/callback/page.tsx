"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorText } from "@/components/layout/error-text";
import { completeLogin } from "@/lib/auth";

export default function CallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string>();

  useEffect(() => {
    completeLogin().then(
      (returnTo) => router.replace(returnTo),
      (e: Error) => setError(`Login failed: ${e.message}`),
    );
  }, [router]);

  if (!error) return <p>Logging in…</p>;
  return (
    <div className="flex flex-col gap-2">
      <ErrorText error={error} />
      <Link href="/" className="underline">
        Back to start
      </Link>
    </div>
  );
}
