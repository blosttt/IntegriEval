"use client";

import { useEffect, useRef } from "react";
import { driver, type Driver } from "driver.js";
import { api } from "@/lib/api";
import type { TabId } from "./teacher/types";

const baseSteps = [
  {tab:'courses',target:'course-selector',title:'1. Selecciona tu asignatura',text:'Este selector determina con qué curso estás trabajando. Solo aparecen las asignaturas que te asignó el superadministrador. El resto de la página pertenece al curso seleccionado.'},
  {tab:'students',target:'student-roster',title:'2. Revisa los alumnos del curso',text:'Aquí está la nómina. Revisa nombres y correos antes de evaluar: el enlace personal del Flash Test se enviará a ese correo.'},
  {tab:'students',target:'csv-import',title:'3. Carga o actualiza la nómina',text:'Puedes importar un CSV con nombre y correo. Los duplicados se omiten y los errores se informan. También puedes agregar alumnos y editar sus datos desde la tabla.',teacherOnly:true},
  {tab:'evaluations',target:'rubric',title:'4. Prepara la evaluación y su rúbrica',text:'Define temas, criterios, pesos y evidencias esperadas. La rúbrica y los materiales contextualizan el análisis; el profesor revisa las preguntas y decide la evaluación final.'},
  {tab:'evaluations',target:'question-settings',title:'5. Ajusta las preguntas y el tiempo',text:'Define el tamaño del pool y cuántas preguntas verá el estudiante. Revisa el rigor, el tiempo por pregunta y los umbrales. Guarda los parámetros al terminar.'},
  {tab:'materials',target:'material-upload',title:'6. Añade material de apoyo',text:'Sube syllabus, guías o bibliografía en PDF, Markdown o TXT. Este contexto acompaña la pauta al evaluar el informe.'},
  {tab:'reports',target:'report-upload',title:'7. Carga los informes PDF',text:'Selecciona los informes y comprueba a qué alumno corresponde cada archivo antes de procesarlos. Después podrás consultar el texto extraído y abrir el pool de preguntas. Si el análisis falla, revisa el mensaje y vuelve a intentarlo; no se sustituyen resultados reales por simulaciones.'},
  {tab:'questions',target:'questions-pool',title:'8. Revisa el pool de preguntas',text:'Desde un informe analizado, abre «Pool Preguntas». En esta sección revisas, editas o agregas preguntas y marcas cuáles se utilizarán. Si todavía no hay informes, el pool aparecerá después de procesar el primero.'},
  {tab:'questions',target:'flash-dispatch',title:'9. Aprueba y despacha el Flash Test',text:'Este botón genera el enlace personal del alumno con las preguntas seleccionadas. El alumno no inicia sesión. Si SMTP está configurado, recibe el enlace por correo; de lo contrario, se muestra aquí para compartirlo.'},
  {tab:'results',target:'results',title:'10. Revisa y confirma los resultados',text:'Contrasta el logro del informe con las respuestas del Flash Test. Al confirmar o ajustar el logro debes registrar una justificación. Puedes agendar una defensa cuando necesites verificar la comprensión.'},
  {tab:'appointments',target:'appointments',title:'11. Registra la defensa y sus acuerdos',text:'Aquí revisas las citas agendadas y registras su estado, acuerdos y ajustes justificados. La evaluación final la determina el docente, no el indicador de IA.'}
];


export default function TeacherTutorial({ onStep, assistant = false }: {
  onStep: (tab: TabId) => void;
  assistant?: boolean;
}) {
  const callback = useRef(onStep);
  callback.current = onStep;

  useEffect(() => {
    let disposed = false;
    let instance: Driver | null = null;
    let navigation: AbortController | null = null;
    let storageKey = "";
    let previousFocus: HTMLElement | null = null;
    const steps = baseSteps.filter(step => !assistant || !step.teacherOnly).map(step =>
      assistant && step.target === "student-roster"
        ? { ...step, text: "Puedes consultar la nómina y los correos del curso. Como ayudante no puedes agregar, importar, editar ni retirar alumnos. Puedes trabajar en las evaluaciones y materiales de tus cursos asignados." }
        : step);

    function seen() {
      if (storageKey) { try { localStorage.setItem(storageKey, "seen"); } catch {} }
    }

    function waitForTarget(selector: string, signal: AbortSignal) {
      return new Promise<void>(resolve => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          observer.disconnect();
          clearTimeout(timer);
          signal.removeEventListener("abort", finish);
          resolve();
        };
        const observer = new MutationObserver(() => { if (document.querySelector(selector)) finish(); });
        const timer = setTimeout(finish, 1500);
        signal.addEventListener("abort", finish, { once: true });
        if (signal.aborted || document.querySelector(selector)) finish();
        else observer.observe(document.body, { subtree: true, childList: true });
      });
    }

    async function navigate(index: number) {
      if (disposed || !instance) return;
      if (index >= steps.length) { instance.destroy(); return; }
      if (index < 0) return;
      navigation?.abort();
      const controller = new AbortController();
      navigation = controller;
      callback.current(steps[index].tab as TabId);
      await waitForTarget(`[data-tour="${steps[index].target}"]`, controller.signal);
      if (controller.signal.aborted || disposed || !instance) return;
      if (instance.isActive()) instance.moveTo(index);
      else instance.drive(index);
    }

    function start() {
      navigation?.abort();
      if (instance?.isActive()) instance.destroy();
      previousFocus = document.activeElement as HTMLElement;
      instance = driver({
        animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        overlayOpacity: 0.72,
        stagePadding: 7,
        stageRadius: 8,
        smoothScroll: true,
        showProgress: true,
        progressText: "Paso {{current}} de {{total}}",
        nextBtnText: "Siguiente",
        prevBtnText: "Anterior",
        doneBtnText: "Finalizar",
        closeBtnLabel: "Cerrar guía",
        popoverClass: "integryeval-tour",
        allowPageInteraction: true,
        overlayClickBehavior: "none",
        steps: steps.map(step => ({
          element: () => document.querySelector(`[data-tour="${step.target}"]`)
            || document.querySelector(`[data-tour="tab-${step.tab}"]`) || document.body,
          popover: { title: step.title, description: step.text, side: "bottom", align: "start" },
        })),
        onNextClick: (_element, _step, { driver: tour }) => { void navigate((tour.getActiveIndex() ?? 0) + 1); },
        onPrevClick: (_element, _step, { driver: tour }) => { void navigate((tour.getActiveIndex() ?? 0) - 1); },
        onDestroyed: () => {
          navigation?.abort();
          if (!disposed) { seen(); previousFocus?.isConnected && previousFocus.focus(); }
        },
      });
      void navigate(0);
    }

    api.getMe().then(user => {
      if (disposed || !["docente", "ayudante"].includes(user.rol)) return;
      storageKey = `integryeval:walkthrough:driver-v1:${user.id}`;
      try { if (localStorage.getItem(storageKey)) return; } catch {}
      start();
    }).catch(() => {});
    window.addEventListener("integryeval:open-tutorial", start);
    return () => {
      disposed = true;
      navigation?.abort();
      instance?.destroy();
      window.removeEventListener("integryeval:open-tutorial", start);
    };
  }, [assistant]);

  return null;
}
