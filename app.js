const STORAGE_KEY = "records_reporting_data_v1";

// Load saved records or start with an empty array
let records = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// DOM Elements
const recordForm = document.getElementById("recordForm");
const editIdInput = document.getElementById("editId");
const refCodeInput = document.getElementById("refCode");
const entryTitleInput = document.getElementById("entryTitle");
const categoryInput = document.getElementById("category");
const statusInput = document.getElementById("status");
const officerInput = document.getElementById("officer");
const entryDateInput = document.getElementById("entryDate");
const notesInput = document.getElementById("notes");

const formTitle = document.getElementById("formTitle");
const saveBtn = document.getElementById("saveBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const searchInput = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");
const filterStatus = document.getElementById("filterStatus");
const recordsBody = document.getElementById("recordsBody");
const emptyMessage = document.getElementById("emptyMessage");

// Initialize defaults on page load
function initFormDefaults() {
  const today = new Date().toISOString().split("T")[0];
  entryDateInput.value = today;
  refCodeInput.value = generateNextRefCode();
}

function generateNextRefCode() {
  const year = new Date().getFullYear();
  const nextNum = String(records.length + 1).padStart(3, "0");
  return `REC-${year}-${nextNum}`;
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Create or Update Record
recordForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const existingId = editIdInput.value;
  const recordData = {
    id: existingId || Date.now().toString(),
    refCode: refCodeInput.value.trim(),
    title: entryTitleInput.value.trim(),
    category: categoryInput.value,
    status: statusInput.value,
    officer: officerInput.value.trim(),
    date: entryDateInput.value,
    notes: notesInput.value.trim()
  };

  if (existingId) {
    const index = records.findIndex((r) => r.id === existingId);
    if (index !== -1) records[index] = recordData;
    resetForm();
  } else {
    records.unshift(recordData);
    recordForm.reset();
    initFormDefaults();
  }

  saveToStorage();
  renderAll();
});

function editRecord(id) {
  const rec = records.find((r) => r.id === id);
  if (!rec) return;

  editIdInput.value = rec.id;
  refCodeInput.value = rec.refCode;
  entryTitleInput.value = rec.title;
  categoryInput.value = rec.category;
  statusInput.value = rec.status;
  officerInput.value = rec.officer;
  entryDateInput.value = rec.date;
  notesInput.value = rec.notes;

  formTitle.textContent = "Edit Log Entry";
  saveBtn.textContent = "Update Record";
  cancelEditBtn.classList.remove("hidden");
}

function deleteRecord(id) {
  if (!confirm("Delete this record permanently?")) return;
  records = records.filter((r) => r.id !== id);
  saveToStorage();
  renderAll();
}

function resetForm() {
  editIdInput.value = "";
  formTitle.textContent = "New Log Entry";
  saveBtn.textContent = "Save Record";
  cancelEditBtn.classList.add("hidden");
  recordForm.reset();
  initFormDefaults();
}

cancelEditBtn.addEventListener("click", resetForm);

// Filter Logic
function getFilteredRecords() {
  const query = searchInput.value.toLowerCase().trim();
  const cat = filterCategory.value;
  const stat = filterStatus.value;

  return records.filter((r) => {
    const matchesQuery =
      r.refCode.toLowerCase().includes(query) ||
      r.title.toLowerCase().includes(query) ||
      r.officer.toLowerCase().includes(query);
    const matchesCat = cat === "ALL" || r.category === cat;
    const matchesStat = stat === "ALL" || r.status === stat;
    return matchesQuery && matchesCat && matchesStat;
  });
}

// Render Table, KPIs, and Category Report
function renderAll() {
  const filtered = getFilteredRecords();
  recordsBody.innerHTML = "";

  if (filtered.length === 0) {
    emptyMessage.classList.remove("hidden");
  } else {
    emptyMessage.classList.add("hidden");
    filtered.forEach((rec) => {
      const badgeClass =
        rec.status === "Completed"
          ? "badge-completed"
          : rec.status === "In Review"
          ? "badge-review"
          : "badge-open";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${rec.refCode}</strong></td>
        <td>${rec.date}</td>
        <td>${rec.title}</td>
        <td>${rec.category}</td>
        <td>${rec.officer}</td>
        <td><span class="badge ${badgeClass}">${rec.status}</span></td>
        <td class="no-print">
          <button class="btn btn-secondary btn-sm" onclick="editRecord('${rec.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteRecord('${rec.id}')">Delete</button>
        </td>
      `;
      recordsBody.appendChild(tr);
    });
  }

  updateKPIs();
  renderCategoryReport();
}

function updateKPIs() {
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("kpiTotal").textContent = records.length;
  document.getElementById("kpiOpen").textContent = records.filter(
    (r) => r.status !== "Completed"
  ).length;
  document.getElementById("kpiCompleted").textContent = records.filter(
    (r) => r.status === "Completed"
  ).length;
  document.getElementById("kpiToday").textContent = records.filter(
    (r) => r.date === today
  ).length;
}

function renderCategoryReport() {
  const container = document.getElementById("categoryReport");
  container.innerHTML = "";
  const total = records.length || 1;

  const counts = {};
  records.forEach((r) => {
    counts[r.category] = (counts[r.category] || 0) + 1;
  });

  Object.entries(counts).forEach(([cat, count]) => {
    const pct = Math.round((count / total) * 100);
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <div class="bar-label">
        <span>${cat}</span>
        <span>${count} (${pct}%)</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

// Export Filtered Records to CSV
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const data = getFilteredRecords();
  if (data.length === 0) {
    alert("No records available to export.");
    return;
  }

  const headers = ["Ref ID", "Date", "Subject", "Category", "Officer", "Status", "Notes"];
  const rows = data.map((r) => [
    r.refCode,
    r.date,
    `"${r.title.replace(/"/g, '""')}"`,
    r.category,
    `"${r.officer.replace(/"/g, '""')}"`,
    r.status,
    `"${r.notes.replace(/"/g, '""')}"`
  ]);

  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", `records_report_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// Print Report
document.getElementById("printReportBtn").addEventListener("click", () => {
  window.print();
});

// Live Filter Listeners
searchInput.addEventListener("input", renderAll);
filterCategory.addEventListener("change", renderAll);
filterStatus.addEventListener("change", renderAll);

// Start App
initFormDefaults();
renderAll();