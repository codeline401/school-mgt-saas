import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";

import {
  useMarkAllAsRead,
  useMarkAsRead,
  useNotifications,
  useUnreadCount,
} from "../modules/communication/notifications/hooks/useNotifications";
import type { NotificationItem } from "../modules/communication/notifications/types/notification.types";
import { formatNotificationDate } from "../modules/communication/notifications/utils/notification.format";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { data: unread = 0 } = useUnreadCount();
  // La liste n'est chargée que lorsque le menu est ouvert
  const {
    data: notifications = [],
    isPending,
    isError,
    isSuccess,
  } = useNotifications({ limit: 10 }, open);
  const markOne = useMarkAsRead();
  const markAll = useMarkAllAsRead();

  // Fermer le dropdown si clic extérieur
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  function handleClick(notif: NotificationItem) {
    if (!notif.lu) {
      markOne.mutate(notif.id);
    }
    if (notif.lien) {
      navigate(notif.lien);
      setOpen(false);
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        className="btn btn-ghost btn-sm btn-circle relative"
        onClick={() => setOpen((o) => !o)}
        aria-label={
          unread > 0 ? `Notifications (${unread} non lues)` : "Notifications"
        }
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 badge badge-error badge-xs text-[10px] min-w-4 h-4 flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-base-100 rounded-xl shadow-xl border border-base-200 z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-base-200">
            <span className="font-semibold text-sm">Notifications</span>
            {unread > 0 && (
              <button
                className="text-xs text-primary hover:underline"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
              >
                Tout marquer lu
              </button>
            )}
          </div>

          <ul className="max-h-80 overflow-y-auto divide-y divide-base-200">
            {isPending && (
              <li className="flex justify-center px-4 py-6">
                <span
                  className="loading loading-spinner loading-sm"
                  role="status"
                  aria-label="Chargement des notifications"
                />
              </li>
            )}
            {isError && notifications.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-error">
                Impossible de charger les notifications.
              </li>
            )}
            {isSuccess && notifications.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-base-content/40">
                Aucune notification
              </li>
            )}
            {notifications.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`w-full text-left px-4 py-3 text-sm hover:bg-base-200 transition-colors ${!n.lu ? "bg-primary/5 font-medium" : ""}`}
                  onClick={() => handleClick(n)}
                >
                  <p className="whitespace-pre-wrap break-words-word leading-snug">
                    {n.message}
                  </p>
                  <p className="text-xs text-base-content/40 mt-0.5">
                    {formatNotificationDate(n.createdAt)}
                  </p>
                </button>
              </li>
            ))}
          </ul>

          <div className="border-t border-base-200 px-4 py-2 text-center">
            <Link
              to="/notifications"
              className="text-xs text-primary hover:underline"
              onClick={() => setOpen(false)}
            >
              Voir toutes les notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
