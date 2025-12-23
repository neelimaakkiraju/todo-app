const todoItemsContainer = document.getElementById("todoItemsContainer");
const addTodoButton = document.getElementById("addTodoButton");
const saveTodoButton = document.getElementById("saveTodoButton");
const todoUserInput = document.getElementById("todoUserInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const totalCountEl = document.getElementById("totalCount");
const activeCountEl = document.getElementById("activeCount");
const completedCountEl = document.getElementById("completedCount");
const emptyState = document.getElementById("emptyState");
const clearCompletedButton = document.getElementById("clearCompletedButton");

function getTodoListFromLocalStorage() {
    const stringifiedTodoList = localStorage.getItem("todoList");
    const parsedTodoList = JSON.parse(stringifiedTodoList);
    return parsedTodoList || [];
}

let todoList = getTodoListFromLocalStorage();
let filterState = "all";

function persistTodos() {
    localStorage.setItem("todoList", JSON.stringify(todoList));
}

function updateCounters() {
    const total = todoList.length;
    const completed = todoList.filter(todo => todo.isChecked).length;
    const active = total - completed;
    totalCountEl.textContent = total;
    activeCountEl.textContent = active;
    completedCountEl.textContent = completed;
}

function setActiveFilter(nextFilter) {
    filterState = nextFilter;
    filterButtons.forEach(btn => {
        const isActive = btn.dataset.filter === nextFilter;
        btn.classList.toggle("active", isActive);
    });
    renderTodos();
}

function onTodoStatusChange(todoId) {
    const todoIndex = todoList.findIndex(todo => todo.uniqueNo === todoId);
    if (todoIndex === -1) {
        return;
    }

    todoList[todoIndex].isChecked = !todoList[todoIndex].isChecked;
    persistTodos();
    updateCounters();
    renderTodos();
}

function onDeleteTodo(todoId) {
    todoList = todoList.filter(todo => todo.uniqueNo !== todoId);
    persistTodos();
    updateCounters();
    renderTodos();
}

function createTodoElement(todo) {
    const todoElement = document.createElement("li");
    todoElement.classList.add("todo-item-container");
    todoElement.id = `todo-${todo.uniqueNo}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.isChecked;
    checkbox.classList.add("checkbox-input");
    checkbox.setAttribute("aria-label", `Mark ${todo.text} as done`);
    checkbox.addEventListener("change", () => onTodoStatusChange(todo.uniqueNo));

    const label = document.createElement("label");
    label.classList.add("checkbox-label");
    label.textContent = todo.text;
    if (todo.isChecked) {
        label.classList.add("checked");
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.classList.add("delete-btn");
    deleteBtn.setAttribute("aria-label", `Delete ${todo.text}`);
    deleteBtn.innerHTML = '<i class="far fa-trash-alt delete-icon"></i>';
    deleteBtn.addEventListener("click", () => onDeleteTodo(todo.uniqueNo));

    todoElement.appendChild(checkbox);
    todoElement.appendChild(label);
    todoElement.appendChild(deleteBtn);

    return todoElement;
}

function renderTodos() {
    todoItemsContainer.innerHTML = "";

    const filteredTodos = todoList.filter(todo => {
        if (filterState === "active") {
            return !todo.isChecked;
        }
        if (filterState === "completed") {
            return todo.isChecked;
        }
        return true;
    });

    if (filteredTodos.length === 0) {
        emptyState.classList.remove("d-none");
    } else {
        emptyState.classList.add("d-none");
    }

    filteredTodos.forEach(todo => {
        const todoElement = createTodoElement(todo);
        todoItemsContainer.appendChild(todoElement);
    });
}

function onAddTodo() {
    const userInputValue = todoUserInput.value.trim();

    if (userInputValue === "") {
        todoUserInput.focus();
        return;
    }

    const newTodo = {
        text: userInputValue,
        uniqueNo: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        isChecked: false
    };

    todoList.unshift(newTodo);
    todoUserInput.value = "";
    persistTodos();
    updateCounters();
    setActiveFilter("all");
}

addTodoButton.addEventListener("click", onAddTodo);

todoUserInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        onAddTodo();
    }
});

saveTodoButton.addEventListener("click", () => {
    persistTodos();
});

filterButtons.forEach(button => {
    button.addEventListener("click", event => {
        const selectedFilter = event.currentTarget.dataset.filter;
        setActiveFilter(selectedFilter);
    });
});

clearCompletedButton.addEventListener("click", () => {
    todoList = todoList.filter(todo => !todo.isChecked);
    persistTodos();
    updateCounters();
    renderTodos();
});

updateCounters();
renderTodos();