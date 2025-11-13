// Data Keys for LocalStorage
const MAIN_TASKS_KEY = 'todo_tasks';
const DELETED_TASKS_KEY = 'deleted_tasks';

// DOM Element References
const taskListEl = document.getElementById('task-list');
const deletedListEl = document.getElementById('deleted-list');

const addTaskBtn = document.getElementById('add-task-btn');
const deleteBtn = document.getElementById('delete-task-btn');
const renameBtn = document.getElementById('rename-task-btn');
const restoreBtn = document.getElementById('restore-task-btn');
const permanentDeleteBtn = document.getElementById('permanent-delete-btn');

// --- Helper Functions ---

/**
 * Loads tasks from localStorage.
 * @param {string} key - The localStorage key.
 * @returns {Array} Array of tasks.
 */
function loadTasks(key) {
    const data = localStorage.getItem(key);
    try {
        // If data is null or undefined, return an empty array.
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error("Error parsing tasks from localStorage:", e);
        return [];
    }
}

/**
 * Saves tasks to localStorage.
 * @param {string} key - The localStorage key.
 * @param {Array} tasks - Array of tasks to save.
 */
function saveTasks(key, tasks) {
    localStorage.setItem(key, JSON.stringify(tasks));
}

/**
 * Renders the task list in the UI.
 * @param {Array} tasks - Array of task objects.
 * @param {HTMLElement} listEl - The UL element to render to.
 * @param {boolean} isMainList - True for the main list, false for the deleted list.
 */
function renderList(tasks, listEl, isMainList) {
    listEl.innerHTML = ''; // Clear existing list

    tasks.forEach((task, index) => {
        const itemEl = document.createElement('li');
        itemEl.classList.add('task-item');
        
        // Add classes/attributes for state
        if (isMainList && task.checked) {
            itemEl.classList.add('checked');
        }
        itemEl.dataset.index = index;

        // Content: Check icon for main list, trash icon for deleted list
        const checkIcon = isMainList ? 
            (task.checked ? '<i class="fas fa-check-circle"></i>' : '<i class="far fa-circle"></i>') :
            '<i class="fas fa-trash"></i>'; 
        
        itemEl.innerHTML = `
            <span class="task-check">${checkIcon}</span>
            <span class="task-text">${task.name}</span>
        `;

        // Selection Toggle Logic (Equivalent to ToggleSelectionListWidget)
        itemEl.addEventListener('click', (event) => {
            // Prevent toggling selection when clicking the checkbox/icon directly on the main list
            if (event.target.closest('.task-check') && isMainList) return; 

            // Get the list of selected items in the current list
            const selectedItems = listEl.querySelectorAll('.task-item.selected');
            const isSelected = itemEl.classList.contains('selected');

            // Clear selection of all items in the *current* list
            selectedItems.forEach(i => i.classList.remove('selected'));

            if (!isSelected) {
                // If the item wasn't selected, select it now
                itemEl.classList.add('selected');
            }
            
            // Update button states after selection changes
            updateButtonStates();
        });

        listEl.appendChild(itemEl);
    });
    updateButtonStates();
}

/**
 * Toggles the checked state of a main task item (double-click equivalent).
 * @param {Event} event - The double click event.
 */
function toggleTaskCheckedState(event) {
    const itemEl = event.target.closest('.task-item');
    if (!itemEl || !taskListEl.contains(itemEl)) return;

    const index = parseInt(itemEl.dataset.index);
    let tasks = loadTasks(MAIN_TASKS_KEY);

    if (tasks[index]) {
        tasks[index].checked = !tasks[index].checked;
        saveTasks(MAIN_TASKS_KEY, tasks);
        refreshUI();
    }
}

/**
 * Updates the disabled state of the action buttons based on selections.
 */
function updateButtonStates() {
    // Check for a selected item in the main list
    const mainSelected = taskListEl.querySelector('.task-item.selected');
    // Check for a selected item in the deleted list
    const deletedSelected = deletedListEl.querySelector('.task-item.selected');

    deleteBtn.disabled = !mainSelected;
    renameBtn.disabled = !mainSelected;
    
    restoreBtn.disabled = !deletedSelected;
    permanentDeleteBtn.disabled = !deletedSelected;
}

// --- Main Task List Functions ---

function _add_new_task() {
    const taskName = prompt("Enter task name:");
    if (taskName) {
        let tasks = loadTasks(MAIN_TASKS_KEY);
        tasks.push({ name: taskName, checked: false });
        saveTasks(MAIN_TASKS_KEY, tasks);
        refreshUI();
    }
}

function _delete_selected_task() {
    const selectedItemEl = taskListEl.querySelector('.task-item.selected');
    if (!selectedItemEl) return;

    const index = parseInt(selectedItemEl.dataset.index);
    let mainTasks = loadTasks(MAIN_TASKS_KEY);
    let deletedTasks = loadTasks(DELETED_TASKS_KEY);
    
    // 1. Remove task from main list and capture it
    const [taskToDelete] = mainTasks.splice(index, 1);
    
    // 2. Add to deleted list (only name is needed for deleted list)
    deletedTasks.push({ name: taskToDelete.name });

    // 3. Save both lists
    saveTasks(MAIN_TASKS_KEY, mainTasks);
    saveTasks(DELETED_TASKS_KEY, deletedTasks);
    
    refreshUI();
}

