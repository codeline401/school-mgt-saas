import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellOff, CheckCheck, ExternalLink, Trash2 } from "lucide-react";

import {
  useDeleteNotification,
  useMarkAllAsRead,
  useMarkAsRead,
  useNotifications,
  useUnreadCount,
} from "../hooks/useNotifications";
import type { NotificationItem } from "../types/notification.types";
import { formatNotificationDate } from "../utils/notification.format";

const PAGE_SIZE = 20;

type Filter = "all" | "unread";

export default function NotificationsList() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);

  const { data: unread = 0 } = useUnreadCount();
  const {
    data: notifications = [],
    isLoading,
    isError,
    isPlaceholderData,
  } = useNotifications({
    lu: filter === "unread" ? false : undefined,
    page,
    limit: PAGE_SIZE,
  });

  const markOne = useMarkAsRead();
  const markAll = useMarkAllAsRead();
  const remove = useDeleteNotification();

  const hasMore = notifications.length === PAGE_SIZE;

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  function handleOpen(notif: NotificationItem) {
    if (!notif.lu) markOne.mutate(notif.id);
    if (notif.lien) navigate(notif.lien);
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200">
      <div className="card-body">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div role="tablist" className="tabs tabs-boxed">
            <button
              role="tab"
              className={`tab ${filter === "all" ? "tab-active" : ""}`}
              onClick={() => changeFilter("all")}
            >
              Toutes
            </button>
            <button
              role="tab"
              className={`tab ${filter === "unread" ? "tab-active" : ""}`}
              onClick={() => changeFilter("unread")}
            >
              Non lues{unread > 0 ? ` (${unread})` : ""}
            </button>
          </div>

          <button
            className="btn btn-outline btn-sm gap-2"
            onClick={() => markAll.mutate()}
            disabled={unread === 0 || markAll.isPending}
          >
            <CheckCheck size={16} />
            Tout marquer lu
          </button>
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-md" />
          </div>
        )}

        {isError && (
          <p className="text-center text-sm text-error py-8">
            Impossible de charger les notifications.
          </p>
        )}

        {!isLoading && !isError && notifications.length === 0 && (
          <div className="text-center py-12 text-base-content/40">
            <BellOff size={40} className="mx-auto mb-3" />
            <p className="text-sm">
              {page > 1
                ? "Aucune notification sur cette page."
                : "Aucune notification"}
            </p>
          </div>
        )}

        <ul className="divide-y divide-base-200">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 py-3 ${!n.lu ? "bg-primary/5" : ""}`}
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.lu ? "bg-transparent" : "bg-primary"}`}
                aria-label={n.lu ? "Lue" : "Non lue"}
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`whitespace-pre-wrap break-words-word text-sm leading-snug ${!n.lu ? "font-medium" : ""}`}
                >
                  {n.message}
                </p>
                <p className="text-xs text-base-content/40 mt-0.5">
                  {formatNotificationDate(n.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {n.lien && (
                  <button
                    className="btn btn-ghost btn-xs btn-circle"
                    title="Ouvrir"
                    onClick={() => handleOpen(n)}
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
                {!n.lu && (
                  <button
                    className="btn btn-ghost btn-xs btn-circle"
                    title="Marquer comme lue"
                    onClick={() => markOne.mutate(n.id)}
                  >
                    <CheckCheck size={14} />
                  </button>
                )}
                <button
                  className="btn btn-ghost btn-xs btn-circle text-error"
                  title="Supprimer"
                  onClick={() => remove.mutate(n.id)}
                  disabled={remove.isPending}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        {(page > 1 || hasMore) && (
          <div className="flex justify-center gap-2 pt-4">
            <button
              className="btn btn-sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </button>
            <span className="btn btn-sm btn-ghost no-animation">
              Page {page}
            </span>
            <button
              className="btn btn-sm"
              disabled={!hasMore || isPlaceholderData}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
