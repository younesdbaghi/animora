import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { formatDateLocalized } from '../../types';

export function NotificationsView() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useAuth();
  const { lang, t } = useI18n();
  const [filterCat, setFilterCat] = useState('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = notifications.filter((n) => {
    const isRead = Boolean(n.isRead || n.is_read === 1);
    if (unreadOnly && isRead) return false;
    if (filterCat !== 'ALL' && n.category !== filterCat) return false;
    return true;
  });

  const categories = ['ALL', 'BOOKING', 'PAYMENT', 'SYSTEM'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-forest">{t.dashboard.notifCenterTitle}</h2>
          <p className="text-xs font-mono text-charcoal/65 tabular-nums">
            {unreadCount} {t.dashboard.notifUnreadCount}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-forest">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="accent-forest"
            />
            <span>{t.dashboard.unreadOnly}</span>
          </label>
          <button
            type="button"
            onClick={() => void markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-forest text-ivory text-xs font-medium hover:bg-deep transition"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{t.dashboard.markAllRead}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              filterCat === c
                ? 'bg-forest text-ivory'
                : 'bg-offwhite border border-forest/15 text-charcoal'
            }`}
          >
            {c === 'ALL' ? t.common.viewAll : c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-offwhite border border-forest/10 text-center space-y-2">
          <Bell className="w-7 h-7 text-forest/40 mx-auto" />
          <p className="text-sm text-charcoal/70">{t.dashboard.noNotifsMatch}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const isRead = Boolean(n.isRead || n.is_read === 1);
            const rawDate = n.createdAt || n.created_at || '';
            const dateStr = rawDate ? formatDateLocalized(rawDate.slice(0, 10), lang) : '';
            return (
              <div
                key={n.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isRead
                    ? 'bg-offwhite border-forest/10'
                    : 'bg-sand/65 border-gold/55 shadow-xs'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-charcoal/60">
                    <span className="font-semibold text-forest">{n.category}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{dateStr}</span>
                    {!isRead && (
                      <span className="text-amber font-semibold">· {t.dashboard.unreadLabel}</span>
                    )}
                  </div>
                  <div className="font-medium text-sm text-forest">{n.title}</div>
                  <p className="text-xs text-charcoal/80">{n.message}</p>
                </div>

                {!isRead && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    className="px-3 py-1.5 rounded-lg border border-forest/20 bg-white text-xs font-medium text-forest hover:bg-ivory whitespace-nowrap shrink-0"
                  >
                    {t.dashboard.markRead}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
