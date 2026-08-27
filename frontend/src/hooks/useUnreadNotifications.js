import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import client, { getBackendOrigin } from '../api/client';

/**
 * Unread notification count with live WebSocket updates.
 *
 * - Polls `unread_count` every 60s as a safety net.
 * - Subscribes to `/ws/notifications/` while authenticated; pushes update the
 *   cached count instantly without polling traffic.
 * - Cleans up the socket on unmount (no leaked connections).
 */
export default function useUnreadNotifications(enabled) {
  const queryClient = useQueryClient();
  const socketRef = useRef(null);

  const { data } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () =>
      client.get('/notifications/my/unread_count/').then((r) => r.data.unread_count),
    enabled: Boolean(enabled),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!enabled) return undefined;

    let closedByUs = false;
    let retryTimer = null;
    let reconnectAttempts = 0;

    const connect = () => {
      const protocol = getBackendOrigin().startsWith('https') ? 'wss' : 'ws';
      const access = localStorage.getItem('access_token');
      const suffix = access ? `?token=${encodeURIComponent(access)}` : '';
      const socket = new WebSocket(
        `${protocol}://${getBackendOrigin().replace(/^https?:\/\//, '')}/ws/notifications/${suffix}`,
      );
      socketRef.current = socket;

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'notification.new') {
            queryClient.setQueryData(
              ['notifications', 'unread-count'],
              payload.unread_count ?? 0,
            );
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
          } else if (payload.type === 'notification.read') {
            queryClient.setQueryData(
              ['notifications', 'unread-count'],
              payload.unread_count ?? 0,
            );
          }
        } catch {
          /* ignore malformed frames */
        }
      };

      socket.onopen = () => {
        reconnectAttempts = 0;
      };

      socket.onclose = () => {
        socketRef.current = null;
        // Exponential-ish backoff, capped; never reconnect after unmount.
        if (!closedByUs && reconnectAttempts < 5) {
          reconnectAttempts += 1;
          retryTimer = setTimeout(connect, Math.min(2000 * 2 ** reconnectAttempts, 30000));
        }
      };
    };

    connect();

    return () => {
      closedByUs = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [enabled, queryClient]);

  return enabled ? (data ?? 0) : 0;
}
