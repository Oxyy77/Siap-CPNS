"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import { useAuthModal } from "./AuthModalContext";

interface SaveTargetButtonProps {
  formasiId: string;
  initialSaved: boolean;
  isLoggedIn: boolean;
  className?: string;
}

export function SaveTargetButton({
  formasiId,
  initialSaved,
  isLoggedIn,
  className,
}: SaveTargetButtonProps) {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    if (!isLoggedIn) {
      openAuthModal("login");
      return;
    }
    setLoading(true);
    try {
      if (saved) {
        const res = await fetch(`/api/targets?formasiId=${formasiId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setSaved(false);
          router.refresh();
        }
      } else {
        const res = await fetch("/api/targets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formasiId }),
        });
        if (res.ok) {
          setSaved(true);
          router.refresh();
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={toggle}
      className={
        className ||
        `py-2.5 px-4 min-h-[44px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
          saved
            ? "bg-pine-tint text-pine border border-pine"
            : "bg-pine hover:bg-pine-hover text-white"
        }`
      }
    >
      {saved ? (
        <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
      ) : (
        <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
      )}
      <span>{saved ? "Tersimpan di Target" : "Simpan ke Target Saya"}</span>
    </button>
  );
}

