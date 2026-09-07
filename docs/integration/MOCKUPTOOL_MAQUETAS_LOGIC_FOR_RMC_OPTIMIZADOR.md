# Logica De Maquetas De RMC MockupTool Para RMC Optimizador

Documento para compartir con `RMC Optimizador` el conocimiento minimo del flujo actual de maquetas de `RMC MockupTool`, sin copiar codigo productivo, UI, dependencias ni estructura SQLite sin una decision explicita.

## Alcance

`RMC MockupTool` es un CEP independiente para Adobe Illustrator que trabaja con listas Nike. Lee Excel, valida si cada salida ya existe en disco y/o SQLite, genera PDFs anotados arriba de un PDF base de mockup, registra la corrida y permite revisar/imprimir cola.

Este documento no propone implementar cambios todavia. Su objetivo es explicar el contrato de datos y el flujo conceptual que podria inspirar un flujo futuro para 27 Sports y Rapid dentro de `RMC Optimizador`.

## 1. Que Entiende RMC MockupTool Por Maqueta

En el flujo actual, una maqueta es un PDF visual usado como referencia operativa. Hay dos niveles:

- Mockup base: PDF Nike preexistente que contiene el arte visual del producto/equipo/variante.
- Output generado: PDF nuevo con datos operativos estampados arriba del mockup base.

Para 27/Rapid, la maqueta debe entenderse como el PDF visual del pedido recibido o preparado como referencia. No debe confundirse con la plantilla interna de produccion creada por RMC.

## 2. Archivos De Entrada

Entradas principales actuales:

- Excel Nike seleccionado por el operador.
- Carpeta raiz de mockups base Nike.
- Carpeta raiz de salida.
- Firma raster del disenador en PNG, JPG o JPEG.
- Fuente preferida `Aldrich-Regular.ttf`; si no existe, usa Helvetica Bold.
- SQLite compartida RMC para consultar/registrar estado.

Modos actuales:

- `Personalizadas`: Excel con token `OD`.
- `Genericas`: Excel con token `ST` o variantes activas de Genericas, como `IH`, `TB`, `AS`, `SS` o `JR`.

## 3. Datos Necesarios Para Escribir Sobre Un PDF

Datos estampados en `Personalizadas`:

- Fecha operativa extraida del titulo del Excel.
- WO.
- Style.
- Piezas.
- Talla, incluyendo talla consolidada multitalle.
- Firma del disenador.

Datos estampados en `Genericas`:

- Fecha de embarque desde columna `Emb` o equivalente.
- WO.
- Roster.
- Style.
- Piezas.
- Firma del disenador.

Datos tecnicos necesarios:

- `mockupPath`: ruta del PDF base.
- `outputPath`: ruta final del PDF generado.
- Coordenadas de texto/firma segun modo y tipo de prenda.
- Fuente embebible.
- Firma raster embebible.

## 4. Identificacion De Pedido Y Campos Operativos

`Personalizadas` lee la primera hoja con formato fijo:

- Ship Order.
- WO.
- Style.
- Color/Equipo.
- Talla.
- Piezas.
- Apellido.
- Numero.

`Genericas` busca encabezados dentro de las primeras 25 filas y reconoce:

- WO.
- Style.
- Roster.
- Piezas.
- Color/Equipo.
- Fecha de embarque.

Interpretacion Nike:

- `Style` identifica familia, linea y variante.
- Familias como `A1000`, `Y1000`, `A1500`, `Y1500`, `A2000`, `Y2000` separan adulto/nino, hombre/mujer y prenda.
- Linea Nike actual: PLL o WLL.
- Equipo/color se cruza con catalogos internos de equipos Nike.
- Variantes actuales incluyen Standard Home/Away, IH, TB, SS, AS y JR.

Para 27/Rapid, estos identificadores no deben asumirse iguales. El equivalente minimo seria `order_id`, cliente, roster o lista, WO/lista, style o producto, nombre del pedido, line_id si aplica y ruta de maqueta PDF.

## 5. Nombre Del Archivo De Salida

`Personalizadas`:

```text
<WO> - <Linea Ciudad Equipo> - <Style> - <Piezas>pz.pdf
```

Ruta relativa dentro de la corrida:

```text
<StyleFamily>/<Talla>/<archivo.pdf>
```

`Genericas`:

```text
<Roster> - <Linea Ciudad Equipo> - <Style> - <Piezas>pz.pdf
```

Ruta relativa dentro de la corrida:

```text
<StyleFamily>/<Emb>/<archivo.pdf>
```

Reglas importantes:

- `Personalizadas` inicia el archivo con WO.
- `Genericas` inicia el archivo con Roster y no antepone WO.
- Las partes del nombre se sanitizan para ruta segura.
- No se reemplazan PDFs existentes.

## 6. Donde Guarda Outputs

`Personalizadas`:

```text
<raiz elegida>/Personalizadas/<Excel sin extension>/<StyleFamily>/<Talla>/
```

