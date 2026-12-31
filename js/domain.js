export function parseAmountToCents(value) {
  const normalized = value.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!normalized) return null;

  const hasComma = normalized.includes(",");
  const groupedInteger = /^-?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(normalized);
  const commaDecimal = /^-?\d+(?:,\d{1,2})?$/.test(normalized);
  const dotDecimal = /^-?\d+\.\d{1,2}$/.test(normalized);
  const integer = /^-?\d+$/.test(normalized);

  if (!groupedInteger && !commaDecimal && !dotDecimal && !integer) return null;

  let canonical = normalized;
  if (hasComma || groupedInteger) {
    canonical = normalized.replace(/\./g, "").replace(",", ".");
  }

  const amount = Number(canonical);
  if (!Number.isFinite(amount)) return null;

  const cents = Math.round(amount * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function formatCurrency(cents) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(cents / 100);
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR").format(new Date(year, month - 1, day, 12));
}

export function getRecordStatus(record, today = getLocalDateString()) {
  if (record.paid) return { label: "Pago", className: "is-paid" };
  if (record.dueDate < today) return { label: "Em atraso", className: "is-overdue" };
  return { label: "Pendente", className: "" };
}

export function getTotals(records) {
  return records.reduce((totals, record) => {
    if (record.paid) totals.paid += record.amountCents;
    else totals.pending += record.amountCents;
    return totals;
  }, { pending: 0, paid: 0 });
}
