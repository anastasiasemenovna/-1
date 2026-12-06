import { notImplemented } from './errors.js';

export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
    return value.replace(/[\\%_]/g, '\\$&');
}

// null и undefined трактуем как «фильтр не задан»; пустая строка для q — тоже.
function isSet(value) {
    return value !== undefined && value !== null;
}

export function buildListTasksQuery(filters) {
    const conditions = [];
    const values = [];

    if (isSet(filters.completed)) {
        values.push(filters.completed);
        conditions.push(`completed = $${values.length}`);
    }

    if (isSet(filters.priority)) {
        values.push(filters.priority);
        conditions.push(`priority = $${values.length}`);
    }

    if (isSet(filters.categoryId)) {
        values.push(filters.categoryId);
        conditions.push(`category_id = $${values.length}`);
    }

    // q = '' считается отсутствием фильтра (как в noFilters в store.js).
    if (isSet(filters.q) && filters.q !== '') {
        values.push(`%${escapeLikePattern(filters.q)}%`);
        conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const text = `
    SELECT ${taskColumns}
    FROM public.tasks
    ${whereClause}
    ORDER BY id`;

    return { text, values };
}

export function buildUpdateTaskQuery(id, changes) {
    const assignments = [];
    const values = [];

    if (changes.title !== undefined) {
        values.push(changes.title);
        assignments.push(`title = $${values.length}`);
    }

    if (changes.completed !== undefined) {
        values.push(changes.completed);
        assignments.push(`completed = $${values.length}`);
    }

    if (changes.priority !== undefined) {
        values.push(changes.priority);
        assignments.push(`priority = $${values.length}`);
    }

    if (changes.categoryId !== undefined) {
        values.push(changes.categoryId);
        assignments.push(`category_id = $${values.length}`);
    }

    // Пустой или неизвестный набор изменений — это ошибка вызова, а не «ничего не делать».
    if (assignments.length === 0) {
        throw new Error('Нет допустимых полей для изменения задачи.');
    }

    values.push(id);
    const idParam = `$${values.length}`;

    const text = `
    UPDATE public.tasks
    SET ${assignments.join(', ')}
    WHERE id = ${idParam}
    RETURNING ${taskColumns}`;

    return { text, values };
}
