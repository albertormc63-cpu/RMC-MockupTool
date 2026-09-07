# Salida PDF Y Nombres

## Mockups Base

Raiz predeterminada:

```text
/Volumes/Fullsize/PATRONES ACOMODADOS PARA ROLLO/NIKE LACROSSE/RMCOp-NIKE/ASSETS/MOCKUPS
```

Resolucion:

```text
STANDARD/<MASCULINO|FEMENINO>/<Linea> <Ciudad> <Equipo> <Home|Away>.pdf
STANDARD/MASCULINO/<Linea> <Ciudad> <Equipo> <Home|Away> Shorts.pdf
INDIGENOUS HERITAGE/<Linea> <Ciudad> <Equipo> IH.pdf
INDIGENOUS HERITAGE/<Linea> <Ciudad> <Equipo> IH Shorts.pdf
THROWBACK/<Linea> <Ciudad> <Equipo> TB.pdf
THROWBACK/<Linea> <Ciudad> <Equipo> TB Shorts.pdf
STARS STRIPES/PLL-GBF.pdf
STARS STRIPES/PLL-NSF.pdf
STARS STRIPES/PLL-GBF Shorts.pdf
STARS STRIPES/PLL-NSF Shorts.pdf
ALL STARS/<PLL|WLL> All Star Game <Home|Away>.pdf
JR CHAMPIONSHIP/PLL <Ciudad> <Equipo> JR Champ.pdf
JR CHAMPIONSHIP/PLL <Ciudad> <Equipo> JR Champ Shorts.pdf
```

Si no puede resolverse linea, equipo, variante, design_code o version Standard, el pedido se reporta como mockup faltante.
Las variantes especiales se identifican desde `src/config/styleVariantReserve.json`, exportado desde `rmc_nike_style_variants`. El CEP usa `variant_code`, `variant_name`, `design_code`, `aliases`, `liga`, `mockup_folder`, `mockup_file_pattern`, `mockup_source_type` y datos de equipo para resolver `SS`, `AS`, `IH` y `TB`. `JR` usa el codigo activo de la reserva para habilitar Genericas y resuelve los PDFs de `JR CHAMPIONSHIP` segun equipo y tipo de prenda.

## Anotacion

Personalizadas estampa fecha del titulo, WO, Style, piezas, talla y firma.
En `A1500`/`Y1500` usa el acomodo de shorts: datos superiores para fecha/WO/talla/piezas y Style/firma en la zona inferior de la mockup.

Genericas estampa fecha de `Emb`, WO, Roster, Style, piezas y firma.

## Codigo De Barras

La generacion de codigo de barras esta preparada pero apagada por default con `ENABLE_ORDER_BARCODES = false` en `src/barcode.js`. Cuando esa bandera se cambia a `true`, cada PDF generado incrusta un codigo de barras Code 128 como PNG en memoria con el valor:

```text
WO-Style-Pzs-Emb
```

Ejemplo:

```text
176513-A2000A-2-14/8
```

El PNG se genera en memoria con `bwip-js` y se incrusta en el PDF con `pdf-lib`; no se guarda ningun archivo temporal durante la generacion. La posicion es distancia `7 in` y altura `1.3921 in`. La caja objetivo del barcode es `3 in` por `0.6507 in`.

Fuente preferida:

```text
/Users/rmlsub1/Library/Fonts/Aldrich-Regular.ttf
```

Si Aldrich no existe se usa Helvetica Bold. Las firmas deben ser PNG, JPG o JPEG. Un SVG sin version raster provoca error para evitar una firma invisible.

Disenadores admitidos:

- `F-ALBERTO`
- `F-THANIA`
- `F-ANTONIO`

## Raiz De Salida

Para `Personalizadas`, valor predeterminado modificable manualmente:

```text
/Volumes/Fullsize/TO PRINT/NIKE ORDERS/LISTAS ON DEMAND
```

El CEP agrega la seccion, el Excel sin extension y las carpetas operativas.

Para `Genericas`, la raiz de salida es la carpeta donde esta el Excel seleccionado. Si no hay ruta fisica de Excel disponible, usa la raiz configurada como respaldo.

## Personalizadas

```text
<raiz>/Personalizadas/<Excel sin extension>/<StyleFamily>/<Talla>/
<WO> - <Linea Ciudad Equipo> - <Style> - <Piezas>pz.pdf
```

- El archivo inicia con WO.
- Un pedido multitalle usa una sola carpeta y plantilla combinada.

## Genericas

```text
<carpeta del Excel>/Genericas/<Excel sin extension>/<StyleFamily>/<Emb>/
<Roster> - <Linea Ciudad Equipo> - <Style> - <Piezas>pz.pdf
```

- El archivo inicia con Roster.
- No agrega WO al inicio.
- La carpeta fisica `<Emb>` conserva el valor operativo del Excel sanitizado.
- La salida queda junto al Excel seleccionado, dentro de la seccion `Genericas`.

## Reglas Compartidas

- Las familias separan adulto/nino, hombre/mujer y prenda mediante `A1000`, `Y1000`, `A1500`, `Y1500`, `A2000`, `Y2000`, etc.
- El CEP no reemplaza archivos existentes ni crea copias durante el flujo seguro.
- `archivo` conserva el nombre del PDF.
- `path` conserva la ruta completa del PDF.
- La carpeta efectiva de la corrida se registra en `rmc_mockuptool_runs.path`.
- La ruta del Excel se registra en `rmc_mockuptool_runs.excel_path`.
