const assert = require("assert");
const XLSX = require("xlsx");
const variantCatalog = require("../src/variantCatalog");
const {
  DEFAULT_MOCKUPS,
  MODE_SAMPLES,
  buildMockupPath,
  buildSamplesOutputPath,
  getBulkSignaturePosition,
  getBulkTextPosition,
  readExcelBuffer,
  selectJobRows,
  summarizeExcel,
  validateExcelMode
} = require("../src/generate");

variantCatalog.__setRowsForTesting([
  {
    variant_code: "A",
    variant_name: "Away",
    is_official_team: 1,
    team_code: "X006",
    team_name: "OD Whipsnakes",
    team_market: "Maryland",
    team_mascot: "Whipsnakes",
    file_team_name: "Maryland Whipsnakes",
    aliases: "Maryland; Whipsnakes; OD Whipsnakes; X006; Bayhawk; WPSN",
    liga: "PLL",
    mockup_folder: "STANDARD/MASCULINO",
    mockup_file_pattern: "PLL Maryland Whipsnakes Away.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf"
  },
  {
    variant_code: "A",
    variant_name: "Away",
    is_official_team: 1,
    team_code: "X007",
    team_name: "OD Waterdogs",
    team_market: "Philadelphia",
    team_mascot: "Waterdogs",
    file_team_name: "Philadelphia Waterdogs",
    aliases: "Philadelphia; Waterdogs; OD Waterdogs; X007; Barrage; WD",
    liga: "PLL",
    mockup_folder: "STANDARD/MASCULINO",
    mockup_file_pattern: "PLL Philadelphia Waterdogs Away.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf"
  },
  {
    variant_code: "A",
    variant_name: "Away",
    is_official_team: 1,
    team_code: "X008",
    team_name: "OD Redwoods",
    team_market: "California",
    team_mascot: "Redwoods",
    file_team_name: "California Redwoods",
    aliases: "California; Redwoods; OD Redwoods; X008; Riptide; Rdwd",
    liga: "PLL",
    mockup_folder: "STANDARD/MASCULINO",
    mockup_file_pattern: "PLL California Redwoods Away.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf"
  },
  {
    variant_code: "SS",
    variant_name: "Special / Foundation Designs",
    requires_design_code: 1,
    design_code: "GNB1",
    design_name: "Green Beret Foundation",
    aliases: "Green Beret; Green Beret Fundation; Green Beret Foundation; GBF",
    mockup_folder: "STARS STRIPES",
    mockup_file_pattern: "PLL-GBF.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf"
  },
  {
    variant_code: "SS",
    variant_name: "Special / Foundation Designs",
    requires_design_code: 1,
    design_code: "NYS1",
    design_name: "Navy SEAL Foundation",
    aliases: "Navy SEALs; Navy Seal Foundation; Navy SEALs Foundation; NSF",
    mockup_folder: "STARS STRIPES",
    mockup_file_pattern: "PLL-NSF.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf"
  },
  {
    variant_code: "JR",
    variant_name: "JR Championship",
    aliases: "JR Championship; Jr.Champ; Jr Champ; JR Champ"
  },
  {
    variant_code: "TB",
    variant_name: "Throwback",
    mockup_folder: "THROWBACK",
    mockup_file_pattern: "{liga} {file_team_name} TB.pdf",
    mockup_source_type: "pdf",
    mockup_status: "pattern_pdf"
  },
  {
    variant_code: "IH",
    variant_name: "Indigenous Heritage",
    aliases: "IH; Indigenous Heritage",
    mockup_folder: "INDIGENOUS HERITAGE",
    mockup_file_pattern: "{liga} {file_team_name} IH.pdf",
    mockup_source_type: "pdf",
    mockup_status: "pattern_pdf"
  },
  {
    variant_code: "AS",
    variant_name: "All Star",
    design_code: "AS-F-TA",
    design_name: "Home / East",
    aliases: "Home; East; TeamA; Team A; X001; HAS1",
    mockup_folder: "ALL STARS",
    mockup_file_pattern: "WLL All Star Game Home.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf",
    liga: "WLL"
  },
  {
    variant_code: "AS",
    variant_name: "All Star",
    design_code: "AS-F-TB",
    design_name: "Away / West",
    aliases: "Away; West; TeamB; Team B; X002; AAS1",
    mockup_folder: "ALL STARS",
    mockup_file_pattern: "WLL All Star Game Away.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf",
    liga: "WLL"
  },
  {
    variant_code: "AS",
    variant_name: "All Star",
    design_code: "AS-M-TA",
    design_name: "Home / East",
    aliases: "Home; East; TeamA; Team A; X001; HAS1",
    mockup_folder: "ALL STARS",
    mockup_file_pattern: "PLL All Star Game Home.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf",
    liga: "PLL"
  },
  {
    variant_code: "AS",
    variant_name: "All Star",
    design_code: "AS-M-TB",
    design_name: "Away / West",
    aliases: "Away; West; TeamB; Team B; X002; AAS1",
    mockup_folder: "ALL STARS",
    mockup_file_pattern: "PLL All Star Game Away.pdf",
    mockup_source_type: "pdf",
    mockup_status: "ready_pdf",
    liga: "PLL"
  }
]);

