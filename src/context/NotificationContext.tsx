import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { AppNotification } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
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
        (payload) => {
          const next = payload.new as AppNotification;
          setNotifications((prev) => [next, ...prev.slice(0, 29)]);
          if (profile?.notify_enabled) {
            const url = next.topic_id
              ? `/groups/${next.group_id}/topics/${next.topic_id}`
              : `/groups/${next.group_id}`;
            void sendLocalNotification(next.title, next.body, url);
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