Raiz predeterminada:

```text
/Volumes/Fullsize/TO PRINT/NIKE ORDERS/LISTAS ON DEMAND
```

`Genericas`:

```text
<carpeta del Excel>/Genericas/<Excel sin extension>/<StyleFamily>/<Emb>/
```

Si no hay ruta fisica del Excel, usa la raiz configurada como respaldo.

La carpeta efectiva de corrida se registra en `rmc_mockuptool_runs.path`, y cada PDF exacto en `rmc_mockuptool_items.path`.

## 7. Tablas SQLite Actuales

Base compartida:

```text
/Users/rmlsub1/Documents/RMC - CEP/RMC_BD/RMC_CEP.sqlite
```

Tablas propias de MockupTool:

- `rmc_mockuptool_runs`.
- `rmc_mockuptool_items`.
- `cep_registry`.

Catalogo compartido leido:

- `rmc_nike_style_variants`, para reconocer variantes activas y resolver algunos mockups especiales.

Tablas que no deben tocarse desde este flujo:

- `rmcop_nike_runs`.
- `rmcop_nike_items`.
- Cualquier tabla `rmcop_nike_*`.

## 8. Campos Registrados Por Run

`rmc_mockuptool_runs` registra una fila por ejecucion real de generacion:

- `id`: `AAAAMMDD-HHMMSS`.
- `fecha`: fecha local `DD/MM/AAAA`.
- `hora`: hora local `HH:MM:SS`.
- `fecha_embarque`: `DD/MM` o lista para Genericas.
- `seccion`: `Personalizadas` o `Genericas`.
- `herramienta`: nombre SQLite exacto de herramienta.
- `excel`: nombre visible del Excel.
- `excel_path`: ruta completa del Excel.
- `path`: carpeta efectiva de la corrida.
- `disenador`.
- `filas_excel`.
- `filas_seleccionadas`.
- `grupos_consolidados`.
- `pdfs_generados`.
- `mockups_faltantes`.
- `styles`.
- `tallas`.

No se crea corrida si la validacion no encuentra faltantes por generar.

## 9. Campos Registrados Por Item/Output

`rmc_mockuptool_items` registra una fila vigente por PDF generado correctamente:

- `id`: autoincremental.
- `run_id`.
- `herramienta`.
- `fila_excel`.
- `wo`.
- `ship_order`.
- `style`.
- `style_family`.
- `equipo`.
- `variante`.
- `version`.
- `talla`.
- `piezas`.
- `archivo`: nombre del PDF.
- `path`: ruta completa del PDF.
- `estado`.
- `error`.
- `tiempo`.
- `clave`: identificador antiduplicado `UNIQUE`.
- `fecha_embarque`.
- `impreso`: `0` o `1`.

Los PDFs nuevos se registran con `impreso=0`. El `upsert` por `clave` conserva `impreso=1` si ya estaba marcado.

## 10. Estados Que Maneja

Estados de validacion/generacion:

- `FALTANTE`: no existe archivo ni registro; puede generarse.
- `YA_CREADO`: existe archivo y registro; se omite.
- `ARCHIVO_SIN_REGISTRO`: existe archivo, pero no registro; se omite y requiere revision/backfill.
- `REGISTRADO_SIN_ARCHIVO`: existe registro, pero no archivo; se omite y requiere revision.
- `CONFLICTO`: clave o archivo destino duplicado dentro del Excel filtrado; bloquea generacion.

Estado de impresion, independiente de generacion:

- `IMPRESO`: existe registro con `impreso=1`.
- `NO IMPRESO`: existe PDF y registro, pero `impreso=0`.
- `SIN REGISTRO`: no existe item donde guardar impresion.

`impreso` nunca decide regeneracion.

## 11. Como Evita Duplicados

MockupTool usa dos capas:

- Validacion previa: detecta claves duplicadas y paths duplicados en el Excel filtrado.
- SQLite: `rmc_mockuptool_items.clave` tiene restriccion `UNIQUE`.

Claves actuales:

```text
Personalizadas:
bulk || Ship Order || WO || Style || Equipo/Color || Talla consolidada

Genericas:
samples || WO || Roster || Style || Equipo/Color
```

Si se registra una clave existente, SQLite actualiza la fila vigente en vez de crear otra.

## 12. Como Valida Si Ya Existe Un Archivo

`Validar` construye el `expectedPath` de cada grupo consolidado y consulta:

- `fs.existsSync(expectedPath)` para verificar disco.
- `rmc_mockuptool_items` por `clave` para verificar SQLite.

La combinacion archivo/registro determina el estado. `Validar` no escribe archivos ni SQLite.

`Generar PDFs` vuelve a validar antes de procesar y genera solamente `FALTANTE`. Si un archivo aparece antes de escribir, lo omite y no lo reemplaza.

## 13. Partes Especificas De Nike Que No Deben Copiarse Directo

