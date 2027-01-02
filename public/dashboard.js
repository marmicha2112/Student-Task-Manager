const API_BASE_URL = 'http://127.0.0.1:3000';

const welcomeName = document.getElementById('welcome-name');
const logoutButton = document.getElementById('logout-button');
const addTaskForm = document.getElementById('add-task-form');
const taskFormMessage = document.getElementById('task-form-message');
const taskList = document.getElementById('task-list');
const taskTemplate = document.getElementById('task-template');
const taskSearch = document.getElementById('task-search');
const statusFilter = document.getElementById('task-status-filter');
const visibleTaskCount = document.getElementById('visible-task-count');

let allTasks = [];

function showTaskMessage(message, type = 'error') {
  taskFormMessage.textContent = message;
  taskFormMessage.style.color = type === 'success' ? '#258f73' : '#a33f4b';
}

// Update the summary using all of the user's tasks, not only filtered tasks.
function updateSummary() {
  const counts = {
    total: allTasks.length,
    pending: 0,
    inProgress: 0,
    completed: 0
  };

  allTasks.forEach((task) => {
    const status = String(task.status).toLowerCase();
    if (status === 'pending') counts.pending += 1;
    if (status === 'in progress') counts.inProgress += 1;
    if (status === 'completed') counts.completed += 1;
  });

  document.getElementById('summary-total').textContent = counts.total;
  document.getElementById('summary-pending').textContent = counts.pending;
  document.getElementById('summary-in-progress').textContent = counts.inProgress;
  document.getElementById('summary-completed').textContent = counts.completed;
}

function formatCreatedDate(value) {
  if (!value) return 'Created date unavailable';

  // SQLite timestamps use a space between date and time; replace it for Date parsing.
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return `Created ${value}`;

  return `Created ${date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  })}`;
}

