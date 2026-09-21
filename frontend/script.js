const API = ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? `${window.location.protocol}//${window.location.hostname}:3002`
    : `http://${window.location.hostname}:3002`;

const savedTheme = localStorage.getItem("theme") || "dark";
document.body.dataset.theme = savedTheme;
let themeCycleTimer = null;

function updateThemeToggle() {
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;

    const isLight = document.body.dataset.theme === "light";

    toggle.textContent = isLight ? "Dark mode" : "Light mode";
    toggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
    );
}

function setTheme(theme) {
    document.body.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    updateThemeToggle();
}

function triggerThemeCycle() {
    clearTimeout(themeCycleTimer);

    document.body.classList.remove("theme-flash");
    void document.body.offsetWidth;

    setTheme("light");
    document.body.classList.add("theme-flash");

    themeCycleTimer = setTimeout(() => {
        document.body.classList.remove("theme-flash");
        setTheme("dark");
    }, 1000);
}

function toggleTheme() {
    const currentTheme = document.body.dataset.theme || "dark";
    const newTheme = currentTheme === "light" ? "dark" : "light";

    clearTimeout(themeCycleTimer);
    document.body.classList.remove("theme-flash");
    setTheme(newTheme);
}

function triggerAddTaskThemeCycle() {
    triggerThemeCycle();
}

window.toggleTheme = toggleTheme;
window.triggerAddTaskThemeCycle = triggerAddTaskThemeCycle;
window.setTheme = setTheme;

document.addEventListener("DOMContentLoaded", updateThemeToggle);

// ===============================
// LOAD ALL TASKS
// ===============================
async function loadTasks() {
    const list = document.getElementById("taskList");
    const status = document.getElementById("status");

    try {
        status.textContent = "Loading tasks...";

        const response = await fetch(`${API}/api/tasks`);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const tasks = await response.json();

        list.innerHTML = "";

        if (tasks.length === 0) {
            list.innerHTML = "<li>No tasks found.</li>";
        }

        tasks.forEach(task => {
            const li = document.createElement("li");

            li.className = "task-item";
            li.dataset.taskId = task.id;

            li.innerHTML = `
                <span class="task-title">${escapeHTML(task.title)}</span>

                <div class="task-buttons">
                    <button
                        class="update-btn"
                        onclick="updateTask(${task.id}, '${escapeJS(task.title)}')">
                        Update
                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteTask(${task.id})">
                        Delete
                    </button>
                </div>
            `;

            list.appendChild(li);
        });

        status.textContent = `${tasks.length} task(s)`;

    } catch (error) {
        console.error("Load tasks failed:", error);

        status.textContent = "Unable to connect to server";
    }
}


// ===============================
// ADD TASK
// ===============================
async function addTaskAndToggleTheme() {
    await addTask();
    triggerAddTaskThemeCycle();
}

async function addTask() {

    const input = document.getElementById("taskInput");

    const title = input.value.trim();

    if (!title) {
        alert("Please enter a task");
        return;
    }

    try {

        const response = await fetch(`${API}/api/tasks`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                title: title
            })
        });

        const data = await response.json();

        if (!response.ok) {

            console.error("Add task failed:", data);

            document.getElementById("status").textContent =
                "Failed to add task";

            return;
        }

        input.value = "";

        await loadTasks();

    } catch (error) {

        console.error("Add task error:", error);

        document.getElementById("status").textContent =
            "Unable to connect to server";
    }
}


// ===============================
// DELETE TASK
// ===============================
async function deleteTask(id) {

    console.log("Deleting task ID:", id);

    const confirmDelete = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await fetch(
            `${API}/api/tasks/${id}`,
            {
                method: "DELETE"
            }
        );

        console.log("Delete status:", response.status);

        const text = await response.text();

        console.log("Delete response:", text);

        if (!response.ok) {

            console.error(
                "Delete failed:",
                response.status,
                text
            );

            document.getElementById("status").textContent =
                "Failed to delete task";

            return;
        }

        document.getElementById("status").textContent =
            "Task deleted successfully";

        await loadTasks();

    } catch (error) {

        console.error("Delete error:", error);

        document.getElementById("status").textContent =
            "Unable to connect to server";
    }
}


// ===============================
// UPDATE TASK
// ===============================
async function updateTask(id, oldTitle) {

    const item = document.querySelector(`.task-item[data-task-id="${id}"]`);

    if (!item) {
        return;
    }

    const titleElement = item.querySelector(".task-title");
    const input = document.createElement("input");

    input.className = "edit-input";
    input.type = "text";
    input.value = oldTitle;

    titleElement.replaceWith(input);

    const updateButton = item.querySelector(".update-btn");
    updateButton.textContent = "Save";
    updateButton.onclick = () => saveTaskUpdate(id, input.value, item);
    input.focus();
    input.select();
}


async function saveTaskUpdate(id, newTitle, item) {

    const title = newTitle.trim();

    if (!title) {
        alert("Task cannot be empty");
        return;
    }

    try {

        const response = await fetch(
            `${API}/api/tasks/${id}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    title: title
                })
            }
        );

        const data = await response.json();

        console.log("Update response:", data);

        if (!response.ok) {

            console.error("Update failed:", data);

            document.getElementById("status").textContent =
                "Failed to update task";

            return;
        }

        document.getElementById("status").textContent =
            "Task updated successfully";

        await loadTasks();

    } catch (error) {

        console.error("Update error:", error);

        document.getElementById("status").textContent =
            "Unable to connect to server";
    }
}


// ===============================
// SECURITY HELPERS
// ===============================
function escapeHTML(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}


function escapeJS(text) {

    return text
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r");
}


// ===============================
// ENTER KEY = ADD TASK
// ===============================
document.addEventListener("DOMContentLoaded", () => {

    const input = document.getElementById("taskInput");

    if (input) {

        input.addEventListener("keydown", (event) => {

            if (event.key === "Enter") {
                addTaskAndToggleTheme();
            }

        });
    }

    loadTasks();
});
