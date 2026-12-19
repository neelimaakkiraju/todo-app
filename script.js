"use strict";

/* Task Planner — vanilla JS.
   State lives in one array; every change goes through commit(), which
   persists to localStorage and re-renders. The stored shape
   ({ text, uniqueNo, isChecked }) is unchanged from v1, so existing
   tasks keep working. */

const STORAGE_KEY = "todoList";
const THEME_KEY = "todoTheme";
const $ = (id) => document.getElementById(id);

const els = {
  list: $("todoItemsContainer"),
  form: $("addForm"),
  input: $("todoUserInput"),
  total: $("totalCount"),
  active: $("activeCount"),
  completed: $("completedCount"),
  progress: $("progressBar"),
  ring: $("progressRing"),
  pct: $("progressPct"),
  empty: $("emptyState"),
  emptyTitle: $("emptyTitle"),
  emptyText: $("emptyText"),
  clear: $("clearCompletedButton"),
  live: $("liveRegion"),
  toast: $("toast"),
  toastText: $("toastText"),
  toastAction: $("toastAction"),
  themeToggle: $("themeToggle"),
  themeIcon: $("themeIcon"),
  filters: document.querySelectorAll(".seg"),
};

/* ---------- storage (safe against corrupt / blocked storage) ---------- */
function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed)
      ? parsed.filter((t) => t && typeof t.text === "string" && t.uniqueNo)
      : [];
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    /* private mode / quota — the app still works for this session */
  }
}

let todos = load();
let filter = "all";
let editingId = null;

const uid = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/* ---------- theme ---------- */
const MOON = "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z";
const SUN =
  "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  els.themeIcon.setAttribute("d", theme === "dark" ? SUN : MOON);
  els.themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem(THEME_KEY);
} catch {
  /* ignore */
}
applyTheme(
  savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
);

els.themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore */
  }
});

/* ---------- rendering ---------- */
function announce(message) {
  els.live.textContent = "";
  /* re-set on next frame so repeated identical messages are re-announced */
  requestAnimationFrame(() => (els.live.textContent = message));
}

function visibleTodos() {
  if (filter === "active") return todos.filter((t) => !t.isChecked);
  if (filter === "completed") return todos.filter((t) => t.isChecked);
  return todos;
}

function renderStats() {
  const total = todos.length;
  const done = todos.filter((t) => t.isChecked).length;
  els.total.textContent = total;
  els.active.textContent = total - done;
  els.completed.textContent = done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  els.progress.style.width = `${pct}%`;
  els.ring.style.strokeDasharray = `${pct} 100`;
  els.pct.textContent = `${pct}%`;
  els.clear.disabled = done === 0;
}

function renderItem(todo) {
  const li = document.createElement("li");
  li.className = "item" + (todo.isChecked ? " done" : "");
  li.dataset.id = todo.uniqueNo;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "check";
  checkbox.checked = todo.isChecked;
  checkbox.id = `chk-${todo.uniqueNo}`;
  checkbox.setAttribute("aria-label", `Mark “${todo.text}” as done`);

  if (editingId === todo.uniqueNo) {
    const edit = document.createElement("input");
    edit.type = "text";
    edit.className = "text-input edit-input";
    edit.value = todo.text;
    edit.maxLength = 200;
    edit.setAttribute("aria-label", "Edit task");
    edit.dataset.edit = "true";
    li.append(checkbox, edit);
  } else {
    /* A plain span, not a <label for>: clicking a label would toggle the
       checkbox and re-render, which would swallow the double-click-to-edit. */
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = todo.text;
    label.tabIndex = 0;
    label.dataset.editable = "true";
    li.append(checkbox, label);

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.append(
      iconButton("edit", `Edit “${todo.text}”`, "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"),
      iconButton(
        "delete",
        `Delete “${todo.text}”`,
        "M3 6h18M8 6V4h8v2m-1 0v14H9V6m-3 0 1 14h10l1-14"
      )
    );
    li.append(actions);
  }
  return li;
}

