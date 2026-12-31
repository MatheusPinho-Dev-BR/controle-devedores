import {
  formatCurrency,
  formatDate,
  getLocalDateString,
  getRecordStatus,
  getTotals,
  parseAmountToCents
} from "./domain.js";
import { readRecords, readTheme, writeRecords, writeTheme } from "./storage.js";

const elements = {
  totalPending: document.querySelector("#total-pending"),
  totalPaid: document.querySelector("#total-paid"),
  newRecord: document.querySelector("#new-record"),
  themeToggle: document.querySelector("#theme-toggle"),
  search: document.querySelector("#search-records"),
  filters: [...document.querySelectorAll("[data-filter]")],
  list: document.querySelector("#record-list"),
  notice: document.querySelector("#app-notice"),
  dialog: document.querySelector("#record-dialog"),
  form: document.querySelector("#record-form"),
  dialogTitle: document.querySelector("#dialog-title"),
  closeDialog: document.querySelector("#close-dialog"),
  cancelDialog: document.querySelector("#cancel-dialog"),
  name: document.querySelector("#record-name"),
  amount: document.querySelector("#record-amount"),
  dueDate: document.querySelector("#record-due-date"),
  notes: document.querySelector("#record-notes")
};

const fieldErrors = {
  name: document.querySelector("#name-error"),
  amount: document.querySelector("#amount-error"),
  dueDate: document.querySelector("#due-date-error")
};

let records = [];
let activeFilter = "all";
let editingId = null;
let storageReady = true;
let selectedTheme = null;
let storageError = "";

function showNotice(message) {
  const visibleMessage = message || storageError;
  elements.notice.textContent = visibleMessage;
  elements.notice.hidden = !visibleMessage;
}

function clearFieldErrors() {
  for (const [field, error] of Object.entries(fieldErrors)) {
    error.textContent = "";
    error.hidden = true;
    elements[field].removeAttribute("aria-invalid");
  }
}

function setFieldError(field, message) {
  const input = elements[field];
  const error = fieldErrors[field];
  input.setAttribute("aria-invalid", "true");
  error.textContent = message;
  error.hidden = false;
}

function persistRecords(nextRecords) {
  try {
    writeRecords(nextRecords);
    records = nextRecords;
    showNotice("");
    render();
    return true;
  } catch (error) {
    showNotice(`Não foi possível salvar as alterações: ${error.message}`);
    return false;
  }
}

function makeButton(label, className, action, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", action);
  return button;
}

function renderRecord(record) {
  const item = document.createElement("li");
  item.className = "record-item";

  const main = document.createElement("div");
  main.className = "record-main";
  const name = document.createElement("p");
  name.className = "record-name";
  name.textContent = record.name;
  const amount = document.createElement("p");
  amount.className = "record-amount money";
  amount.textContent = formatCurrency(record.amountCents);
  main.append(name, amount);

  const status = getRecordStatus(record);
  const meta = document.createElement("div");
  meta.className = "record-meta";
  const dueDate = document.createElement("span");
  dueDate.textContent = `Vencimento: ${formatDate(record.dueDate)}`;
  const statusLabel = document.createElement("span");
  statusLabel.className = `record-status ${status.className}`.trim();
  statusLabel.textContent = status.label;
  meta.append(dueDate, statusLabel);

  item.append(main, meta);

  if (record.notes) {
    const notes = document.createElement("p");
    notes.className = "record-notes";
    notes.textContent = record.notes;
    item.append(notes);
  }

  const actions = document.createElement("div");
  actions.className = "record-actions";
  actions.append(
    makeButton(
      record.paid ? "Desfazer pagamento" : "Marcar como pago",
      "record-action",
      () => togglePaid(record),
      !storageReady
    ),
    makeButton("Editar", "record-action", () => openForm(record), !storageReady),
    makeButton("Apagar", "record-action record-action-danger", () => deleteRecord(record), !storageReady)
  );
  item.append(actions);
  return item;
}

function render() {
  const totals = getTotals(records);
  elements.totalPending.textContent = formatCurrency(totals.pending);
  elements.totalPaid.textContent = formatCurrency(totals.paid);

  for (const button of elements.filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  }

  const query = elements.search.value.trim().toLocaleLowerCase("pt-BR");
  const visibleRecords = records.filter((record) => {
    const matchesFilter = activeFilter === "all"
      || (activeFilter === "pending" && !record.paid)
      || (activeFilter === "paid" && record.paid);
    return matchesFilter && record.name.toLocaleLowerCase("pt-BR").includes(query);
  });

  elements.list.replaceChildren();
  if (visibleRecords.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = records.length === 0
      ? "Nenhum registro por aqui."
      : "Nenhum registro corresponde à busca ou ao filtro.";
    elements.list.append(empty);
    return;
  }

  for (const record of visibleRecords) {
    elements.list.append(renderRecord(record));
  }
}

