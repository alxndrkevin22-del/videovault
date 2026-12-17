"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  gender?: string | null;
  domicile?: string | null;
  ageGroup?: string | null;
  role: string;
}

interface AppContextValue {
  user: UserInfo | null;
  ownedVideoIds: string[];
  loadingAuth: boolean;
  cartIds: string[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshAuth: () => Promise<void>;
  toggleCartItem: (videoId: string) => void;
  addManyToCart: (videoIds: string[]) => void;
  removeFromCart: (videoId: string) => void;
  clearCart: () => void;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);
const CART_STORAGE_KEY = "vv_cart_ids";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [ownedVideoIds, setOwnedVideoIds] = useState<string[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserInfo | null;
          ownedVideoIds: string[];
        };
        setUser(data.user);
        setOwnedVideoIds(data.ownedVideoIds || []);
        if (data.ownedVideoIds?.length) {
          setCartIds((prev) =>
            prev.filter((id) => !data.ownedVideoIds.includes(id))
          );
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCartIds(parsed.filter((x): x is string => typeof x === "string"));
        }
      }
    } catch {
      // ignore
    }
    refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
    } catch {
      // ignore
    }
  }, [cartIds]);

  const toggleCartItem = useCallback((videoId: string) => {
    setCartIds((prev) => {
      if (prev.includes(videoId)) {
        return prev.filter((id) => id !== videoId);
      }
      setCartOpen(true);
      return [...prev, videoId];
    });
  }, []);

  const addManyToCart = useCallback((videoIds: string[]) => {
    setCartIds((prev) => Array.from(new Set([...prev, ...videoIds])));
    if (videoIds.length > 0) {
      setCartOpen(true);
    }
  }, []);

  const removeFromCart = useCallback((videoId: string) => {
    setCartIds((prev) => prev.filter((id) => id !== videoId));
  }, []);

  const clearCart = useCallback(() => {
    setCartIds([]);
    setCartOpen(false);
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith("vv_profile_skipped_")) {
          sessionStorage.removeItem(k);
        }
      }
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setOwnedVideoIds([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        ownedVideoIds,
        loadingAuth,
        cartIds,
        cartOpen,
        setCartOpen,
        refreshAuth,
        toggleCartItem,
        addManyToCart,
        removeFromCart,
        clearCart,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
