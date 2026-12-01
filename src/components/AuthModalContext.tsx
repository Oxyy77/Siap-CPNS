"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { AuthModal } from "./AuthModal";

interface AuthModalContextValue {
  openAuthModal: (mode?: "login" | "register", nextPath?: string) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue>({
  openAuthModal: () => {},
  closeAuthModal: () => {},
});

export function useAuthModal() {
  return useContext(AuthModalContext);
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [nextPath, setNextPath] = useState<string | undefined>(undefined);

  const openAuthModal = useCallback(
    (initialMode: "login" | "register" = "login", targetPath?: string) => {
      setMode(initialMode);
      setNextPath(targetPath);
      setOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setOpen(false);
  }, []);

  return (
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal }}>
      {children}
      <AuthModal
        open={open}
        initialMode={mode}
        nextPath={nextPath}
        onClose={closeAuthModal}
      />
    </AuthModalContext.Provider>
  );
}
