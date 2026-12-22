"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/src/lib/api";
import type { MeResponse, RoleName, UserSummary, TenantSummary } from "@/src/lib/types";

interface AuthValue {
  user: UserSummary | null;
  tenant: TenantSummary | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  hasRole: (...roles: RoleName[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [identity, setIdentity] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSequence = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      const response = await api<MeResponse>("/api/v1/auth/me", { skipAuthRedirect: true });
      if (requestId === requestSequence.current) setIdentity(response);
    } catch (error) {
      if (requestId === requestSequence.current) setIdentity(null);
      if (requestId === requestSequence.current && (!(error instanceof ApiError) || error.status !== 401)) {
        window.dispatchEvent(new CustomEvent("voicedesk:api-error", { detail: "Could not load your account. Verify that the API is available." }));
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const requestId = ++requestSequence.current;
    const controller = new AbortController();
    api<MeResponse>("/api/v1/auth/me", { skipAuthRedirect: true, signal: controller.signal })
      .then((response) => { if (active && requestId === requestSequence.current) setIdentity(response); })
      .catch((error: unknown) => {
        if (!active || requestId !== requestSequence.current) return;
        setIdentity(null);
        if (!(error instanceof DOMException && error.name === "AbortError") && (!(error instanceof ApiError) || error.status !== 401)) {
          window.dispatchEvent(new CustomEvent("voicedesk:api-error", { detail: "Could not load your account. Verify that the API is available." }));
        }
      })
      .finally(() => { if (active && requestId === requestSequence.current) setLoading(false); });
    const handleUnauthorized = () => router.replace("/login");
    window.addEventListener("voicedesk:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener("voicedesk:unauthorized", handleUnauthorized);
    };
  }, [router]);

  const signOut = useCallback(async () => {
    requestSequence.current += 1;
    try {
      await api<void>("/api/v1/auth/logout", { method: "POST" });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        window.dispatchEvent(new CustomEvent("voicedesk:api-error", { detail: "Sign out request failed; local session data was cleared." }));
      }
    } finally {
      setIdentity(null);
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo<AuthValue>(
    () => ({
      user: identity?.user ?? null,
      tenant: identity?.tenant ?? null,
      loading,
      refresh,
      signOut,
      hasRole: (...roles) => roles.some((role) => identity?.user.roles.includes(role) ?? false),
      hasPermission: (permission) => identity?.user.permissions.includes(permission) ?? false,
    }),
    [identity, loading, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}<ApiNotice /></AuthContext.Provider>;
}

function ApiNotice() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const show = (event: Event) => {
      const notice = event as CustomEvent<string>;
      setMessage(notice.detail || "You do not have permission to perform this action.");
    };
    const showError = (event: Event) => {
      const notice = event as CustomEvent<string>;
      setMessage(notice.detail || "The API request could not be completed.");
    };
    window.addEventListener("voicedesk:forbidden", show);
    window.addEventListener("voicedesk:api-error", showError);
    return () => {
      window.removeEventListener("voicedesk:forbidden", show);
      window.removeEventListener("voicedesk:api-error", showError);
    };
  }, []);
  if (!message) return null;
  return (
    <div role="alert" className="fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border border-[var(--status-danger-border)] bg-surface p-4 text-sm text-[var(--status-danger-text)] shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <span>{message}</span>
        <button aria-label="Dismiss" onClick={() => setMessage(null)}>×</button>
      </div>
    </div>
  );
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
