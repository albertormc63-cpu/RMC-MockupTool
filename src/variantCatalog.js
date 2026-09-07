const fs = require("fs");
const path = require("path");

const STANDARD_GENERIC_CODE = "ST";
const GENERIC_EXCEL_EXCLUDED_CODES = ["A", "H"];
const RESERVE_PATH = path.join(__dirname, "config", "styleVariantReserve.json");
const ALL_STAR_TEAM_DESIGNS = {
  A: {
    designName: "Home / East",
    outputName: "Home East",
    mockupSide: "Home",
    aliases: ["Home", "East", "TeamA", "Team A", "X001", "HAS1"],
    tokens: ["TEAM A", "TEAMA", "X001", "HAS1", "HOME", "EAST"]
  },
  B: {
    designName: "Away / West",
    outputName: "Away West",
    mockupSide: "Away",
    aliases: ["Away", "West", "TeamB", "Team B", "X002", "AAS1"],
    tokens: ["TEAM B", "TEAMB", "X002", "AAS1", "AWAY", "WEST"]
  }
};

const fallbackRows = [
  {
    variant_code: "IH",
    variant_name: "Indigenous Heritage"
  },
  {
    variant_code: "TB",
    variant_name: "Throwback"
  },
  {
    variant_code: "AS",
    variant_name: "All Star"
  },
  {
    variant_code: "JR",
    variant_name: "JR Championship",
    aliases: "JR Championship; Jr.Champ; Jr Champ; JR Champ"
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
  }
];

let rowsForTesting = null;
let cachedRows = null;

function getRows() {
  if (rowsForTesting) return rowsForTesting.slice();
  if (cachedRows) return cachedRows.slice();

  try {
    cachedRows = readRowsFromReserve();
  } catch (error) {
    cachedRows = fallbackRows.slice();
  }

  return cachedRows.slice();
}

function readRowsFromReserve() {
  if (!fs.existsSync(RESERVE_PATH)) return fallbackRows.slice();

  const payload = JSON.parse(fs.readFileSync(RESERVE_PATH, "utf8"));
  const variants = Array.isArray(payload && payload.variants) ? payload.variants : [];

  return variants.length ? variants.map(normalizeReserveRow) : fallbackRows.slice();
}

function normalizeReserveRow(row) {
  return {
    id: row.id,
    variant_code: cleanUpper(row.variant_code || row.variantCode),
    variant_name: clean(row.variant_name || row.variantName),
    is_active: row.is_active != null ? row.is_active : row.isActive === false ? 0 : 1,
    is_official_team: row.is_official_team != null ? row.is_official_team : row.isOfficialTeam ? 1 : 0,
    requires_design_code: row.requires_design_code != null ? row.requires_design_code : row.requiresDesignCode ? 1 : 0,
    team_code: clean(row.team_code || row.teamCode),
    team_name: clean(row.team_name || row.teamName),
    team_market: clean(row.team_market || row.teamMarket),
    team_mascot: clean(row.team_mascot || row.teamMascot),
    team_gender: clean(row.team_gender || row.teamGender),
    file_team_name: clean(row.file_team_name || row.fileTeamName),
    design_code: clean(row.design_code || row.designCode),
    design_name: clean(row.design_name || row.designName),
    template_name_placeholder: clean(row.template_name_placeholder || row.templateNamePlaceholder),
    template_number_placeholder: clean(row.template_number_placeholder || row.templateNumberPlaceholder),
    aliases: splitAliases(row.aliases).join("; "),
    liga: cleanUpper(row.liga),
    mockup_folder: clean(row.mockup_folder || row.mockupFolder),
    mockup_file_pattern: clean(row.mockup_file_pattern || row.mockupFilePattern),
    mockup_source_type: clean(row.mockup_source_type || row.mockupSourceType),
    mockup_status: clean(row.mockup_status || row.mockupStatus)
  };
}

function getGenericExcelCodes() {
  const codes = getRows()
    .map(function (row) { return cleanUpper(row.variant_code); })
    .filter(function (code) {
      return code && GENERIC_EXCEL_EXCLUDED_CODES.indexOf(code) === -1;
    });

  codes.push(STANDARD_GENERIC_CODE);

  return Array.from(new Set(codes)).sort();
}

function getVariantDisplayName(variantCode) {
  const code = cleanUpper(variantCode);
  if (!code || GENERIC_EXCEL_EXCLUDED_CODES.indexOf(code) !== -1) return "";

  const row = getRows().find(function (candidate) {
    return cleanUpper(candidate.variant_code) === code && clean(candidate.variant_name);
  });

  return row ? clean(row.variant_name) : code;
}

