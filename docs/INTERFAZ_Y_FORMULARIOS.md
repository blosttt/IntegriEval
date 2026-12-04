# Tutorial, formularios y avisos

## Guía dentro de la página

El recorrido docente utiliza Driver.js. Destaca cada control y cambia de pestaña al avanzar o retroceder: curso, nómina, importación, rúbrica, parámetros, materiales, informes, preguntas, despacho, resultados y citas. La guía se muestra una vez por cuenta y navegador; el botón «Guía de uso» permite repetirla.

El ayudante tiene un recorrido adaptado: no se muestra la importación y la nómina se describe como consulta. El tutorial no otorga permisos ni modifica datos. Si una sección aún no tiene contenido, se señala su pestaña. Respeta la preferencia de movimiento reducido.

## Normalización de datos

- Correos: se eliminan espacios exteriores y se convierten a minúsculas.
- Nombres: se conservan tildes y mayúsculas, se normaliza Unicode y se eliminan espacios repetidos.
- RUT: se quitan puntos y espacios, se conserva el guion y se usa K mayúscula. Esta operación da formato; no certifica el dígito verificador.
- Títulos y períodos: se eliminan espacios exteriores al enviar.
- Parámetros de evaluación: se validan números finitos, rangos y cantidades enteras. Un campo vacío permanece vacío al editar; no se transforma en cero.

Los campos compartidos normalizan al perder el foco. El adaptador de solicitudes aplica las mismas reglas antes de enviar JSON o formularios con archivos. La API vuelve a normalizar identificadores de usuarios, estudiantes y asignaturas, incluida la importación CSV.

Las contraseñas, respuestas de estudiantes, código, documentos y evidencias no se reescriben. Los archivos conservan su contenido.

## Modales de la aplicación

`AppDialogsProvider` ofrece `confirm`, `notice` y `prompt` mediante `useAppDialogs`. Las confirmaciones de eliminación, retiro, cambios de estado y revisión independiente usan estos modales. La justificación de calificación se solicita en un formulario y la edición de preguntas usa el editor con alternativas o criterios de desarrollo.

La validación obligatoria y de formato de los formularios muestra un aviso en español en lugar del globo del navegador. Los mensajes informativos que ya estaban integrados en la página mantienen su presentación. No quedan llamadas a `window.alert`, `window.confirm` ni `window.prompt` en el frontend moderno.

Los modales tienen título accesible, navegación por teclado, cierre con Escape, retorno de foco y bloqueo del desplazamiento de fondo. Cancelar no confirma la operación. Una validación sobre un editor abierto cierra únicamente el aviso superior. Las solicitudes pendientes se cancelan al abandonar la ruta.

## Comprobación de esta entrega

- Backend: 121 pruebas aprobadas y una omitida por recursos OCR opcionales.
- Normalización frontend: siete pruebas aprobadas con `pnpm test:forms` (Node.js 22.6 o posterior).
- Compilación de producción y comprobación TypeScript aprobadas.
- Navegador aislado: 12 comprobaciones aprobadas, sin eventos de diálogos nativos ni errores JavaScript. Se revisaron navegación del tutorial, adaptación para ayudante, móvil, cancelación, validación, normalización de nómina/RUT, edición de preguntas, justificación y límites numéricos.

Las pruebas de navegador utilizaron una base temporal y un proveedor de IA simulado. No validan inferencia de Ollama ni entrega de correo, componentes que no se modifican en esta entrega. Para instalar la nueva dependencia en otro equipo: `cd frontend-modern`, `pnpm install --frozen-lockfile` y recompilar con la configuración de despliegue correspondiente.
