import { useCallback, useState } from 'react';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function useNotifications() {
  const isSupported =
    typeof window !== 'undefined' && 'Notification' in window;

  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    isSupported ? Notification.permission : 'unsupported'
  );
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => {
    if (!isSupported) return false;
    try {
      return (
        Notification.permission === 'granted' &&
        localStorage.getItem('vta_gentle_alerts') !== 'false'
      );
    } catch {
      return Notification.permission === 'granted';
    }
  });

  const toggleAlerts = useCallback(async () => {
    if (!isSupported) return false;

    if (alertsEnabled) {
      setAlertsEnabled(false);
      try {
        localStorage.setItem('vta_gentle_alerts', 'false');
      } catch {
        // ignore
      }
      return false;
    }

    let currentPerm = Notification.permission;
    if (currentPerm === 'default') {
      try {
        currentPerm = await Notification.requestPermission();
      } catch {
        currentPerm = 'denied';
      }
    }
    setPermission(currentPerm);

    if (currentPerm === 'granted') {
      setAlertsEnabled(true);
      try {
        localStorage.setItem('vta_gentle_alerts', 'true');
      } catch {
        // ignore
      }
      return true;
    }

    setAlertsEnabled(false);
    return false;
  }, [alertsEnabled, isSupported]);

  const sendGentleAlert = useCallback(
    (title: string, body: string) => {
      if (!isSupported || !alertsEnabled || Notification.permission !== 'granted') {
        return;
      }
      try {
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          silent: true,
        });
      } catch {
        // Ignore on platforms restricting direct constructor
      }
    },
    [alertsEnabled, isSupported]
  );

  return {
    isSupported,
    permission,
    alertsEnabled,
    toggleAlerts,
    sendGentleAlert,
  };
}
