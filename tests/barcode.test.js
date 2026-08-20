const assert = require("assert");
const fs = require("fs");
const { PDFDocument } = require("pdf-lib");
const {
  BARCODE_IMAGE_SCALE,
  BARCODE_POSITION,
  BARCODE_SIZE,
  ENABLE_ORDER_BARCODES,
  buildBarcodeValue,
  drawOrderBarcode,
  formatBarcodeDate,
  generateBarcodePng,
  isOrderBarcodeEnabled
} = require("../src/barcode");

async function test() {
  const data = {
    wo: "176513",
    style: "A2000A",
    qty: 2,
    fechaEmbarque: "14/8"
  };

  const value = buildBarcodeValue(data);
  assert.strictEqual(value, "176513-A2000A-2-14/8");
  assert.strictEqual(formatBarcodeDate("04/08"), "4/8");
  assert.strictEqual(formatBarcodeDate("14/08"), "14/8");
  assert.strictEqual(BARCODE_POSITION.x, 7.0);
  assert.strictEqual(BARCODE_POSITION.y, 1.3921);
  assert.strictEqual(BARCODE_SIZE.width, 3.0);
  assert.strictEqual(BARCODE_SIZE.height, 0.6507);
  assert.strictEqual(BARCODE_IMAGE_SCALE, 6);
  assert.strictEqual(ENABLE_ORDER_BARCODES, false);
  assert.strictEqual(isOrderBarcodeEnabled(), false);
  assert.strictEqual(isOrderBarcodeEnabled({ enabled: true }), true);

  const png = await generateBarcodePng(value);
  assert(Buffer.isBuffer(png), "Debe generar PNG en memoria.");
  assert.strictEqual(png.slice(1, 4).toString("ascii"), "PNG");

  const disabledPdf = await PDFDocument.create();
  const disabledPage = disabledPdf.addPage([11 * 72, 8.5 * 72]);
  const skippedValue = await drawOrderBarcode(disabledPdf, disabledPage, data, data.fechaEmbarque);

  assert.strictEqual(skippedValue, null, "Por default no debe incrustar barcodes en produccion.");

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([11 * 72, 8.5 * 72]);
  const drawnValue = await drawOrderBarcode(pdf, page, data, data.fechaEmbarque, { enabled: true });
  const bytes = await pdf.save();
  const previewPath = "./tests/barcode-preview.svg";

  assert.strictEqual(drawnValue, value);
  assert(bytes.length > 1000, "Debe dibujar el barcode en el PDF en memoria.");
  assert.strictEqual(fs.existsSync(previewPath), false, "La prueba no debe dejar SVG de preview.");
  assert.strictEqual(fs.existsSync("./tests/barcode-preview.png"), false, "La prueba no debe dejar PNG de preview.");

  console.log("barcode.test.js OK");
}

test().catch(error => {
  console.error("Error:", error);
  process.exit(1);
});