const modeValidation = validateExcelMode("NIKE SS 3 JUL.xlsx", "samples");
assert.strictEqual(modeValidation.valid, true, "SS debe ser un codigo valido de Genericas.");
assert.strictEqual(validateExcelMode("NIKE JR 3 JUL.xlsx", "samples").valid, true, "JR activo en BD debe cargar en Genericas.");
assert.strictEqual(validateExcelMode("NIKE AS 3 JUL.xlsx", "samples").valid, true, "AS activo en BD debe cargar en Genericas.");
assert.strictEqual(validateExcelMode("NIKE TB 3 JUL.xlsx", "samples").valid, true, "TB activo en reserva debe cargar en Genericas.");

const workbook = XLSX.utils.book_new();
const sheet = XLSX.utils.aoa_to_sheet([
  ["WO", "Style", "Roster", "QTY", "Color", "Emb"],
  ["173833", "A1000SS", "79229-26", "250", "79405-26 PLL-GBF.jpg", "3-JUL"],
  ["173829", "A1000SS", "79230-26", "48", "79406-26 PLL-NSF.jpg", "3-JUL"],
  ["173846", "A1500SS", "79241-26", "16", "79407-26 PLL-GBF Shorts.jpg", "3-JUL"],
  ["173847", "Y1500SS", "79242-26", "17", "79408-26 PLL-NSF Shorts.jpg", "3-JUL"],
  ["173830", "A1000AS", "79231-26", "12", "Team A", "3-JUL"],
  ["173834", "A1000AS", "79238-26", "13", "Team B", "3-JUL"],
  ["173840", "A1000JR", "79234-26", "8", "PLL Utah Archers JR Champ", "3-JUL"],
  ["173841", "Y1000JR", "79235-26", "9", "PLL New York Atlas JR Champ", "3-JUL"],
  ["173842", "A1500JR", "79236-26", "10", "PLL Philadelphia Waterdogs JR Champ Shorts", "3-JUL"],
  ["173843", "Y1500JR", "79237-26", "11", "PLL California Redwoods JR Champ Shorts", "3-JUL"],
  ["173831", "A1000", "79232-26", "24", "Utah-Archers-Home-Fields-5.jpg", "3-JUL"],
  ["173832", "Y1000", "79233-26", "36", "New-York-Atlas-Away-Baptiste-9.jpg", "3-JUL"],
  ["173844", "A1500H", "79239-26", "14", "Boston-Cannons-Home-Fields-5.jpg", "3-JUL"],
  ["173845", "Y1500A", "79240-26", "15", "Boston-Cannons-Away-Baptiste-9.jpg", "3-JUL"]
]);
XLSX.utils.book_append_sheet(workbook, sheet, "Hoja1");