function getSpecialVariantCodes() {
  return getRows()
    .map(function (row) { return cleanUpper(row.variant_code); })
    .filter(function (code) {
      return code && GENERIC_EXCEL_EXCLUDED_CODES.indexOf(code) === -1;
    })
    .filter(function (code, index, codes) {
      return codes.indexOf(code) === index;
    })
    .sort(function (left, right) {
      return right.length - left.length || left.localeCompare(right);
    });
}

function findVariantCodeFromValue(value, criteria) {
  const normalized = cleanUpper(value);
  const line = cleanUpper(criteria && criteria.line);
  const candidates = getRows().filter(function (row) {
    const code = cleanUpper(row.variant_code);
    if (!code || GENERIC_EXCEL_EXCLUDED_CODES.indexOf(code) !== -1) return false;
    if (line && cleanUpper(row.liga) && cleanUpper(row.liga) !== line) return false;

    return getVariantTokens(row).some(function (token) {
      return tokenMatches(normalized, token);
    });
  });

  candidates.sort(function (left, right) {
    return scoreVariantMatch(right, normalized, line) - scoreVariantMatch(left, normalized, line);
  });

  return candidates.length ? cleanUpper(candidates[0].variant_code) : "";
}

function findDesign(variantCode, value, criteria) {
  const variant = cleanUpper(variantCode);
  const normalized = cleanUpper(value);
  const line = cleanUpper(criteria && criteria.line);

  if (!variant || !normalized) return null;
  if (variant === "AS") return findAllStarDesign(normalized, line);

  const matches = getRows().filter(function (candidate) {
    if (cleanUpper(candidate.variant_code) !== variant) return false;
    if (!candidate.design_code && !candidate.design_name && !candidate.aliases) return false;
    return getMatchTokens(candidate).some(function (token) {
      return normalized.indexOf(token) !== -1;
    });
  });
  const row = line
    ? matches.find(function (candidate) { return cleanUpper(candidate.liga) === line; }) || matches[0]
    : matches[0];

  return row ? normalizeDesign(row) : null;
}

function findTeam(value, criteria) {
  const normalized = cleanUpper(value);
  const line = cleanUpper(criteria && criteria.line);
  const variantCode = cleanUpper(criteria && criteria.variantCode);
  const rows = getRows().filter(function (row) {
    if (line && cleanUpper(row.liga) && cleanUpper(row.liga) !== line) return false;
    if (!row.team_market || !row.team_mascot) return false;
    return getTeamTokens(row).some(function (token) {
      return tokenMatches(normalized, token);
    });
  });

  rows.sort(function (left, right) {
    return scoreTeamMatch(right, normalized, line) - scoreTeamMatch(left, normalized, line);
  });

  return rows.length ? normalizeTeam(rows[0], value, { variantCode }) : null;
}

function findVariantRule(variantCode, criteria) {
  const variant = cleanUpper(variantCode);
  const line = cleanUpper(criteria && criteria.line);
  const rows = getRows().filter(function (row) {
    if (cleanUpper(row.variant_code) !== variant) return false;
    if (!row.mockup_folder || !row.mockup_file_pattern) return false;
    if (line && cleanUpper(row.liga) && cleanUpper(row.liga) !== line) return false;
    return true;
  });

  rows.sort(function (left, right) {
    return (cleanUpper(right.liga) === line ? 1 : 0) - (cleanUpper(left.liga) === line ? 1 : 0);
  });

  return rows[0] || null;
}

function findAllStarDesign(normalized, line) {
  const teamKey = inferAllStarTeamKeyFromValue(normalized);
  if (!teamKey) return null;

  const rows = getRows().filter(function (candidate) {
    if (cleanUpper(candidate.variant_code) !== "AS") return false;
    return candidate.design_code || candidate.design_name || candidate.aliases;
  });

  const matches = rows.filter(function (candidate) {
    return getAllStarTeamKey(candidate) === teamKey;
  });

  const row = line
    ? matches.find(function (candidate) { return cleanUpper(candidate.liga) === line; }) || matches[0]
    : matches[0];

  return row ? normalizeDesign(row) : null;
}

function inferAllStarTeamKeyFromValue(value) {
  const normalized = cleanUpper(value);
  if (/\bAS-[MF]-TA\b/.test(normalized)) return "A";
  if (/\bAS-[MF]-TB\b/.test(normalized)) return "B";

  return Object.keys(ALL_STAR_TEAM_DESIGNS).find(function (teamKey) {
    return ALL_STAR_TEAM_DESIGNS[teamKey].tokens.some(function (token) {
      return normalized.indexOf(token) !== -1;
    });
  }) || "";
}

