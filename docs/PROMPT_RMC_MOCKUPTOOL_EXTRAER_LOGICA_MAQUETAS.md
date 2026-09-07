# Prompt Para RMC MockupTool - Extraer Logica De Generacion De Maquetas

Usa este prompt dentro del repo de `RMC MockupTool` para extraer el conocimiento minimo que RMC Optimizador necesita entender antes de crear un flujo de maquetas para 27 Sports y Rapid.

## Prompt

```text
Quiero que me ayudes a documentar como RMC MockupTool genera maquetas actualmente, con enfoque en compartir ese conocimiento con el repo de RMC Optimizador.

Contexto:

- RMC Optimizador es otro CEP enfocado en 27 Sports y Rapid.
- En 27/Rapid, la "maqueta" es un PDF visual del pedido recibido o preparado como referencia.
- Esa maqueta NO es la plantilla interna de produccion.
- La plantilla es un archivo interno creado por RMC.
- La meta futura es que RMC Optimizador pueda tener un flujo tipo MockupTool para escribir datos arriba de la maqueta PDF, parecido a lo que hace RMC MockupTool con Nike.
- No quiero mezclar UI, dependencias ni codigo sin entender primero el contrato de datos y el flujo.

Lee primero las instrucciones del repo: AGENTS.md, README si existe, y documentacion relevante.

Despues crea un documento Markdown llamado:

docs/integration/MOCKUPTOOL_MAQUETAS_LOGIC_FOR_RMC_OPTIMIZADOR.md

El documento debe explicar:

1. Que entiende RMC MockupTool por maqueta.
2. Que archivos toma como entrada.
3. Que datos necesita para escribir sobre un PDF.
4. Como identifica un pedido, WO, roster, style, team/color o equivalente.
5. Como decide el nombre del archivo de salida.
6. Donde guarda los outputs.
7. Que tablas SQLite usa actualmente.
8. Que campos registra por run.
9. Que campos registra por item/output.
10. Que estados maneja.
11. Como evita duplicados.
12. Como valida si ya existe un archivo.
13. Que partes son especificas de Nike y no deben copiarse directo a 27/Rapid.
14. Que partes son genericas y si pueden reutilizarse conceptualmente.
15. Que contrato minimo deberia entregar RMC MockupTool a RMC Optimizador.

Incluye una seccion final llamada "Contrato Propuesto Para 27/Rapid" con este formato:

- input:
  - order_id
  - cliente
  - roster
  - wo_lista
  - style
  - nombre_pedido
  - maqueta_pdf_path
  - roster_xls_path
  - output_root
- output:
  - mockup_run_id
  - output_pdf_path
  - estado
  - error
  - created_at
- reglas:
  - La maqueta PDF no es plantilla.
  - La plantilla interna pertenece al flujo de produccion.
  - El resultado debe enlazarse con order_id y, si aplica, line_id.
  - No escribir en tablas de RMCOp-Nike.
  - Si se usa SQLite compartida, usar tablas propias de RMC MockupTool o tablas nuevas acordadas para RMC Optimizador.

Importante:

- No implementes cambios productivos todavia.
- No agregues dependencias.
- No modifiques la base de datos.
- No mezcles RMCOp-Nike con este plan.
- Si encuentras diferencias importantes entre Nike y 27/Rapid, dejalas como advertencias claras.
- Si falta contexto, marca TODO o PENDIENTE DE VALIDAR.

Al final dame:

- Resumen corto.
- Archivos revisados.
- Documento creado.
- Riesgos o preguntas abiertas.
```

## Resultado Esperado

El resultado debe ser un `.md` que RMC Optimizador pueda leer para entender:

- Que parte de MockupTool es reusable como idea.
- Que parte pertenece solo a Nike.
- Cual es el contrato minimo para escribir datos arriba de una maqueta PDF.
- Como registrar ese resultado sin contaminar tablas ni estados de RMCOp-Nike.