const excel = readExcelBuffer(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }), "samples");
const greenBeret = excel.rows[0];
const navySeal = excel.rows[1];
const adultGreenBeretShorts = excel.rows[2];
const youthNavySealShorts = excel.rows[3];
const allStarTeamA = excel.rows[4];
const allStarTeamB = excel.rows[5];
const adultJrChamp = excel.rows[6];
const youthJrChamp = excel.rows[7];
const adultJrChampShorts = excel.rows[8];
const youthJrChampShorts = excel.rows[9];
const standardHome = excel.rows[10];
const standardAway = excel.rows[11];
const standardAdultShortsHome = excel.rows[12];
const standardYouthShortsAway = excel.rows[13];
const throwbackWorkbook = XLSX.utils.book_new();
const throwbackSheet = XLSX.utils.aoa_to_sheet([
  ["x"],
  ["24 JULIO"],
  ["SHIP O", "WO#", "Style", "Team / Color", "Size", "Pzs", "Last Name", "#"],
  ["5546414", "175390", "A1000TB", "X008 OD Rdwd Riptide", "XLG", "1", "Kirst", "15"],
  ["5546414", "175391", "A1000TB", "X006 OD WPSN Bayhawk", "XLG", "1", "Spallina", "22"],
  ["5546414", "175392", "A1000TB", "X007 OD WD Barrage", "XLG", "1", "Lewis", "7"],
  ["5546414", "175393", "A1500TB", "X008 OD Rdwd Riptide", "XLG", "1", "Kirst", "15"],
  ["5546414", "175394", "Y1500TB", "X007 OD WD Barrage", "SML", "1", "Lewis", "7"],
  ["5546414", "175395", "A1500IH", "X006 OD WPSN Bayhawk", "XLG", "1", "Spallina", "22"],
  ["5546414", "175396", "Y1500IH", "X008 OD Rdwd Riptide", "SML", "1", "Kirst", "15"]
]);
XLSX.utils.book_append_sheet(throwbackWorkbook, throwbackSheet, "Hoja1");
const throwbackRows = readExcelBuffer(XLSX.write(throwbackWorkbook, { type: "buffer", bookType: "xlsx" }), "bulk").rows;
const summary = summarizeExcel(excel);
const allStarSelection = selectJobRows(excel.rows, {
  styles: ["A1000"],
  variants: ["ALL STAR"]
}, MODE_SAMPLES);

assert.strictEqual(summary.variants.indexOf("ALL STAR") !== -1, true);
assert.strictEqual(summary.variants.indexOf("STANDARD") !== -1, true);
assert.strictEqual(summary.variants.indexOf("SPECIAL / FOUNDATION DESIGNS") !== -1, true);
assert.strictEqual(summary.variants.indexOf("JR CHAMPIONSHIP") !== -1, true);
assert.strictEqual(summary.variantsByStyle.A1000.indexOf("ALL STAR") !== -1, true);
assert.strictEqual(allStarSelection.filteredRows.length, 2);
assert.deepStrictEqual(allStarSelection.filteredRows.map(function (row) { return row.color; }), ["Team A", "Team B"]);

assert.strictEqual(greenBeret.variant, "SS");
assert.strictEqual(greenBeret.designInfo.designName, "Green Beret Foundation");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, greenBeret).endsWith("STARS STRIPES/PLL-GBF.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", greenBeret),
  "/tmp/out/A1000/3-JUL/79229-26 - PLL Green Beret Foundation - A1000SS - 250pz.pdf"
);

assert.strictEqual(navySeal.variant, "SS");
assert.strictEqual(navySeal.designInfo.designName, "Navy SEAL Foundation");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, navySeal).endsWith("STARS STRIPES/PLL-NSF.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", navySeal),
  "/tmp/out/A1000/3-JUL/79230-26 - PLL Navy SEAL Foundation - A1000SS - 48pz.pdf"
);

