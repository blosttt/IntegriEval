"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { IconButton, cx } from "./ui";

const dialogLayers = new Map<string, number>();
let bodyOverflow = "";

export default function Dialog({
  title,
  children,
  onClose,
  wide = false,
  role = "dialog",
  layer = 10000,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  role?: "dialog" | "alertdialog";
  layer?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    setMounted(true);
    const previous = document.activeElement as HTMLElement;
    if (!dialogLayers.size) bodyOverflow = document.body.style.overflow;
    dialogLayers.set(titleId, layer);
    document.body.style.overflow = "hidden";
    const focusTimer = requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>("[data-dialog-autofocus],button,input,select,textarea")?.focus());
    const handler = (event: KeyboardEvent) => {
      const top = [...dialogLayers.entries()].sort((a, b) => a[1] - b[1]).at(-1)?.[0];
      if (top !== titleId) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const items = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]",
          ) || [],
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (!ref.current?.contains(document.activeElement)) {
          event.preventDefault();
          first?.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      cancelAnimationFrame(focusTimer);
      dialogLayers.delete(titleId);
      document.body.style.overflow = dialogLayers.size ? "hidden" : bodyOverflow;
      document.removeEventListener("keydown", handler);
      if (previous?.isConnected && (!dialogLayers.size || previous.closest('[role="dialog"],[role="alertdialog"]'))) previous.focus();
    };
  }, []);

  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#000b] p-5 backdrop-blur-[5px]"
      style={{ zIndex: layer }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cx(
          "max-h-[calc(100dvh-40px)] w-full overflow-auto rounded-[14px] border border-line bg-surface font-ui text-fg shadow-[0_24px_100px_#0008]",
          wide ? "max-w-[860px]" : "max-w-[590px]",
        )}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
      >
        <header className="flex items-center justify-between gap-[18px] border-b border-line px-6 py-[19px]">
          <h2 id={titleId} className="text-[17px] text-fg">
            {title}
          </h2>
          <IconButton onClick={onClose} aria-label="Cerrar modal">
            <X size={19} />
          </IconButton>
        </header>
        {children}
      </div>
    </div>, document.body
  );
}
