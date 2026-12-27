import { useEffect, useRef, useState, useCallback } from "react";
import * as signalR from "@microsoft/signalr";
import { API_BASE, clearAuth, isTokenExpired, refreshSession } from "./api";
import { useApp } from "./store";

export interface AppNotification {
  claimId: string;
  status: string;
  title: string;
  message: string;
  notificationType: string;
  timestamp: string;
  aiDamagePercentage?: number | null;
  aiConfidence?: string | null;
  approvedAmount?: number | null;
  rejectionReason?: string | null;
  read?: boolean;
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [connected, setConnected] = useState(false);
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  // FC3: subscribe to user changes so connection restarts on login/logout
  const user = useApp((s) => s.user);

  useEffect(() => {
    // No live session → no hub. Without this the negotiate call goes out with a
    // missing/dead auth cookie and the server answers 401 (noisy console, wasted
    // retries). REST 401s clear the session, which re-runs this effect.
    if (!user || isTokenExpired()) return;

    // FM5: track connection errors for logging
    let connectFailed = false;
    let disposed = false;
    let retriedAfterRefresh = false;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${API_BASE}/hubs/notifications`, {
        // FC3: fresh token on every SignalR reconnect attempt — prevents
        // stale reconnections after logout/login as different user
        // ponytail: auth is an httpOnly cookie, so SignalR cannot put it in an
        // Authorization header. withCredentials makes the browser attach the cookie to
        // the negotiate call, the WebSocket handshake and any SSE/long-poll fallback.
        withCredentials: true,
        // ponytail: was HttpTransportType.LongPolling, forced. LongPolling keeps an HTTP
        // request in flight permanently, which (a) counts against the 2M free requests/mo
        // and (b) marks the replica "active" for billing so it can never scale to zero.
        // Leaving the transport unset lets SignalR negotiate WebSockets (one upgrade) and
        // fall back to SSE/LongPolling automatically if WebSockets is blocked.
        skipNegotiation: false,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          if (retryContext.elapsedMilliseconds < 60000) {
            return Math.min(1000 * Math.pow(2, retryContext.previousRetryCount), 30000);
          }
          return null;
        },
      })
      // SignalR logs negotiate/transport failures at Error level; they're handled in
      // start()'s catch below (refresh-or-sign-out), so keep that noise off the console.
      .configureLogging(signalR.LogLevel.Critical)
      .build();

    connection.on("ClaimUpdated", (notification: AppNotification) => {
      setNotifications((prev) => [{ ...notification, read: false }, ...prev]);
    });

    connection.onclose(() => setConnected(false));
    connection.onreconnected(() => {
      setConnected(true);
      connectFailed = false;
    });

    const isUnauthorized = (err: unknown) => /\b401\b|unauthori[sz]ed/i.test(String(err));

    const start = () => {
      connection
        .start()
        .then(() => {
          if (disposed) {
            connection.stop().catch(() => {});
            return;
          }
          setConnected(true);
          connectionRef.current = connection;
        })
        .catch(async (err) => {
          if (disposed) return;
          connectFailed = true;
          // The cookie can be dead while localStorage still has an unexpired expiry
          // (revoked/rotated cookie, server-side expiry, different API host). Run the
          // same refresh the REST client uses, retry once, then sign out for real.
          if (!retriedAfterRefresh && isUnauthorized(err)) {
            retriedAfterRefresh = true;
            if (await refreshSession()) {
              if (!disposed) start();
              return;
            }
            if (!disposed) clearAuth(); // drops user → effect cleanup stops the hub → /login
          }
          // Otherwise the backend is unreachable; leave it alone.
        });
    };
    start();

    return () => {
      disposed = true;
      connectionRef.current = null;
      connection.stop().catch(() => {});
      setConnected(false);
    };
  }, [user?.id]);

  const markAsRead = useCallback((index: number) => {
    setNotifications((prev) =>
      prev.map((n, i) => (i === index ? { ...n, read: true } : n))
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return { notifications, connected, unreadCount, markAsRead, markAllRead };
}