assert.strictEqual(adultGreenBeretShorts.variant, "SS");
assert.strictEqual(adultGreenBeretShorts.garmentType, "shorts");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, adultGreenBeretShorts).endsWith("STARS STRIPES/PLL-GBF Shorts.pdf"), true);

assert.strictEqual(youthNavySealShorts.variant, "SS");
assert.strictEqual(youthNavySealShorts.garmentType, "shorts");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, youthNavySealShorts).endsWith("STARS STRIPES/PLL-NSF Shorts.pdf"), true);

assert.strictEqual(allStarTeamA.variant, "AS");
assert.strictEqual(allStarTeamA.designInfo.code, "AS-M-TA");
assert.strictEqual(allStarTeamA.designInfo.designName, "Home / East");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, allStarTeamA).endsWith("ALL STARS/PLL All Star Game Home.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", allStarTeamA),
  "/tmp/out/A1000/3-JUL/79231-26 - PLL Home East - A1000AS - 12pz.pdf"
);

assert.strictEqual(allStarTeamB.variant, "AS");
assert.strictEqual(allStarTeamB.designInfo.code, "AS-M-TB");
assert.strictEqual(allStarTeamB.designInfo.designName, "Away / West");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, allStarTeamB).endsWith("ALL STARS/PLL All Star Game Away.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", allStarTeamB),
  "/tmp/out/A1000/3-JUL/79238-26 - PLL Away West - A1000AS - 13pz.pdf"
);
assert.strictEqual(variantCatalog.findDesign("AS", "All Star", { line: "PLL" }), null);
assert.strictEqual(variantCatalog.findDesign("AS", "PLL All Star Game", { line: "PLL" }), null);
assert.strictEqual(variantCatalog.findDesign("AS", "AS-M-TB", { line: "PLL" }).designName, "Away / West");

assert.strictEqual(adultJrChamp.variant, "JR");
assert.strictEqual(adultJrChamp.variantLabel, "JR Champ");
assert.strictEqual(adultJrChamp.garmentType, "top");
assert.strictEqual(adultJrChamp.teamInfo.nickname, "Archers");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, adultJrChamp).endsWith("JR CHAMPIONSHIP/PLL Utah Archers JR Champ.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", adultJrChamp),
  "/tmp/out/A1000/3-JUL/79234-26 - PLL Utah Archers JR Champ - A1000JR - 8pz.pdf"
);

assert.strictEqual(youthJrChamp.variant, "JR");
assert.strictEqual(youthJrChamp.variantLabel, "JR Champ");
assert.strictEqual(youthJrChamp.garmentType, "top");
assert.strictEqual(youthJrChamp.teamInfo.nickname, "Atlas");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, youthJrChamp).endsWith("JR CHAMPIONSHIP/PLL New York Atlas JR Champ.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", youthJrChamp),
  "/tmp/out/Y1000/3-JUL/79235-26 - PLL New York Atlas JR Champ - Y1000JR - 9pz.pdf"
);

assert.strictEqual(adultJrChampShorts.variant, "JR");
assert.strictEqual(adultJrChampShorts.variantLabel, "JR Champ Shorts");
assert.strictEqual(adultJrChampShorts.garmentType, "shorts");
assert.strictEqual(adultJrChampShorts.teamInfo.nickname, "Waterdogs");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, adultJrChampShorts).endsWith("JR CHAMPIONSHIP/PLL Philadelphia Waterdogs JR Champ Shorts.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", adultJrChampShorts),
  "/tmp/out/A1500/3-JUL/79236-26 - PLL Philadelphia Waterdogs JR Champ Shorts - A1500JR - 10pz.pdf"
);

