"use client";

import type { ChangeEvent, InputHTMLAttributes } from "react";
import { inputNormalization, normalizeValue, type Normalization } from "@/lib/forms";

export default function NormalizedInput({ normalize, onBlur, ...props }: InputHTMLAttributes<HTMLInputElement> & { normalize?: Normalization }) {
  return <input {...props} onBlur={event => {
    const kind = props.type === "password" ? "none" : normalize ?? inputNormalization(props.type, props.name);
    const value = normalizeValue(event.currentTarget.value, kind);
    if (value !== event.currentTarget.value) {
      event.currentTarget.value = value;
      props.onChange?.(event as unknown as ChangeEvent<HTMLInputElement>);
    }
    onBlur?.(event);
  }} />;
}
