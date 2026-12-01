"use client";

import { useAuthModal } from "./AuthModalContext";

interface OpenAuthButtonProps {
  mode?: "login" | "register";
  nextPath?: string;
  className?: string;
  children: React.ReactNode;
}

export function OpenAuthButton({
  mode = "login",
  nextPath,
  className,
  children,
}: OpenAuthButtonProps) {
  const { openAuthModal } = useAuthModal();
  return (
    <button
      type="button"
      onClick={() => openAuthModal(mode, nextPath)}
      className={className}
    >
      {children}
    </button>
  );
}
