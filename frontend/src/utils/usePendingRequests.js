import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { bookingsAPI } from './api';

const CHANGED = 'transpolink:bookings-changed';
const EVERY_MINUTE = 60 * 1000;

/** Call after answering a request, so that the number in the menu is updated at once. */
export const bookingsChanged = () => window.dispatchEvent(new Event(CHANGED));

/** How many booking requests are waiting for the signed-in user's answer. */
const usePendingRequests = () => {
  const { user } = useUser();
  const { pathname } = useLocation();
  const userId = user?._id;
  const [pending, setPending] = useState({ userId: null, count: 0 });

  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    const refresh = async () => {
      if (document.hidden) return; // checked again when the tab is opened
      try {
        const { count } = await bookingsAPI.getReceived();
        if (current) setPending({ userId, count });
      } catch {
        // Keep the last number; the next check may work
      }
    };
    refresh();
    const timer = setInterval(refresh, EVERY_MINUTE);
    window.addEventListener(CHANGED, refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener(CHANGED, refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId, pathname]);

  return userId && pending.userId === userId ? pending.count : 0;
};

export default usePendingRequests;