function iconButton(action, label, path) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `icon-btn small ${action}`;
  btn.dataset.action = action;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>`;
  return btn;
}

function render() {
  const items = visibleTodos();
  els.list.replaceChildren(...items.map(renderItem));

  els.empty.hidden = items.length > 0;
  if (!items.length) {
    const filtered = todos.length > 0;
    els.emptyTitle.textContent = filtered ? "No tasks in this view" : "Nothing here yet";
    els.emptyText.textContent = filtered
      ? "Try a different filter."
      : "Add your first task to get started.";
  }
  renderStats();

  const editor = els.list.querySelector("[data-edit]");
  if (editor) {
    editor.focus();
    editor.select();
  }
}

function commit() {
  save();
  render();
}

/* ---------- actions ---------- */
function addTodo(text) {
  todos.unshift({ text, uniqueNo: uid(), isChecked: false });
  if (filter === "completed") setFilter("all");
  commit();
  announce(`Added “${text}”.`);
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.uniqueNo === id);
  if (!todo) return;
  todo.isChecked = !todo.isChecked;
  commit();
  announce(`“${todo.text}” marked ${todo.isChecked ? "done" : "active"}.`);
}

function removeTodos(predicate, message) {
  const removed = todos.map((t, index) => ({ t, index })).filter(({ t }) => predicate(t));
  if (!removed.length) return;
  todos = todos.filter((t) => !predicate(t));
  commit();
  showToast(message, () => {
    removed.forEach(({ t, index }) => todos.splice(Math.min(index, todos.length), 0, t));
    commit();
    announce("Restored.");
  });
}

function finishEdit(save_) {
  const id = editingId;
  if (!id) return;
  const editor = els.list.querySelector("[data-edit]");
  const text = editor ? editor.value.trim() : "";
  editingId = null;
  const todo = todos.find((t) => t.uniqueNo === id);
  if (save_ && todo && text) {
    todo.text = text;
    commit();
    announce("Task updated.");
  } else {
    render();
  }
  els.list.querySelector(`[data-id="${CSS.escape(id)}"] .label`)?.focus();
}

function setFilter(next) {
  filter = next;
  els.filters.forEach((btn) => {
    const on = btn.dataset.filter === next;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  render();
}

/* ---------- toast with undo ---------- */
let toastTimer = 0;
let toastUndo = null;

function showToast(message, onUndo) {
  els.toastText.textContent = message;
  els.toast.hidden = false;
  toastUndo = onUndo;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}

function hideToast() {
  els.toast.hidden = true;
  toastUndo = null;
}

els.toastAction.addEventListener("click", () => {
  toastUndo?.();
  hideToast();
});

/* ---------- events ---------- */
els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = els.input.value.trim();
  if (!text) {
    els.input.focus();
    return;
  }
  els.input.value = "";
  addTodo(text);
});

els.filters.forEach((btn) => btn.addEventListener("click", () => setFilter(btn.dataset.filter)));

els.clear.addEventListener("click", () => {
  const count = todos.filter((t) => t.isChecked).length;
  removeTodos((t) => t.isChecked, `Cleared ${count} completed task${count === 1 ? "" : "s"}.`);
});

/* One delegated listener for the list keeps per-item wiring out of render(). */
els.list.addEventListener("change", (event) => {
  if (event.target.classList.contains("check")) {
    toggleTodo(event.target.closest(".item").dataset.id);
  }
});

els.list.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.closest(".item").dataset.id;
  if (btn.dataset.action === "delete") {
    removeTodos((t) => t.uniqueNo === id, "Task deleted.");
  } else if (btn.dataset.action === "edit") {
    editingId = id;
    render();
  }
});

els.list.addEventListener("dblclick", (event) => {
  const label = event.target.closest("[data-editable]");
  if (!label) return;
  editingId = label.closest(".item").dataset.id;
  render();
});

els.list.addEventListener("keydown", (event) => {
  if (event.target.dataset.edit) {
    if (event.key === "Enter") {
      event.preventDefault();
      finishEdit(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishEdit(false);
    }
  } else if (event.key === "F2" && event.target.dataset.editable) {
    editingId = event.target.closest(".item").dataset.id;
    render();
  }
});

els.list.addEventListener("focusout", (event) => {
  if (event.target.dataset?.edit && editingId) finishEdit(true);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.toast.hidden) hideToast();
});

$("today").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

render();
