import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { AppNotification } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VAPID_PUBLIC_KEY =
  'BCyhDHhfSn4F-0QVWgyUD5ZZIosL4zwSS5sW8xELiyxED-YLU94ZY9UG4k1IpI-pJizq8Vsh5tw9l8McY0eD9b4';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  permission: NotificationPermission | 'unsupported';
  canInstallPwa: boolean;
  isStandalone: boolean;
  isIosSafari: boolean;
  requestBrowserPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendLocalNotification: (title: string, body: string, url?: string) => Promise<void>;
  sendTestPush: () => Promise<{ ok: boolean; message: string }>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  promptInstallPwa: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone));

  const isIosSafari =
    typeof window !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);

  // Capture PWA beforeinstallprompt event
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const sendLocalNotification = useCallback(
    async (title: string, body: string, url = '/') => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (window.Notification.permission !== 'granted') return;

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(title, {
              body,
              icon: '/icon-192.png',
              badge: '/icon-192.png',
              data: { url },
            });
            return;
          }
        }
        new window.Notification(title, { body, icon: '/icon-192.png' });
      } catch {
        // Ignore browser notification restrictions
      }
    },
    []
  );

  const syncPushSubscription = useCallback(async (userId: string) => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window) ||
      window.Notification.permission !== 'granted'
    ) {
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
        });
      }
      const p256dh = arrayBufferToBase64Url(sub.getKey('p256dh'));
      const auth = arrayBufferToBase64Url(sub.getKey('auth'));
      if (!sub.endpoint || !p256dh || !auth) return false;

      await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: sub.endpoint,
          p256dh,
          auth,
          user_agent: navigator.userAgent.slice(0, 200),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,endpoint' }
      );
      return true;
    } catch {
      return false;
    }
  }, []);

  // Automatically sync push subscription whenever alerts are enabled & permission granted
  useEffect(() => {
    if (!user || !profile?.notify_enabled || permission !== 'granted') return;
    void syncPushSubscription(user.id);
  }, [user, profile?.notify_enabled, permission, syncPushSubscription]);

  // Automatically detect and save user's browser timezone if still unset or UTC
  useEffect(() => {
    if (!user || !profile) return;
    const detectedTz =
      typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
    if (!detectedTz || detectedTz === 'UTC') return;
    if (!profile.notify_timezone || profile.notify_timezone === 'UTC') {
      void supabase
        .from('profiles')
        .update({ notify_timezone: detectedTz })
        .eq('id', user.id)
        .then();
    }
  }, [user, profile?.id, profile?.notify_timezone]);

  const sendTestPush = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!user) {
      return { ok: false, message: 'Please sign in first.' };
    }
    const synced = await syncPushSubscription(user.id);
    if (!synced) {
      return {
        ok: false,
        message: 'Could not register this device for push alerts. Check browser notification permissions.',
      };
    }

    const { data, error } = await supabase.functions.invoke('send-push', {
      body: { test: true },
    });

    if (error) {
      let message = error.message || 'Failed to send test push.';
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        try {
          const body = (await ctx.json()) as { error?: string };
          if (body?.error) message = body.error;
        } catch {
          // Ignore non-JSON error bodies
        }
      }
      return { ok: false, message };
    }

    const sent = (data as { sent?: number; error?: string } | null)?.sent ?? 0;
    if (sent > 0) {
      return { ok: true, message: `Test push sent to ${sent} device${sent === 1 ? '' : 's'}!` };
    }
    return {
      ok: false,
      message:
        (data as { error?: string } | null)?.error ||
        'No push notifications were delivered. Check Edge Function secrets.',
    };
  }, [user, syncPushSubscription]);

  // Load initial notifications and subscribe to live Realtime inserts
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    let active = true;
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (active && data) {
          setNotifications(data as AppNotification[]);
        }
      });

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          const next = payload.new as AppNotification;
          setNotifications((prev) => [next, ...prev.slice(0, 29)]);
          if (profile?.notify_enabled) {
            // Only show local foreground fallback if no Web Push subscription is registered
            let hasPushSub = false;
            try {
              if ('serviceWorker' in navigator && 'PushManager' in window) {
                const reg = await navigator.serviceWorker.ready;
                hasPushSub = Boolean(await reg.pushManager.getSubscription());
              }
            } catch {
              hasPushSub = false;
            }
            if (!hasPushSub) {
              const url = next.topic_id
                ? `/groups/${next.group_id}/topics/${next.topic_id}`
                : `/groups/${next.group_id}`;
              void sendLocalNotification(next.title, next.body, url);
            }
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user, profile?.notify_enabled, sendLocalNotification]);

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported' as const;
    }
    const result = await window.Notification.requestPermission();
    setPermission(result);
    if (result === 'granted' && user) {
      void syncPushSubscription(user.id);
    }
    return result;
  };

  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  };

  const markAllAsRead = async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  };

  const promptInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // Automatically mark notifications as read when visiting their linked page
  useEffect(() => {
    if (!user || notifications.length === 0) return;

    const topicMatch = location.pathname.match(/^\/groups\/([^/]+)\/topics\/([^/]+)\/?$/);
    if (topicMatch) {
      const topicId = topicMatch[2];
      const hasUnread = notifications.some((n) => !n.is_read && n.topic_id === topicId);
      if (!hasUnread) return;

      setNotifications((prev) =>
        prev.map((n) => (!n.is_read && n.topic_id === topicId ? { ...n, is_read: true } : n))
      );
      void supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('topic_id', topicId)
        .eq('is_read', false)
        .then();
      return;
    }

    const groupMatch = location.pathname.match(/^\/groups\/([^/]+)\/?$/);
    if (groupMatch) {
      const groupId = groupMatch[1];
      const hasUnread = notifications.some(
        (n) => !n.is_read && n.group_id === groupId && !n.topic_id
      );
      if (!hasUnread) return;

      setNotifications((prev) =>
        prev.map((n) =>
          !n.is_read && n.group_id === groupId && !n.topic_id ? { ...n, is_read: true } : n
        )
      );
      void supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('group_id', groupId)
        .is('topic_id', null)
        .eq('is_read', false)
        .then();
    }
  }, [location.pathname, user, notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        permission,
        canInstallPwa: Boolean(installPrompt) && !isStandalone,
        isStandalone,
        isIosSafari,
        requestBrowserPermission,
        sendLocalNotification,
        sendTestPush,
        markAsRead,
        markAllAsRead,
        promptInstallPwa,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