assert.strictEqual(youthJrChampShorts.variant, "JR");
assert.strictEqual(youthJrChampShorts.variantLabel, "JR Champ Shorts");
assert.strictEqual(youthJrChampShorts.garmentType, "shorts");
assert.strictEqual(youthJrChampShorts.teamInfo.nickname, "Redwoods");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, youthJrChampShorts).endsWith("JR CHAMPIONSHIP/PLL California Redwoods JR Champ Shorts.pdf"), true);
assert.strictEqual(
  buildSamplesOutputPath("/tmp/out", youthJrChampShorts),
  "/tmp/out/Y1500/3-JUL/79237-26 - PLL California Redwoods JR Champ Shorts - Y1500JR - 11pz.pdf"
);

assert.strictEqual(standardHome.variant, "STANDARD");
assert.strictEqual(standardHome.version, "Home");
assert.strictEqual(standardHome.teamInfo.nickname, "Archers");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, standardHome).endsWith("STANDARD/MASCULINO/PLL Utah Archers Home.pdf"), true);

assert.strictEqual(standardAway.variant, "STANDARD");
assert.strictEqual(standardAway.version, "Away");
assert.strictEqual(standardAway.teamInfo.nickname, "Atlas");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, standardAway).endsWith("STANDARD/MASCULINO/PLL New York Atlas Away.pdf"), true);

assert.strictEqual(standardAdultShortsHome.variant, "STANDARD");
assert.strictEqual(standardAdultShortsHome.version, "Home");
assert.strictEqual(standardAdultShortsHome.garmentType, "shorts");
assert.strictEqual(standardAdultShortsHome.teamInfo.nickname, "Cannons");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, standardAdultShortsHome).endsWith("STANDARD/MASCULINO/PLL Boston Cannons Home Shorts.pdf"), true);
assert.deepStrictEqual(getBulkTextPosition(standardAdultShortsHome).style, { x: 2.02, y: 1.80 });
assert.deepStrictEqual(getBulkTextPosition(standardAdultShortsHome).qty, { x: 3.00, y: 6.60 });
assert.deepStrictEqual(getBulkSignaturePosition(standardAdultShortsHome), { x: 5.00, y: 1.30 });

assert.strictEqual(standardYouthShortsAway.variant, "STANDARD");
assert.strictEqual(standardYouthShortsAway.version, "Away");
assert.strictEqual(standardYouthShortsAway.garmentType, "shorts");
assert.strictEqual(standardYouthShortsAway.teamInfo.nickname, "Cannons");
assert.strictEqual(buildMockupPath(DEFAULT_MOCKUPS, standardYouthShortsAway).endsWith("STANDARD/MASCULINO/PLL Boston Cannons Away Shorts.pdf"), true);
assert.deepStrictEqual(getBulkTextPosition(standardYouthShortsAway).size, { x: 0.58, y: 6.89 });

assert.deepStrictEqual(
  throwbackRows.slice(0, 3).map(function (row) { return row.teamInfo.nickname; }),
  ["Riptide", "Bayhawk", "Barrage"],
  "TB debe resolver nicknames alternos desde aliases del catalogo."
);
assert.deepStrictEqual(
  throwbackRows.map(function (row) { return buildMockupPath(DEFAULT_MOCKUPS, row).replace(DEFAULT_MOCKUPS + "/", ""); }),
  [
    "THROWBACK/PLL California Riptide TB.pdf",
    "THROWBACK/PLL Maryland Bayhawk TB.pdf",
    "THROWBACK/PLL Philadelphia Barrage TB.pdf",
    "THROWBACK/PLL California Riptide TB Shorts.pdf",
    "THROWBACK/PLL Philadelphia Barrage TB Shorts.pdf",
    "INDIGENOUS HERITAGE/PLL Maryland Bayhawk IH Shorts.pdf",
    "INDIGENOUS HERITAGE/PLL California Riptide IH Shorts.pdf"
  ],
  "TB/IH debe construir mockups desde el patron del catalogo y respetar shorts."
);

console.log("ss-variant.test.js OK");
