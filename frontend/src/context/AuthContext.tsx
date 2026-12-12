"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { useToast } from "@/context/ToastContext";

interface AuthContextValue {
  user: User | null;
  users: User[];
  loading: boolean;
  wishlistIds: Set<number>;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  loginAsUser: (userId: number) => Promise<void>;
  logout: () => void;
  toggleHostMode: () => Promise<void>;
  toggleWishlist: (listingId: number) => Promise<boolean>;
  refreshWishlist: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const loadWishlistForCurrent = useCallback(async () => {
    try {
      const items = await api.getWishlist();
      setWishlistIds(new Set(items.map((item) => item.id)));
    } catch {
      setWishlistIds(new Set());
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const allUsers = await api.getUsers();
        if (!active) return;
        setUsers(allUsers);

        const storedId = window.localStorage.getItem("airbnb_user_id");
        if (storedId) {
          try {
            const me = await api.getMe();
            if (!active) return;
            setUser(me);
            await loadWishlistForCurrent();
            return;
          } catch {
            window.localStorage.removeItem("airbnb_user_id");
          }
        }

        // Default logged-in demo user (first guest)
        if (allUsers.length > 0) {
          const defaultUser = allUsers.find((u) => !u.is_host) ?? allUsers[0];
          window.localStorage.setItem("airbnb_user_id", String(defaultUser.id));
          const res = await api.login({ user_id: defaultUser.id });
          if (!active) return;
          setUser(res.user);
          await loadWishlistForCurrent();
        }
      } catch {
        // Backend offline or unavailable during SSR/initial load
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadWishlistForCurrent]);

  const loginAsUser = useCallback(
    async (userId: number) => {
      const res = await api.login({ user_id: userId });
      window.localStorage.setItem("airbnb_user_id", String(res.user.id));
      setUser(res.user);
      setIsAuthModalOpen(false);
      await loadWishlistForCurrent();
      showToast(`Signed in as ${res.user.name}`, "success");
    },
    [loadWishlistForCurrent, showToast]
  );

  const logout = useCallback(() => {
    window.localStorage.removeItem("airbnb_user_id");
    setUser(null);
    setWishlistIds(new Set());
    showToast("Signed out", "info");
  }, [showToast]);

  const toggleHostMode = useCallback(async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    const nextIsHost = !user.is_host;
    const updated = await api.switchRole(nextIsHost);
    setUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast(
      nextIsHost ? "Switched to Hosting mode" : "Switched to Traveling mode",
      "success"
    );
  }, [user, showToast]);

  const toggleWishlist = useCallback(
    async (listingId: number): Promise<boolean> => {
      if (!user) {
        setIsAuthModalOpen(true);
        showToast("Please sign in to save to your wishlists", "info");
        return false;
      }

      const wasWishlisted = wishlistIds.has(listingId);
      // Optimistic update
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (wasWishlisted) next.delete(listingId);
        else next.add(listingId);
        return next;
      });

      try {
        if (wasWishlisted) {
          await api.removeWishlist(listingId);
          showToast("Removed from wishlist", "info");
          return false;
        } else {
          await api.addWishlist(listingId);
          showToast("Saved to wishlist", "success");
          return true;
        }
      } catch {
        // Revert on error
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (wasWishlisted) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        showToast("Could not update wishlist", "error");
        return wasWishlisted;
      }
    },
    [user, wishlistIds, showToast]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        loading,
        wishlistIds,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        loginAsUser,
        logout,
        toggleHostMode,
        toggleWishlist,
        refreshWishlist: loadWishlistForCurrent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
