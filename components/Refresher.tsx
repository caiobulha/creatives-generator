"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// recarrega a lista enquanto algum carrossel está sendo escrito
export default function Refresher({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
