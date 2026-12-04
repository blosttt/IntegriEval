"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Dialog from "./Dialog";
import { Banner, Button, DialogFooter, FormField, FormInput, FormStack } from "./ui";
import { normalizeValue, validationMessage, type Normalization } from "@/lib/forms";

type Options = { title?: string; message: string; confirmLabel?: string; danger?: boolean };
type PromptOptions = Options & { label: string; initialValue?: string; required?: boolean; maxLength?: number; multiline?: boolean; normalize?: Normalization };
type Request = { id: number; kind: "confirm" | "notice" | "prompt"; options: PromptOptions; resolve: (value: string | boolean | null) => void };
type Dialogs = {
  confirm: (options: Options) => Promise<boolean>;
  notice: (options: Options) => Promise<void>;
  prompt: (options: PromptOptions) => Promise<string | null>;
};
const Context = createContext<Dialogs | null>(null);

export function useAppDialogs() {
  const context = useContext(Context);
  if (!context) throw new Error("AppDialogsProvider no está disponible");
  return context;
}

export default function AppDialogsProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Request | null>(null);
  const queue = useRef<Request[]>([]);
  const current = useRef<Request | null>(null);
  const validationOpen = useRef(false);
  const nextId = useRef(0);
  const pathname = usePathname();

  const enqueue = useCallback((kind: Request["kind"], options: Options | PromptOptions) => new Promise<string | boolean | null>(resolve => {
    const request: Request = { id: ++nextId.current, kind, options: { label: "", ...options }, resolve };
    if (current.current) queue.current.push(request);
    else { current.current = request; setActive(request); }
  }), []);

  const settle = useCallback((value: string | boolean | null) => {
    const request = current.current;
    current.current = queue.current.shift() || null;
    setActive(current.current);
    request?.resolve(value);
  }, []);

  useEffect(() => () => {
    current.current?.resolve(null);
    queue.current.forEach(request => request.resolve(null));
    current.current = null;
    queue.current = [];
    validationOpen.current = false;
    setActive(null);
  }, [pathname]);

  const dialogs: Dialogs = {
    confirm: async options => await enqueue("confirm", options) === true,
    notice: async options => { await enqueue("notice", options); },
    prompt: async options => { const value = await enqueue("prompt", options); return typeof value === "string" ? value : null; },
  };

  return <Context.Provider value={dialogs}>
    <div className="contents" onInvalidCapture={event => {
      event.preventDefault();
      const field = event.target;
      if (validationOpen.current || !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      validationOpen.current = true;
      void dialogs.notice({ title: "Revisa el formulario", message: validationMessage(field) }).then(() => {
        validationOpen.current = false;
        if (field.isConnected) field.focus();
      });
    }}>{children}</div>
    {active && <DialogRequest key={active.id} request={active} settle={settle} />}
  </Context.Provider>;
}

function DialogRequest({ request, settle }: { request: Request; settle: (value: string | boolean | null) => void }) {
  const { options, kind } = request;
  const [value, setValue] = useState(options.initialValue || "");
  const [error, setError] = useState("");
  return <Dialog title={options.title || (kind === "prompt" ? "Completar información" : kind === "confirm" ? "Confirmar acción" : "Aviso")}
    role={kind === "prompt" ? "dialog" : "alertdialog"} layer={12000} onClose={() => settle(null)}>
    <form noValidate onSubmit={event => {
      event.preventDefault();
      if (kind !== "prompt") { settle(true); return; }
      const normalized = normalizeValue(value, options.normalize || "text");
      if (options.required && !normalized.trim()) { setError("Completa este campo antes de continuar."); return; }
      if (options.maxLength && normalized.length > options.maxLength) { setError(`Admite hasta ${options.maxLength} caracteres.`); return; }
      settle(normalized);
    }}>
      <FormStack>
        <p className="whitespace-pre-wrap">{options.message}</p>
        {kind === "prompt" && <FormField label={options.label}>
          {options.multiline ? <textarea autoFocus data-dialog-autofocus className="min-h-28 w-full rounded-md border border-line bg-canvas p-3 text-fg" maxLength={options.maxLength} value={value} onChange={event => setValue(event.target.value)} />
            : <FormInput autoFocus data-dialog-autofocus value={value} maxLength={options.maxLength} onChange={event => setValue(event.target.value)} />}
        </FormField>}
        {error && <Banner tone="error" role="alert">{error}</Banner>}
      </FormStack>
      <DialogFooter>
        {kind !== "notice" ? <Button type="button" size="classic" variant="surface" onClick={() => settle(null)}>Cancelar</Button> : <span />}
        <Button type="submit" size="classic" variant={options.danger ? "dangerSoft" : "primary"}>{options.confirmLabel || (kind === "notice" ? "Entendido" : "Confirmar")}</Button>
      </DialogFooter>
    </form>
  </Dialog>;
}
