#!/usr/bin/env node

const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");
const history = require("../src/history");
const variantCatalog = require("../src/variantCatalog");

const SQLITE_BIN = fs.existsSync("/usr/bin/sqlite3") ? "/usr/bin/sqlite3" : "sqlite3";

function parseArgs(argv) {
  const options = {
    db: history.DB_PATH,
    output: variantCatalog.RESERVE_PATH
  };

  argv.forEach(function (arg) {
    const match = String(arg || "").match(/^--([^=]+)=(.*)$/);

    if (!match) {
      throw new Error(`Argumento no reconocido: ${arg}`);
    }

    if (match[1] === "db") {
      options.db = match[2];
    } else if (match[1] === "output") {
      options.output = match[2];
    } else {
      throw new Error(`Opcion no reconocida: --${match[1]}`);
    }
  });

  return options;
}

function readVariants(dbPath) {
  const result = childProcess.spawnSync(SQLITE_BIN, ["-json", dbPath, `
    SELECT
      id,
      variant_code,
      variant_name,
      is_active,
      is_official_team,
      requires_design_code,
      team_code,
      team_name,
      team_market,
      team_mascot,
      team_gender,
      file_team_name,
      design_code,
      design_name,
      template_name_placeholder,
      template_number_placeholder,
      aliases,
      liga,
      mockup_folder,
      mockup_file_pattern,
      mockup_source_type,
      mockup_status
    FROM rmc_nike_style_variants
    WHERE is_active = 1
    ORDER BY variant_code, team_code, design_code, id;
  `], { encoding: "utf8" });

  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || "sqlite3 fallo al leer variantes.").trim());

  return JSON.parse(result.stdout || "[]").map(rowToEntry);
}

function rowToEntry(row) {
  return {
    id: String(row.id || ""),
    variantCode: row.variant_code || "",
    variantName: row.variant_name || "",
    isActive: Number(row.is_active) !== 0,
    isOfficialTeam: Number(row.is_official_team) === 1,
    requiresDesignCode: Number(row.requires_design_code) === 1,
    teamCode: row.team_code || "",
    teamName: row.team_name || "",
    teamMarket: row.team_market || "",
    teamMascot: row.team_mascot || "",
    teamGender: row.team_gender || "",
    fileTeamName: row.file_team_name || "",
    designCode: row.design_code || "",
    designName: row.design_name || "",
    templateNamePlaceholder: row.template_name_placeholder || "",
    templateNumberPlaceholder: row.template_number_placeholder || "",
    aliases: splitAliases(row.aliases),
    liga: row.liga || "",
    mockupFolder: row.mockup_folder || "",
    mockupFilePattern: row.mockup_file_pattern || "",
    mockupSourceType: row.mockup_source_type || "",
    mockupStatus: row.mockup_status || ""
  };
}

function splitAliases(value) {
  return String(value || "")
    .split(/[,;|]/)
    .map(function (part) { return part.trim(); })
    .filter(Boolean);
}

function writeReserve(outputPath, variants) {
  const payload = {
    schemaVersion: 1,
    source: {
      table: "rmc_nike_style_variants",
      dbPath: history.DB_PATH,
      syncedAt: new Date().toISOString()
    },
    variants
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(options.db)) {
    throw new Error(`No existe la BD fuente: ${options.db}`);
  }

  const variants = readVariants(options.db);
  writeReserve(options.output, variants);

  console.log(`styleVariantReserve actualizado: ${options.output}`);
  console.log(`Variantes exportadas: ${variants.length}`);
}

if (require.main === module) {
  main();
}
