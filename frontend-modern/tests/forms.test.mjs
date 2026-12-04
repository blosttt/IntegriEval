import test from "node:test";
import assert from "node:assert/strict";
import { normalizeValue, normalizePayload, normalizeFormData, numericValue, inputNormalization } from "../src/lib/forms.ts";

test("names keep accents and case while removing accidental whitespace", () => {
  assert.equal(normalizeValue("  Jose\u0301  Pérez\n López ", "name"), "José Pérez López");
});
test("emails and RUT use a consistent format", () => {
  assert.equal(normalizeValue("  ALUMNO@UCT.CL ", "email"), "alumno@uct.cl");
  assert.equal(normalizeValue(" 12.345.678-k ", "rut"), "12345678-K");
  assert.equal(normalizeValue("12345678k", "rut"), "12345678-K");
});
test("passwords, drafts, code and evidence remain byte for byte unchanged", () => {
  const text = "  if (x) {\r\n    return 'Á';\r\n  }  ";
  const payload = { contrasena: text, password: text, respuesta: text, markdown: text, evidencia: text };
  assert.deepEqual(normalizePayload(payload), payload);
  assert.equal(inputNormalization("password", "email"), "none");
  assert.equal(normalizeValue(text, "none"), text);
});
test("normalization does not mutate the original request and handles nested records", () => {
  const data = { estudiantes: [{ nombre: "  Ana  Pérez ", correo: " ANA@UCT.CL " }], rut: "" };
  assert.deepEqual(normalizePayload(data), { estudiantes: [{ nombre: "Ana Pérez", correo: "ana@uct.cl" }], rut: null });
  assert.equal(data.estudiantes[0].nombre, "  Ana  Pérez ");
});
test("numeric validation accepts decimal comma and rejects partial or empty numbers", () => {
  assert.equal(numericValue("0,85", "Logro", 0, 1), 0.85);
  for (const value of ["", " ", "0.8nota", "Infinity", "-1", "2"]) {
    assert.throws(() => numericValue(value, "Logro", 0, 1));
  }
});
test("time limits are finite integers within the backend range", () => {
  assert.equal(numericValue("300", "Tiempo", 30, 300, true), 300);
  for (const value of [NaN, 29, 301, 60.5]) assert.throws(() => numericValue(value, "Tiempo", 30, 300, true));
  assert.throws(() => normalizePayload({ peso: NaN }));
});
test("multipart forms normalize labels without altering uploaded files or passwords", async () => {
  const data = new FormData();
  data.append("titulo", "  Guía del curso  ");
  data.append("password", "  Clave exacta  ");
  data.append("file", new File(["  evidencia\n"], "informe.txt", { type: "text/plain" }));
  const normalized = normalizeFormData(data);
  assert.equal(normalized.get("titulo"), "Guía del curso");
  assert.equal(normalized.get("password"), "  Clave exacta  ");
  assert.equal(normalized.get("file").name, "informe.txt");
  assert.equal(await normalized.get("file").text(), "  evidencia\n");
  assert.equal(data.get("titulo"), "  Guía del curso  ");
});