function _rename_selected_task() {
    const selectedItemEl = taskListEl.querySelector('.task-item.selected');
    if (!selectedItemEl) return;

    const index = parseInt(selectedItemEl.dataset.index);
    let tasks = loadTasks(MAIN_TASKS_KEY);
    
    const oldName = tasks[index].name;
    const newName = prompt("Enter new name:", oldName);
    
    if (newName) {
        tasks[index].name = newName;
        saveTasks(MAIN_TASKS_KEY, tasks);
        refreshUI();
    }
}

// --- Deleted Task Functions ---

function _permanently_delete_task() {
    const selectedItemEl = deletedListEl.querySelector('.task-item.selected');
    if (!selectedItemEl) return;
    
    // Confirmation dialog equivalent to QMessageBox.question
    if (!confirm("Are you sure you want to delete this task permanently? This cannot be undone.")) {
        return;
    }

    const index = parseInt(selectedItemEl.dataset.index);
    let deletedTasks = loadTasks(DELETED_TASKS_KEY);
    
    // Remove the task from the array
    deletedTasks.splice(index, 1);
    saveTasks(DELETED_TASKS_KEY, deletedTasks);
    
    refreshUI();
}

function _restore_deleted_task() {
    const selectedItemEl = deletedListEl.querySelector('.task-item.selected');
    if (!selectedItemEl) return;

    const index = parseInt(selectedItemEl.dataset.index);
    let mainTasks = loadTasks(MAIN_TASKS_KEY);
    let deletedTasks = loadTasks(DELETED_TASKS_KEY);
    
    // 1. Remove task from deleted list and capture it
    const [taskToRestore] = deletedTasks.splice(index, 1);
    
    // 2. Add to the main list (starts unchecked)
    mainTasks.push({ name: taskToRestore.name, checked: false });

    // 3. Save both lists
    saveTasks(MAIN_TASKS_KEY, mainTasks);
    saveTasks(DELETED_TASKS_KEY, deletedTasks);
    
    refreshUI();
}

// --- Backup/File Operations (Web equivalent) ---

function _export_tasks() {
    const mainTasks = loadTasks(MAIN_TASKS_KEY);
    const backupData = JSON.stringify(mainTasks, null, 4);
    
    // Create a Blob and a download link to save the file
    const blob = new Blob([backupData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'todo_list_backup_' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    alert("Tasks successfully exported to a JSON file!");
}

function _import_tasks() {
    // Create an invisible file input element to open the file dialog
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';

    input.onchange = e => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const importedTasks = JSON.parse(event.target.result);
                
                // Basic validation: must be an array, and all items must have 'name' and 'checked'
                const isValid = Array.isArray(importedTasks) && 
                                importedTasks.every(t => typeof t.name === 'string' && typeof t.checked === 'boolean');
                
                if (isValid) {
                    // Overwrite the current main tasks with the imported ones
                    saveTasks(MAIN_TASKS_KEY, importedTasks);
                    alert(`Successfully loaded ${importedTasks.length} tasks from the imported file!`);
                    refreshUI();

                } else {
                    alert("Error: Imported file format is invalid. Ensure it contains a list of tasks with 'name' and 'checked' fields.");
                }
            } catch (error) {
                alert("Error: Could not parse JSON file. Please check its content.");
                console.error(error);
            }
        };
        reader.readAsText(file);
    };

    input.click(); // Programmatically open the file dialog
}

// --- Initialization and Refresh ---

function refreshUI() {
    const mainTasks = loadTasks(MAIN_TASKS_KEY);
    const deletedTasks = loadTasks(DELETED_TASKS_KEY);
    
    // Render the lists
    renderList(mainTasks, taskListEl, true);
    renderList(deletedTasks, deletedListEl, false);
    
    // Update button states
    updateButtonStates();
}

// Event Listeners (Equivalent to _connect_signals)
function init() {
    addTaskBtn.addEventListener('click', _add_new_task);
    deleteBtn.addEventListener('click', _delete_selected_task);
    renameBtn.addEventListener('click', _rename_selected_task);
    restoreBtn.addEventListener('click', _restore_deleted_task);
    permanentDeleteBtn.addEventListener('click', _permanently_delete_task);

    // Backup/Import functionality
    document.getElementById('export-tasks').addEventListener('click', _export_tasks);
    document.getElementById('import-tasks').addEventListener('click', _import_tasks);
    
    // Double click to toggle checked state
    taskListEl.addEventListener('dblclick', toggleTaskCheckedState);

    // Initial load
    refreshUI();
}

// Run the initialization function when the page is ready
document.addEventListener('DOMContentLoaded', init);