function getAllStarTeamKey(row) {
  const source = cleanUpper([
    row.design_code,
    row.design_name,
    row.file_team_name,
    row.aliases,
    row.mockup_file_pattern
  ].filter(Boolean).join(" "));

  if (/\bT(?:EAM)?\s*A\b/.test(source) || source.indexOf("TEAMA") !== -1 || source.indexOf("HAS1") !== -1 || source.indexOf("X001") !== -1) {
    return "A";
  }
  if (/\bT(?:EAM)?\s*B\b/.test(source) || source.indexOf("TEAMB") !== -1 || source.indexOf("AAS1") !== -1 || source.indexOf("X002") !== -1) {
    return "B";
  }

  return "";
}

function getVariantTokens(row) {
  return [
    row.variant_code,
    row.variant_name,
    row.design_code,
    row.design_name,
    row.file_team_name
  ].concat(splitAliases(row.aliases))
    .concat(getMockupFileTokens(row.mockup_file_pattern))
    .map(cleanUpper)
    .filter(function (token) { return token.length > 1; });
}

function getMatchTokens(row) {
  return [
    row.design_code,
    row.design_name,
    row.file_team_name
  ].concat(splitAliases(row.aliases))
    .concat(getAcronymTokens(row))
    .concat(getMockupFileTokens(row.mockup_file_pattern))
    .map(cleanUpper)
    .filter(Boolean);
}

function getTeamTokens(row) {
  return [
    row.team_code,
    row.team_name,
    row.team_market,
    row.team_mascot,
    row.file_team_name
  ].concat(splitAliases(row.aliases))
    .map(cleanUpper)
    .filter(function (token) { return token.length > 1; });
}

function tokenMatches(normalized, token) {
  const cleanToken = cleanUpper(token);
  if (!normalized || !cleanToken) return false;
  if (cleanToken.length <= 3) {
    return new RegExp(`(^|[^A-Z0-9])${escapeRegex(cleanToken)}([^A-Z0-9]|$)`).test(normalized);
  }

  return normalized.indexOf(cleanToken) !== -1 ||
    normalized.replace(/[^A-Z0-9]/g, "").indexOf(cleanToken.replace(/[^A-Z0-9]/g, "")) !== -1;
}

function scoreVariantMatch(row, normalized, line) {
  let score = 0;
  if (line && cleanUpper(row.liga) === line) score += 20;
  if (tokenMatches(normalized, row.design_code)) score += 12;
  if (tokenMatches(normalized, row.variant_name)) score += 8;
  if (splitAliases(row.aliases).some(function (alias) { return tokenMatches(normalized, alias); })) score += 6;
  if (tokenMatches(normalized, row.variant_code)) score += 4;
  return score;
}

function scoreTeamMatch(row, normalized, line) {
  let score = 0;
  if (line && cleanUpper(row.liga) === line) score += 20;
  if (tokenMatches(normalized, row.team_code)) score += 12;
  if (tokenMatches(normalized, row.file_team_name)) score += 10;
  if (tokenMatches(normalized, row.team_mascot)) score += 8;
  if (splitAliases(row.aliases).some(function (alias) { return tokenMatches(normalized, alias); })) score += 6;
  return score;
}

function getAcronymTokens(row) {
  return [
    buildAcronym(row.design_name),
    buildAcronym(row.file_team_name)
  ].concat(splitAliases(row.aliases).map(buildAcronym));
}

function buildAcronym(value) {
  const words = clean(value).match(/[A-Za-z0-9]+/g) || [];
  if (words.length < 2) return "";
  return words.map(function (word) { return word.charAt(0); }).join("");
}

function getMockupFileTokens(value) {
  const baseName = path.basename(clean(value), path.extname(clean(value)));
  const ignored = new Set(["PDF", "JPG", "JPEG", "PNG", "PLL", "WLL"]);

  return (baseName.match(/[A-Za-z0-9]+/g) || []).filter(function (token) {
    const normalized = cleanUpper(token);
    return normalized.length > 1 && !ignored.has(normalized);
  });
}

