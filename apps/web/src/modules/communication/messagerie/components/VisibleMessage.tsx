import { useEffect, useRef } from "react";

import type { MessagingMessage } from "../types/messagerie.types";

interface Props {
  message: MessagingMessage;
  isMine: boolean;
  root: HTMLElement | null;
  onVisible: (messageId: string) => Promise<boolean>;
}

export default function VisibleMessage({
  message,
  isMine,
  root,
  onVisible,
}: Props) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !root || isMine) return;

    let acknowledged = false;
    let acknowledging = false;
    let visible = false;
    let disposed = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const acknowledge = () => {
      if (disposed || !visible || acknowledged || acknowledging) return;
      acknowledging = true;
      void onVisible(message.id)
        .then((success) => {
          acknowledging = false;
          acknowledged = success;
          if (!success && visible && !disposed) {
            retryTimer = setTimeout(acknowledge, 2000);
          }
        })
        .catch(() => {
          acknowledging = false;
          if (visible && !disposed) {
            retryTimer = setTimeout(acknowledge, 2000);
          }
        });
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        visible = Boolean(
          entry?.isIntersecting && entry.intersectionRatio >= 0.6,
        );
        if (!visible && retryTimer) clearTimeout(retryTimer);
        if (visible) acknowledge();
      },
      { root, threshold: [0.6] },
    );

    observer.observe(element);
    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      observer.disconnect();
    };
  }, [isMine, message.id, onVisible, root]);

  return (
    <div
      ref={elementRef}
      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[75%] rounded-lg px-4 py-3 ${
          isMine ? "bg-primary text-primary-content" : "bg-base-200"
        }`}
      >
        {!isMine && (
          <p className="mb-1 text-xs font-semibold">
            {message.sender.prenom} {message.sender.nom}
          </p>
        )}
        <p className="whitespace-pre-wrap wrap-break-word text-sm">
          {message.contenu}
        </p>
        <p className="mt-2 text-right text-xs opacity-70">
          {new Intl.DateTimeFormat("fr-FR", {
            dateStyle: "short",
            timeStyle: "short",
          }).format(new Date(message.createdAt))}
        </p>
      </div>
    </div>
  );
}