No copiar directamente a 27/Rapid:

- Tokens de Excel `OD`, `ST`, `IH`, `TB`, `AS`, `SS`, `JR` como reglas universales.
- Familias `A1000`, `Y1000`, `A1500`, `Y1500`, `A2000`, `Y2000`.
- Inferencia PLL/WLL.
- Catalogos de equipos Nike.
- Rutas de mockups bajo `NIKE LACROSSE/RMCOp-NIKE/ASSETS/MOCKUPS`.
- Nombres de seccion `Personalizadas` y `Genericas` si no representan el flujo 27/Rapid.
- Herramientas SQLite `RMC MockupTool Personalizada` y `RMC MockupTool Genericas` para datos de otro CEP.
- Coordenadas de estampado, porque dependen del layout visual de cada maqueta PDF.
- Uso de `rmc_nike_style_variants` para decidir productos no Nike.

Advertencia: en 27/Rapid la maqueta PDF es una referencia visual del pedido, no la plantilla interna de produccion. Copiar la resolucion Nike de style/equipo podria contaminar el modelo con supuestos falsos.

## 14. Partes Genericas Reutilizables Conceptualmente

Ideas reutilizables:

- Separar preparar, validar, generar, registrar e imprimir.
- Validar sin escribir.
- Volver a validar justo antes de generar.
- Procesar solamente faltantes.
- No reemplazar archivos existentes.
- Separar archivo esperado, registro SQLite y estado de impresion.
- Usar una `clave` estable antiduplicado.
- Registrar run con contexto de entrada/salida.
- Registrar item/output con ruta exacta y estado.
- Guardar log tecnico de respaldo.
- Tratar inconsistencias archivo/BD como warning, no como regeneracion automatica.
- Mantener `order_id`/`line_id` como identidad de negocio separada del nombre visible del PDF.

## 15. Contrato Minimo Que MockupTool Deberia Entregar A RMC Optimizador

El conocimiento transferible no deberia ser codigo Nike, sino un contrato:

- Identidad del pedido.
- Ruta de maqueta PDF base.
- Datos que se deben estampar.
- Ruta final esperada.
- Estado de validacion/generacion.
- Registro persistente con clave antiduplicado.
- Errores y advertencias reconciliables.

Para `RMC Optimizador`, el flujo deberia decidir primero sus propias entidades: pedido, linea, cliente, lista/roster, producto/style, maqueta visual y plantilla interna de produccion.

## Contrato Propuesto Para 27/Rapid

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

## PENDIENTE DE VALIDAR Para 27/Rapid

- Cuales son los identificadores estables reales: `order_id`, `line_id`, WO, roster, lista o combinacion.
- Si `roster_xls_path` siempre existe o si algunos pedidos llegan sin Excel.
- Si cada pedido tiene una sola maqueta PDF o varias por linea/producto.
- Que datos exactos deben estamparse sobre la maqueta PDF.
- Coordenadas por tipo de maqueta.
- Reglas de nombre de archivo para 27 Sports y Rapid.
- Si el registro debe vivir en tablas nuevas de `RMC Optimizador` o en una capa compartida acordada.
- Como se enlaza el PDF generado con el flujo de plantilla interna.

## Resumen Corto

`RMC MockupTool` genera PDFs anotados a partir de Excel Nike y mockups base PDF. Su valor reusable para `RMC Optimizador` no esta en las reglas Nike, sino en el flujo seguro: validar sin escribir, generar solo faltantes, no reemplazar archivos, registrar run/item con ruta exacta y mantener una clave antiduplicado.

## Archivos Revisados

- `AGENTS.md`.
- `CURRENT_STATE.md`.
- `TASK_ROUTER.md`.
- `README.md`.
- `docs/processes/PRODUCTION_FLOW.md`.
- `docs/processes/EXCEL_AND_CONSOLIDATION.md`.
- `docs/processes/VALIDATION_AND_GENERATION.md`.
- `docs/processes/PDF_OUTPUT_AND_NAMING.md`.
- `docs/sqlite/SQLITE_AND_LOGS.md`.
- `src/generate.js`.
- `src/history.js`.

## Documento Creado

```text
docs/integration/MOCKUPTOOL_MAQUETAS_LOGIC_FOR_RMC_OPTIMIZADOR.md
```

## Riesgos O Preguntas Abiertas

- Riesgo: trasladar inferencias Nike a 27/Rapid produciria nombres, claves y rutas incorrectas.
- Riesgo: registrar outputs de otro CEP en tablas actuales de MockupTool podria mezclar historial operativo.
- Riesgo: usar `archivo` como identidad seria fragil; debe usarse una clave de negocio estable.
- Pregunta: que entidad de `RMC Optimizador` sera la fuente de verdad del pedido y sus lineas.
- Pregunta: si 27/Rapid requiere impresion desde este flujo o solo generacion/registro del PDF visual.