function normalizeDesign(row) {
  const variantCode = cleanUpper(row.variant_code);
  const designCode = cleanUpper(row.design_code);
  const allStarTeamKey = variantCode === "AS" ? getAllStarTeamKey(row) : "";
  const allStarDesign = allStarTeamKey ? ALL_STAR_TEAM_DESIGNS[allStarTeamKey] : null;
  const mockupFile = allStarDesign
    ? `${cleanUpper(row.liga) || "PLL"} All Star Game ${allStarDesign.mockupSide}.pdf`
    : clean(row.mockup_file_pattern);

  return {
    variantCode,
    variantName: clean(row.variant_name),
    code: designCode,
    designName: allStarDesign ? allStarDesign.designName : clean(row.design_name || row.file_team_name || row.design_code),
    outputName: allStarDesign ? allStarDesign.outputName : clean(row.design_name || row.file_team_name || row.design_code),
    mockupFolder: clean(row.mockup_folder),
    mockupFile,
    mockupSourceType: cleanUpper(row.mockup_source_type),
    mockupStatus: clean(row.mockup_status),
    aliases: allStarDesign ? allStarDesign.aliases.slice() : splitAliases(row.aliases)
  };
}

function normalizeTeam(row, value, criteria) {
  const variantCode = cleanUpper(criteria && criteria.variantCode);
  const team = clean(row.team_market);
  let nickname = clean(row.team_mascot);

  if (variantCode === "TB" || variantCode === "IH") {
    nickname = inferCatalogNicknameFromValue(value, row) || nickname;
  }

  return {
    team,
    nickname,
    code: clean(row.team_code),
    fileTeamName: [team, nickname].filter(Boolean).join(" ")
  };
}

function inferCatalogNicknameFromValue(value, row) {
  const parts = clean(value).split(/\s+/).filter(Boolean);
  const last = parts.length ? parts[parts.length - 1] : "";
  const normalizedLast = cleanUpper(last);
  const ignored = [
    row.team_code,
    row.team_name,
    row.team_market,
    row.team_mascot,
    row.file_team_name,
    "OD",
    "PLL",
    "WLL"
  ].map(cleanUpper).filter(Boolean);

  if (!normalizedLast || ignored.indexOf(normalizedLast) !== -1) return "";
  if (!getTeamTokens(row).some(function (token) { return tokenMatches(cleanUpper(value), token); })) return "";

  return last;
}

function buildVariantMockupPath(mockupsRoot, order) {
  const rule = findVariantRule(order && order.variant, { line: order && order.line });
  if (!rule || !rule.mockup_folder || !rule.mockup_file_pattern) return "";
  if (cleanUpper(rule.mockup_source_type) && cleanUpper(rule.mockup_source_type) !== "PDF") return "";

  let filePattern = applyMockupPattern(rule.mockup_file_pattern, order);

  if (["IH", "TB"].indexOf(cleanUpper(order && order.variant)) !== -1 &&
      (order && order.garmentType) === "shorts" &&
      !/\bShorts\.pdf$/i.test(filePattern)) {
    filePattern = filePattern.replace(/\.pdf$/i, " Shorts.pdf");
  }

  return path.join(mockupsRoot, applyMockupPattern(rule.mockup_folder, order), filePattern);
}

function applyMockupPattern(pattern, order) {
  const teamInfo = order && order.teamInfo || {};
  const replacements = {
    liga: order && order.line || "",
    line: order && order.line || "",
    team_market: teamInfo.team || "",
    team_mascot: teamInfo.nickname || "",
    file_team_name: teamInfo.fileTeamName || [teamInfo.team, teamInfo.nickname].filter(Boolean).join(" "),
    variant_code: order && order.variant || "",
    style: order && order.style || ""
  };

  return clean(pattern).replace(/\{([a-z_]+)\}/gi, function (match, key) {
    return replacements[cleanUpper(key).toLowerCase()] || "";
  }).replace(/\s+/g, " ").trim();
}

function buildDesignMockupPath(mockupsRoot, designInfo) {
  if (!designInfo || !designInfo.mockupFolder || !designInfo.mockupFile) return "";
  if (designInfo.mockupSourceType && designInfo.mockupSourceType !== "PDF") return "";
  return path.join(mockupsRoot, designInfo.mockupFolder, designInfo.mockupFile);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitAliases(value) {
  if (Array.isArray(value)) return value.map(clean).filter(Boolean);
  return clean(value).split(/[,;|]/).map(clean).filter(Boolean);
}

function clean(value) {
  if (value == null) return "";
  return String(value).trim().replace(/\s+/g, " ");
}

function cleanUpper(value) {
  return clean(value).toUpperCase();
}

function __setRowsForTesting(rows) {
  rowsForTesting = Array.isArray(rows) ? rows.slice() : null;
  cachedRows = null;
}

module.exports = {
  RESERVE_PATH,
  buildDesignMockupPath,
  buildVariantMockupPath,
  findDesign,
  findTeam,
  findVariantCodeFromValue,
  findVariantRule,
  getGenericExcelCodes,
  getRows,
  getSpecialVariantCodes,
  getVariantDisplayName,
  __setRowsForTesting
};
