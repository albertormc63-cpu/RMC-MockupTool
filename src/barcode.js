const bwipjs = require("bwip-js");

//196652--A1500H-1-CP-11/9 -> Nike
//178328-80799.26-T1625Y-5-R-18/9 -> 27/Rapid

const INCH = 72;
// Cambiar a true solo cuando se apruebe generar maquetas con codigo de barras.
const ENABLE_ORDER_BARCODES = false;
const BARCODE_POSITION = {
  x: 7.0,
  y: 1.3921
};
const BARCODE_SIZE = {
  width: 3.0,
  height: 0.6507
};
const BARCODE_IMAGE_SCALE = 6;

function buildBarcodeValue({ wo, style, qty, fechaEmbarque }) {
  return [
    wo,
    style,
    qty,
    formatBarcodeDate(fechaEmbarque)
  ]
    .map(value => String(value ?? "").trim())
    .join("-");
}

async function generateBarcodePng(value) {
  return bwipjs.toBuffer({
    bcid: "code128",
    text: value,
    scale: BARCODE_IMAGE_SCALE,
    height: 15,
    includetext: true,
    textxalign: "center"
  });
}

async function drawOrderBarcode(pdf, page, order, fechaEmbarque, options) {
  if (!isOrderBarcodeEnabled(options)) {
    return null;
  }

  const value = buildBarcodeValue({
    wo: order && order.wo,
    style: order && order.style,
    qty: order && order.qty,
    fechaEmbarque
  });
  const png = await generateBarcodePng(value);
  const image = await pdf.embedPng(png);
  const target = Object.assign({}, BARCODE_POSITION, BARCODE_SIZE, options || {});

  page.drawImage(image, {
    x: target.x * INCH,
    y: target.y * INCH,
    width: target.width * INCH,
    height: target.height * INCH
  });

  return value;
}

function isOrderBarcodeEnabled(options) {
  if (options && Object.prototype.hasOwnProperty.call(options, "enabled")) {
    return Boolean(options.enabled);
  }

  return ENABLE_ORDER_BARCODES;
}

function formatBarcodeDate(value) {
  const text = String(value ?? "").trim();
  const match = text.match(/^0?(\d{1,2})\/0?(\d{1,2})$/);
  return match ? `${Number(match[1])}/${Number(match[2])}` : text;
}

module.exports = {
  BARCODE_IMAGE_SCALE,
  BARCODE_POSITION,
  BARCODE_SIZE,
  ENABLE_ORDER_BARCODES,
  buildBarcodeValue,
  drawOrderBarcode,
  formatBarcodeDate,
  generateBarcodePng,
  isOrderBarcodeEnabled
};
