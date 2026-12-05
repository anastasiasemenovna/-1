import { categories as seedCategories, tasks as seedTasks } from './data.js';
import { selectTasks, findTask } from './task-service.js';
import { ApiError } from './errors.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

export function createStore() {
    let tasks;
    let nextId;
    const categories = seedCategories.map(item => ({ ...item }));

    function reset() {
        tasks = seedTasks.map(item => ({ ...item }));
        nextId = Math.max(0, ...tasks.map(item => item.id)) + 1;
        return { reset: true, total: tasks.length };
    }
    reset();

    return {
        listTasks: (filters = noFilters) => selectTasks(tasks, filters).map(item => ({ ...item })),

        getTask: id => { const task = findTask(tasks, id); return task ? { ...task } : null; },

        listCategories: () => categories.map(item => ({ ...item })),

        reset,

        createTask(value) {
            // value уже проверен валидатором. Явно собираем новую запись.
            const task = {
                id: nextId,
                title: value.title,
                priority: value.priority,
                categoryId: value.categoryId,
                completed: false,
            };
            nextId += 1;          // id монотонно растёт, не переиспользуется после delete
            tasks.push(task);
            return { ...task };
        },

        updateTask(id, changes) {
            const index = tasks.findIndex(item => item.id === id);
            if (index === -1) return null;

            const current = tasks[index];
            // Применяем только переданные и разрешённые поля; id сохраняется.
            const updated = {
                id: current.id,
                title: 'title' in changes ? changes.title : current.title,
                priority: 'priority' in changes ? changes.priority : current.priority,
                categoryId: 'categoryId' in changes ? changes.categoryId : current.categoryId,
                completed: 'completed' in changes ? changes.completed : current.completed,
            };

            tasks[index] = updated;
            return { ...updated };
        },

        deleteTask(id) {
            const index = tasks.findIndex(item => item.id === id);
            if (index === -1) return false;
            // splice удаляет только одну найденную запись, массив не пересоздаётся.
            tasks.splice(index, 1);
            // nextId не уменьшаем: id не переиспользуются.
            return true;
        },
    };
}