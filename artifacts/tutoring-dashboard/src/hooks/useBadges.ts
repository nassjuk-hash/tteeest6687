import { useState, useEffect, useCallback } from "react";

export type Badges = {
  wamid: number;
  bookings: number;
  messages: number;
  notifications: number;
  applications: number;
  support: number;
};

const EMPTY: Badges = { wamid: 0, bookings: 0, messages: 0, notifications: 0, applications: 0, support: 0 };

export function useBadges(intervalMs = 30000) {
  const [badges, setBadges] = useState<Badges>(EMPTY);

  const fetch_ = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/badges");
      if (!r.ok) return;
      const data = await r.json();
      setBadges({
        wamid:         Number(data.wamid)         || 0,
        bookings:      Number(data.bookings)       || 0,
        messages:      Number(data.messages)       || 0,
        notifications: Number(data.notifications)  || 0,
        applications:  Number(data.applications)   || 0,
        support:       Number(data.support)        || 0,
      });
    } catch { }
  }, []);

  useEffect(() => {
    fetch_();
    const id = setInterval(fetch_, intervalMs);
    return () => clearInterval(id);
  }, [fetch_, intervalMs]);

  return badges;
}