function clearForm() {
  elements.form.reset();
  clearFieldErrors();
  editingId = null;
}

function openForm(record = null) {
  if (!storageReady) {
    showNotice("Não é possível alterar registros enquanto os dados salvos não puderem ser lidos.");
    return;
  }

  clearForm();
  if (record) {
    editingId = record.id;
    elements.name.value = record.name;
    elements.amount.value = (record.amountCents / 100).toFixed(2).replace(".", ",");
    elements.dueDate.value = record.dueDate;
    elements.notes.value = record.notes;
    elements.dialogTitle.textContent = "Editar registro";
  } else {
    elements.dialogTitle.textContent = "Novo registro";
  }

  elements.dialog.showModal();
  elements.name.focus();
}

function closeForm() {
  elements.dialog.close();
  clearForm();
}

function validateForm() {
  clearFieldErrors();
  let firstInvalid = null;

  const name = elements.name.value.trim();
  if (!name) {
    setFieldError("name", "Informe o nome.");
    firstInvalid ??= elements.name;
  }

  const amountCents = parseAmountToCents(elements.amount.value);
  if (amountCents === null) {
    setFieldError("amount", "Informe um valor válido, com até duas casas decimais.");
    firstInvalid ??= elements.amount;
  } else if (amountCents <= 0) {
    setFieldError("amount", "O valor deve ser maior que zero.");
    firstInvalid ??= elements.amount;
  }

  const dueDate = elements.dueDate.value;
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    setFieldError("dueDate", "Informe a data de vencimento.");
    firstInvalid ??= elements.dueDate;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return null;
  }

  return { name, amountCents, dueDate, notes: elements.notes.value.trim() };
}

function saveRecord(event) {
  event.preventDefault();
  const formData = validateForm();
  if (!formData) return;

  const now = new Date().toISOString();
  let nextRecords;
  if (editingId) {
    nextRecords = records.map((record) => record.id === editingId
      ? { ...record, ...formData }
      : record);
  } else {
    nextRecords = [{
      id: crypto.randomUUID(),
      ...formData,
      paid: false,
      createdAt: now
    }, ...records];
  }

  if (persistRecords(nextRecords)) closeForm();
}

function togglePaid(record) {
  const nextRecords = records.map((item) => item.id === record.id
    ? { ...item, paid: !item.paid }
    : item);
  persistRecords(nextRecords);
}

function deleteRecord(record) {
  const confirmed = window.confirm(`Apagar o registro de ${record.name}?`);
  if (!confirmed) return;
  persistRecords(records.filter((item) => item.id !== record.id));
}

function resolveSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeToggle.textContent = theme === "dark" ? "Modo claro" : "Modo escuro";
  const themeColor = theme === "dark" ? "#171A17" : "#F7F6F1";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = themeColor;
  }
}

function initializeTheme() {
  try {
    selectedTheme = readTheme();
  } catch (error) {
    showNotice(`Não foi possível ler a preferência de tema: ${error.message}`);
  }
  applyTheme(selectedTheme ?? resolveSystemTheme());
}

function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme;
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  try {
    writeTheme(nextTheme);
    selectedTheme = nextTheme;
    applyTheme(nextTheme);
    showNotice("");
  } catch (error) {
    showNotice(`Não foi possível salvar a preferência de tema: ${error.message}`);
  }
}

function initializeRecords() {
  try {
    records = readRecords();
  } catch (error) {
    storageReady = false;
    storageError = error.message;
    elements.newRecord.disabled = true;
    showNotice(storageError);
  }
  render();
}

elements.newRecord.addEventListener("click", () => openForm());
elements.themeToggle.addEventListener("click", toggleTheme);
elements.search.addEventListener("input", render);
elements.form.addEventListener("submit", saveRecord);
elements.closeDialog.addEventListener("click", closeForm);
elements.cancelDialog.addEventListener("click", closeForm);

for (const button of elements.filters) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    render();
  });
}

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (selectedTheme === null) applyTheme(resolveSystemTheme());
});

initializeTheme();
initializeRecords();
