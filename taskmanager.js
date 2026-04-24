let tasks = [];
let currentColumn = 'todo';
let editingTaskId = null;

const counterEl = document.getElementById('task-counter');
const modal = document.getElementById('task-modal');

// --- 1. CORE CRUD: Create Task Card ---
function createTaskCard(taskObj) {
    const li = document.createElement('li');
    li.classList.add('task-card');
    li.setAttribute('data-id', taskObj.id);
    li.setAttribute('data-priority', taskObj.priority); // CSS uses this for border colors

    // Title 
    const title = document.createElement('h4');
    title.textContent = taskObj.title;
    title.title = "Double click to edit title";
    title.addEventListener('dblclick', () => inlineEditTitle(title, taskObj.id));

    // Description
    const desc = document.createElement('p');
    desc.textContent = taskObj.desc;

    // Date
    const dateSpan = document.createElement('span');
    dateSpan.classList.add('date-text');
    dateSpan.textContent = taskObj.date ? `📅 Due: ${taskObj.date}` : '📅 No due date';

    // Priority Badge
    const badge = document.createElement('span');
    badge.textContent = taskObj.priority;
    badge.classList.add('badge', taskObj.priority);

    // Actions Container
    const actionsDiv = document.createElement('div');
    actionsDiv.classList.add('card-actions');

    // ONLY show "Done" button if the task is NOT already in the Done column
    if (taskObj.column !== 'done') {
        const completeBtn = document.createElement('button');
        completeBtn.textContent = '✓ Move to Done';
        completeBtn.classList.add('btn-complete');
        completeBtn.setAttribute('data-action', 'complete');
        completeBtn.setAttribute('data-id', taskObj.id);
        actionsDiv.appendChild(completeBtn);
    }

    // Edit Button
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.classList.add('btn-edit');
    editBtn.setAttribute('data-action', 'edit');
    editBtn.setAttribute('data-id', taskObj.id);

    // Delete Button
    const delBtn = document.createElement('button');
    delBtn.textContent = 'Delete';
    delBtn.classList.add('btn-delete');
    delBtn.setAttribute('data-action', 'delete');
    delBtn.setAttribute('data-id', taskObj.id);

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(delBtn);

    // Append all elements to list item
    li.appendChild(title);
    li.appendChild(desc);
    li.appendChild(dateSpan);
    li.appendChild(badge);
    li.appendChild(actionsDiv);

    return li;
}

// --- 2. Save / Update Task Logic ---
document.getElementById('save-task').addEventListener('click', () => {
    const taskData = {
        title: document.getElementById('task-title').value.trim() || 'Untitled Task',
        desc: document.getElementById('task-desc').value.trim(),
        priority: document.getElementById('task-priority').value,
        date: document.getElementById('task-date').value,
        column: document.getElementById('task-status').value // gets from dropdown now
    };

    if (editingTaskId) {
        tasks = tasks.map(t => t.id === editingTaskId ? { ...t, ...taskData } : t);
    } else {
        taskData.id = Date.now();
        tasks.push(taskData);
    }
    
    closeModal();
    renderBoard();
});

// --- 3. Render Board ---
function renderBoard() {
    document.querySelectorAll('.task-list').forEach(list => list.textContent = ''); 

    tasks.forEach(task => {
        const columnUl = document.querySelector(`#${task.column} .task-list`);
        if (columnUl) columnUl.appendChild(createTaskCard(task));
    });
    
    counterEl.textContent = `Tasks: ${tasks.length}`;
    applyPriorityFilter(); 
}

// --- 4. Event Delegation ---
document.querySelectorAll('.task-list').forEach(list => {
    list.addEventListener('click', function(event) {
        // If they didn't click a button, exit
        if (event.target.tagName !== 'BUTTON') return;

        const action = event.target.getAttribute('data-action');
        const taskId = parseInt(event.target.getAttribute('data-id'), 10);

        if (action === 'delete') {
            deleteTask(taskId);
        } else if (action === 'edit') {
            editTask(taskId);
        } else if (action === 'complete') {
            moveToDone(taskId, event.target.closest('.task-card'));
        }
    });
});

// --- Move Task to Done Animation ---
function moveToDone(taskId, cardElement) {
    cardElement.classList.add('fade-out'); // Quick fade before moving
    
    setTimeout(() => {
        tasks = tasks.map(t => t.id === taskId ? { ...t, column: 'done' } : t);
        renderBoard();
    }, 300);
}

// --- Delete Task Animation ---
function deleteTask(taskId) {
    const card = document.querySelector(`li[data-id="${taskId}"]`);
    if (card) {
        card.classList.add('fade-out');
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== taskId);
            renderBoard();
        }, 400); 
    }
}

// --- Edit Task ---
function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    editingTaskId = task.id;

    document.getElementById('modal-title').textContent = "Edit Task";
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-date').value = task.date || '';
    document.getElementById('task-status').value = task.column;

    modal.classList.remove('is-hidden');
}

// --- Inline Editing ---
function inlineEditTitle(titleElement, taskId) {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = titleElement.textContent;
    input.classList.add('inline-edit-input');

    titleElement.replaceWith(input);
    input.focus();

    const saveChanges = () => {
        const newTitle = input.value.trim() || 'Untitled Task';
        tasks = tasks.map(t => t.id === taskId ? { ...t, title: newTitle } : t);
        renderBoard();
    };

    input.addEventListener('blur', saveChanges);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
}

// --- 5. Staggered Clear Done Fix ---
document.getElementById('clear-done').addEventListener('click', () => {
    // Get ONLY cards inside the #done column
    const doneCards = document.querySelectorAll('#done .task-card');
    
    if(doneCards.length === 0) {
        alert("There are no completed tasks to clear!");
        return;
    }

    // Apply animation to each card with a slight delay
    doneCards.forEach((card, index) => {
        setTimeout(() => {
            card.classList.add('fade-out');
        }, index * 120); // 120ms gap between each card fading out
    });

    // Wait until ALL animations are finished, then update state
    const totalWaitTime = (doneCards.length * 120) + 400; 
    setTimeout(() => {
        tasks = tasks.filter(t => t.column !== 'done');
        renderBoard();
    }, totalWaitTime);
});

// --- Priority Filter ---
function applyPriorityFilter() {
    const filterValue = document.getElementById('priority-filter').value;
    document.querySelectorAll('.task-card').forEach(card => {
        const cardPriority = card.getAttribute('data-priority');
        const isMatch = (filterValue === 'all') || (cardPriority === filterValue);
        card.classList.toggle('is-hidden', !isMatch);
    });
}
document.getElementById('priority-filter').addEventListener('change', applyPriorityFilter);

// --- Modal Controls ---
function openModal(column) {
    editingTaskId = null; 
    
    document.getElementById('modal-title').textContent = "Create New Task";
    document.getElementById('task-title').value = '';
    document.getElementById('task-desc').value = '';
    document.getElementById('task-priority').value = 'low';
    document.getElementById('task-date').value = '';
    document.getElementById('task-status').value = column; // Set default column
    
    modal.classList.remove('is-hidden');
}

function closeModal() { modal.classList.add('is-hidden'); }
document.getElementById('cancel-task').addEventListener('click', closeModal);