// Render task text with textContent so user-provided content is not treated as HTML.
function renderTasks() {
  const searchText = taskSearch.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;
  const visibleTasks = allTasks.filter((task) => {
    const matchesSearch = `${task.title} ${task.description || ''}`.toLowerCase().includes(searchText);
    const matchesStatus = selectedStatus === 'all' || task.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  taskList.replaceChildren();
  visibleTaskCount.textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`;

  if (visibleTasks.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';

    const icon = document.createElement('span');
    icon.className = 'empty-state-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✓';

    const heading = document.createElement('h3');
    const hasFilters = searchText || selectedStatus !== 'all';
    heading.textContent = hasFilters ? 'No matching tasks' : 'No tasks to show yet';

    const detail = document.createElement('p');
    detail.textContent = hasFilters
      ? 'Try changing your search or status filter.'
      : 'Add a task to begin building your plan.';

    emptyState.append(icon, heading, detail);
    taskList.append(emptyState);
    return;
  }

  visibleTasks.forEach((task) => {
    const taskCard = taskTemplate.content.firstElementChild.cloneNode(true);
    taskCard.dataset.taskId = task.id;
    taskCard.querySelector('.task-title').textContent = task.title;
    taskCard.querySelector('.task-description').textContent = task.description || 'No description provided.';
    taskCard.querySelector('.task-created').textContent = formatCreatedDate(task.created_at);

    const statusBadge = taskCard.querySelector('.status-badge');
    statusBadge.textContent = task.status;
    statusBadge.classList.remove('status-in-progress', 'status-completed');
    if (task.status === 'In Progress') statusBadge.classList.add('status-in-progress');
    if (task.status === 'Completed') statusBadge.classList.add('status-completed');

    taskList.append(taskCard);
  });
}

async function loadTasks() {
  const response = await fetch(`${API_BASE_URL}/api/tasks`, {
    method: 'GET',
    credentials: 'include'
  });

  if (response.status === 401) {
    window.location.href = 'index.html';
    return;
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || 'Could not load tasks.');
  }

  // The server responds with an object containing a tasks array.
  allTasks = Array.isArray(result.tasks) ? result.tasks : [];
  updateSummary();
  renderTasks();
}

addTaskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showTaskMessage('');

  const title = document.getElementById('task-title').value.trim();
  const description = document.getElementById('task-description').value.trim();

  if (!title) {
    showTaskMessage('Please enter a task title.');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ title, description })
    });

    const result = await response.json();
    if (!response.ok) {
      showTaskMessage(result.message || 'Could not add the task.');
      return;
    }

    addTaskForm.reset();
    showTaskMessage(result.message || 'Task added successfully.', 'success');
    await loadTasks();
  } catch (error) {
    console.error('Add task request failed:', error);
    showTaskMessage(error.message || 'Could not connect to the server.');
  }
});

// Handle Edit and Delete buttons from every task card.
taskList.addEventListener('click', async (event) => {
  const actionButton = event.target.closest('button[data-action]');
  if (!actionButton) return;

  const taskCard = actionButton.closest('.task-card');
  const task = allTasks.find((item) => String(item.id) === taskCard.dataset.taskId);
  if (!task) return;

  if (actionButton.dataset.action === 'edit') {
    const editForm = taskCard.querySelector('.task-edit-form');
    taskCard.querySelector('.task-title').closest('.task-view').hidden = true;
    taskCard.querySelector('.task-actions').hidden = true;
    editForm.querySelector('.edit-title').value = task.title;
    editForm.querySelector('.edit-description').value = task.description || '';
    editForm.querySelector('.edit-status').value = task.status;
    editForm.querySelector('.task-edit-message').textContent = '';
    editForm.hidden = false;
    editForm.querySelector('.edit-title').focus();
    return;
  }

  if (actionButton.dataset.action === 'cancel-edit') {
    const editForm = taskCard.querySelector('.task-edit-form');
    editForm.hidden = true;
    taskCard.querySelector('.task-view').hidden = false;
    taskCard.querySelector('.task-actions').hidden = false;
    return;
  }

  if (actionButton.dataset.action === 'delete') {
    const confirmed = window.confirm(`Delete "${task.title}"?`);
    if (!confirmed) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${task.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      const result = await response.json();
      if (!response.ok) {
        showTaskMessage(result.message || 'Could not delete the task.');
        return;
      }

      showTaskMessage(result.message || 'Task deleted successfully.', 'success');
      await loadTasks();
    } catch (error) {
      console.error('Delete task request failed:', error);
      showTaskMessage(error.message || 'Could not connect to the server.');
    }
  }
});

// Save the edited values from the form shown inside a task card.
taskList.addEventListener('submit', async (event) => {
  const editForm = event.target.closest('.task-edit-form');
  if (!editForm) return;

  event.preventDefault();
  const taskCard = editForm.closest('.task-card');
  const task = allTasks.find((item) => String(item.id) === taskCard.dataset.taskId);
  const title = editForm.querySelector('.edit-title').value.trim();
  const description = editForm.querySelector('.edit-description').value.trim();
  const status = editForm.querySelector('.edit-status').value;
  const message = editForm.querySelector('.task-edit-message');
  const saveButton = editForm.querySelector('button[type="submit"]');

  if (!title) {
    message.textContent = 'Task title cannot be empty.';
    return;
  }

  saveButton.disabled = true;
  message.textContent = '';

  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${task.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ title, description, status })
    });

    const result = await response.json();
    if (!response.ok) {
      message.textContent = result.message || 'Could not update the task.';
      return;
    }

    await loadTasks();
    showTaskMessage(result.message || 'Task updated successfully.', 'success');
  } catch (error) {
    console.error('Update task request failed:', error);
    message.textContent = 'Could not connect to the server. Please try again.';
  } finally {
    saveButton.disabled = false;
  }
});

taskSearch.addEventListener('input', renderTasks);
statusFilter.addEventListener('change', renderTasks);

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;

  try {
    const response = await fetch(`${API_BASE_URL}/api/logout`, {
      method: 'POST',
      credentials: 'include'
    });

    const result = await response.json();
    if (!response.ok) {
      window.alert(result.message || 'Could not log out. Please try again.');
      logoutButton.disabled = false;
      return;
    }

    window.location.href = 'index.html';
  } catch (error) {
    console.error('Logout request failed:', error);
    window.alert('Could not connect to the server. Please try logging out again.');
    logoutButton.disabled = false;
  }
});

async function checkLoginAndLoadDashboard() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/me`, {
      method: 'GET',
      credentials: 'include'
    });

    if (response.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    const result = await response.json();
    if (!response.ok || !result.user) {
      throw new Error(result.message || 'Could not verify your session.');
    }

    welcomeName.textContent = result.user.name;
    await loadTasks();
  } catch (error) {
    console.error('Dashboard loading failed:', error);
    showTaskMessage(error.message || 'Could not connect to the server.');
  }
}

checkLoginAndLoadDashboard();
