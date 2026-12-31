const RECORDS_KEY = "controle-devedores:records";
const THEME_KEY = "controle-devedores:theme";

function isValidRecord(record) {
  return record !== null
    && typeof record === "object"
    && typeof record.id === "string"
    && typeof record.name === "string"
    && Number.isSafeInteger(record.amountCents)
    && typeof record.dueDate === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(record.dueDate)
    && typeof record.notes === "string"
    && typeof record.paid === "boolean"
    && typeof record.createdAt === "string";
}

export function readRecords() {
  const stored = localStorage.getItem(RECORDS_KEY);
  if (stored === null) return [];

  let records;
  try {
    records = JSON.parse(stored);
  } catch {
    throw new Error("Os registros salvos não puderam ser lidos. Não alteramos os dados existentes.");
  }

  if (!Array.isArray(records) || !records.every(isValidRecord)) {
    throw new Error("Os registros salvos estão em um formato inválido. Não alteramos os dados existentes.");
  }

  return records;
}

export function writeRecords(records) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export function readTheme() {
  const theme = localStorage.getItem(THEME_KEY);
  if (theme === null) return null;
  if (theme !== "light" && theme !== "dark") {
    throw new Error("A preferência de tema salva é inválida.");
  }
  return theme;
}

export function writeTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}
