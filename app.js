/* ============================================================
   app.js — Tasky To-Do App
   Features: Add / Complete / Delete tasks, Filter, Dark mode,
             LocalStorage persistence
   ============================================================ */

/* ── 1. State ────────────────────────────────────────────── */

/**
 * tasks: Array of task objects
 *   { id: string, text: string, done: boolean, createdAt: number }
 * currentFilter: 'all' | 'pending' | 'done'
 */
let tasks         = [];
let currentFilter = 'all';

/* ── 2. DOM References ───────────────────────────────────── */
const taskInput   = document.getElementById('taskInput');
const addBtn      = document.getElementById('addBtn');
const taskList    = document.getElementById('taskList');
const emptyState  = document.getElementById('emptyState');
const emptyText   = document.getElementById('emptyText');
const taskCount   = document.getElementById('taskCount');
const doneCount   = document.getElementById('doneCount');
const cardFooter  = document.getElementById('cardFooter');
const clearDoneBtn= document.getElementById('clearDoneBtn');
const themeToggle = document.getElementById('themeToggle');
const toggleIcon  = document.getElementById('toggleIcon');
const filterTabs  = document.querySelectorAll('.tab');

/* ── 3. LocalStorage Helpers ─────────────────────────────── */

/** Load tasks array from localStorage (returns [] if none saved). */
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('tasky_tasks')) || [];
  } catch {
    return [];
  }
}

/** Persist current tasks array to localStorage. */
function saveTasks() {
  localStorage.setItem('tasky_tasks', JSON.stringify(tasks));
}

/** Load saved theme preference. */
function loadTheme() {
  return localStorage.getItem('tasky_theme') || 'light';
}

/** Save theme preference. */
function saveTheme(theme) {
  localStorage.setItem('tasky_theme', theme);
}

/* ── 4. Task Utilities ───────────────────────────────────── */

/** Generate a simple unique id using timestamp + random. */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Create a new task object. */
function createTask(text) {
  return { id: generateId(), text: text.trim(), done: false, createdAt: Date.now() };
}

/** Return the filtered task list based on currentFilter. */
function getFilteredTasks() {
  switch (currentFilter) {
    case 'pending': return tasks.filter(t => !t.done);
    case 'done':    return tasks.filter(t =>  t.done);
    default:        return tasks;
  }
}

/* ── 5. Render ───────────────────────────────────────────── */

/**
 * Full render cycle — clears the list and rebuilds from state.
 * Called after any state change.
 */
function render() {
  const filtered = getFilteredTasks();
  const total    = tasks.length;
  const doneNum  = tasks.filter(t => t.done).length;

  /* Update task count badge */
  taskCount.textContent = total === 1 ? '1 task' : `${total} tasks`;

  /* Clear existing list items */
  taskList.innerHTML = '';

  /* Show/hide empty state */
  if (filtered.length === 0) {
    emptyState.hidden = false;
    emptyText.textContent =
      total === 0          ? 'No tasks yet. Add one above!'      :
      currentFilter === 'pending' ? 'No pending tasks — nice work! 🎉' :
                                    'No completed tasks yet.';
  } else {
    emptyState.hidden = true;

    /* Render each task item */
    filtered.forEach(task => {
      taskList.appendChild(buildTaskItem(task));
    });
  }

  /* Footer: show only if there are completed tasks */
  if (doneNum > 0) {
    cardFooter.hidden = false;
    doneCount.textContent = `${doneNum} of ${total} done`;
  } else {
    cardFooter.hidden = true;
  }
}

/**
 * Build a single <li> task item element.
 * @param {Object} task
 * @returns {HTMLElement}
 */
function buildTaskItem(task) {
  const li = document.createElement('li');
  li.className = `task-item${task.done ? ' done' : ''}`;
  li.dataset.id = task.id;

  /* -- Checkbox -- */
  const checkbox = document.createElement('input');
  checkbox.type      = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked   = task.done;
  checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.done ? 'pending' : 'done'}`);

  checkbox.addEventListener('change', () => toggleTask(task.id));

  /* -- Text -- */
  const span = document.createElement('span');
  span.className   = 'task-text';
  span.textContent = task.text;

  /* -- Delete button -- */
  const delBtn = document.createElement('button');
  delBtn.className = 'delete-btn';
  delBtn.setAttribute('aria-label', `Delete "${task.text}"`);
  delBtn.innerHTML = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="2.2"
         stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14H6L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4h6v2"/>
    </svg>`;

  delBtn.addEventListener('click', () => deleteTask(task.id, li));

  li.append(checkbox, span, delBtn);
  return li;
}

/* ── 6. Task Actions ─────────────────────────────────────── */

/** Add a new task from the input field value. */
function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    /* Shake the input to signal empty value */
    taskInput.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' },
       { transform: 'translateX(6px)'},{ transform: 'translateX(0)' }],
      { duration: 250, easing: 'ease-in-out' }
    );
    taskInput.focus();
    return;
  }

  const task = createTask(text);
  tasks.unshift(task);    // add to the top of the list
  saveTasks();
  render();

  taskInput.value = '';
  taskInput.focus();
}

/**
 * Toggle the done state of a task.
 * @param {string} id
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.done = !task.done;
    saveTasks();
    render();
  }
}

/**
 * Delete a task with a brief exit animation.
 * @param {string} id
 * @param {HTMLElement} listItem  The <li> element to animate out
 */
function deleteTask(id, listItem) {
  /* Animate removal, then update state */
  listItem.classList.add('removing');
  listItem.addEventListener('transitionend', () => {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }, { once: true });
}

/** Remove all completed tasks at once. */
function clearCompleted() {
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
}

/* ── 7. Filter Logic ─────────────────────────────────────── */

/** Switch the active filter and re-render. */
function setFilter(filter) {
  currentFilter = filter;

  /* Update active tab styling */
  filterTabs.forEach(tab => {
    const isActive = tab.dataset.filter === filter;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive);
  });

  render();
}

/* ── 8. Dark Mode ────────────────────────────────────────── */

/** Apply a theme ('light' or 'dark') to the <html> element. */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  toggleIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  saveTheme(theme);
}

/** Toggle between light and dark mode. */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

/* ── 9. Event Listeners ──────────────────────────────────── */

/* Add task on button click */
addBtn.addEventListener('click', addTask);

/* Add task on Enter key press */
taskInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

/* Filter tab clicks */
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => setFilter(tab.dataset.filter));
});

/* Clear completed tasks */
clearDoneBtn.addEventListener('click', clearCompleted);

/* Dark mode toggle */
themeToggle.addEventListener('click', toggleTheme);

/* ── 10. Initialisation ──────────────────────────────────── */

/** Bootstrap the app on page load. */
(function init() {
  tasks = loadTasks();
  applyTheme(loadTheme());
  render();
})();
