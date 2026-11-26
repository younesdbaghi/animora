import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiFetch } from '../lib/api';
import { GuideProgress, NotificationItem, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  socketConnected: boolean;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (email: string) => Promise<User>;
  logout: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updatePreferences: (prefs: { languagePref?: 'fr' | 'en'; guideProgress?: GuideProgress }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [socketConnected, setSocketConnected] = useState(false);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<{ notifications: NotificationItem[] }>('/api/auth/notifications');
      setNotifications(data.notifications);
    } catch {
      setNotifications([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!user) {
      setSocketConnected(false);
      return;
    }

    void refreshNotifications();

    const socket: Socket = io({
      path: '/socket.io',
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('realtime:connected', () => setSocketConnected(true));
    socket.on('notification:new', (payload: NotificationItem) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === payload.id)) return prev;
        return [payload, ...prev];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [user, refreshNotifications]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (email: string) => {
    const data = await apiFetch<{ user: User }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setNotifications([]);
  };

  const markNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, is_read: 1 } : n))
    );
    await apiFetch(`/api/auth/notifications/${id}/read`, { method: 'PATCH' });
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, is_read: 1 })));
    await apiFetch('/api/auth/notifications/read-all', { method: 'POST' });
  };

  const updatePreferences = async (prefs: { languagePref?: 'fr' | 'en'; guideProgress?: GuideProgress }) => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            ...(prefs.languagePref ? { languagePref: prefs.languagePref } : {}),
            ...(prefs.guideProgress ? { guideProgress: prefs.guideProgress } : {}),
          }
        : prev
    );
    try {
      await apiFetch('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify(prefs),
      });
    } catch {
      // Non-fatal if offline or unauthenticated
    }
  };

  const unreadCount = notifications.filter((n) => !(n.isRead || n.is_read === 1)).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        unreadCount,
        socketConnected,
        refreshUser,
        refreshNotifications,
        login,
        demoLogin,
        logout,
        markNotificationRead,
        markAllNotificationsRead,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
