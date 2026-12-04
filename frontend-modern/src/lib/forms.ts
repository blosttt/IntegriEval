export type Normalization = "none" | "email" | "name" | "rut" | "text";

export function normalizeValue(value: string, kind: Normalization): string {
  if (kind === "none") return value;
  const text = value.normalize("NFC").trim();
  if (kind === "email") return text.toLowerCase();
  if (kind === "name") return text.replace(/\s+/gu, " ");
  if (kind === "rut") {
    const compact = text.replace(/[.\s]/g, "").toUpperCase();
    return /^\d{7,8}[\dK]$/.test(compact) ? `${compact.slice(0, -1)}-${compact.slice(-1)}` : compact;
  }
  return text;
}

export function inputNormalization(type?: string, name?: string): Normalization {
  if (type === "password") return "none";
  if (type === "email" || /^(correo|email)$/i.test(name || "")) return "email";
  if (/^(nombre|name)$/i.test(name || "")) return "name";
  if (name === "rut") return "rut";
  return "none";
}

// Normalize only identifiers and short labels. Never rewrite passwords, code,
// source documents, assessment evidence or students' submitted answers.
export function normalizePayload(value: unknown, key = ""): any {
  if (Array.isArray(value)) return value.map(item => normalizePayload(item, key));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, normalizePayload(item, name)]));
  }
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error("Revisa los campos numéricos: hay un valor vacío o inválido.");
  if (typeof value !== "string") return value;
  if (["correo", "email", "recipient", "smtp_user", "smtp_from"].includes(key)) return normalizeValue(value, "email");
  if (["nombre", "name"].includes(key)) return normalizeValue(value, "name");
  if (key === "rut") return normalizeValue(value, "rut") || null;
  if (["titulo", "title", "periodo"].includes(key)) return normalizeValue(value, "text");
  return value;
}

export function normalizeFormData(data: FormData): FormData {
  const normalized = new FormData();
  for (const [key, value] of data.entries()) {
    normalized.append(key, typeof value === "string" ? String(normalizePayload(value, key) ?? "") : value);
  }
  return normalized;
}

export function numericValue(value: string | number, label: string, min: number, max: number, integer = false): number {
  const raw = String(value).trim().replace(",", ".");
  const number = raw === "" ? NaN : Number(raw);
  if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) {
    throw new Error(`${label}: indica ${integer ? "un entero" : "un número"} entre ${min} y ${max}.`);
  }
  return number;
}

export function validationMessage(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
  const label = field.labels?.[0]?.querySelector("span")?.textContent?.trim()
    || field.getAttribute("aria-label") || field.name || "Este campo";
  const state = field.validity;
  if (state.valueMissing) return `${label}: completa este campo.`;
  if (state.typeMismatch) return `${label}: escribe ${field instanceof HTMLInputElement && field.type === "email" ? "un correo válido" : "un valor válido"}.`;
  if (state.badInput) return `${label}: escribe un número válido.`;
  if (state.rangeUnderflow && "min" in field) return `${label}: el valor mínimo es ${field.min}.`;
  if (state.rangeOverflow && "max" in field) return `${label}: el valor máximo es ${field.max}.`;
  if (state.tooLong && "maxLength" in field) return `${label}: admite hasta ${field.maxLength} caracteres.`;
  if (state.tooShort && "minLength" in field) return `${label}: requiere al menos ${field.minLength} caracteres.`;
  if (state.stepMismatch) return `${label}: revisa el incremento permitido.`;
  return `${label}: revisa el formato indicado.`;
}
