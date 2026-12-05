import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const TITLE_MAX = 100;

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
    // null-prototype: __proto__ попадёт как собственный ключ, Object.prototype не загрязняется.
    const details = Object.create(null);

    // 1. Тело — обычный объект. Ключ — 'body' (см. write-unit.test.js).
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        details.body = 'Тело запроса должно быть объектом.';
        throw new ApiError(400, 'VALIDATION_ERROR', 'Некорректное тело запроса', details);
    }

    const result = {};

    const allowed = partial
        ? new Set(['title', 'priority', 'categoryId', 'completed'])
        : new Set(['title', 'priority', 'categoryId']);

    // 2. Неизвестные имена (id, extra, __proto__ …) — как собственные ключи details.
    for (const key of Object.keys(value)) {
        if (!allowed.has(key)) {
            details[key] = 'Неизвестное поле.';
        }
    }

    // 3. Обязательные поля для POST.
    if (!partial) {
        for (const field of allowed) {
            if (!(field in value)) {
                details[field] = 'Обязательное поле.';
            }
        }
    }

    // 4. title: строка, trim, длина 1..100.
    if ('title' in value) {
        const raw = value.title;
        if (typeof raw !== 'string') {
            details.title = 'Должно быть строкой.';
        } else {
            const trimmed = raw.trim();
            if (trimmed.length === 0) {
                details.title = 'Название не может быть пустым.';
            } else if (trimmed.length > TITLE_MAX) {
                details.title = `Название длиннее ${TITLE_MAX} символов.`;
            } else {
                result.title = trimmed;
            }
        }
    }

    // 5. priority: 'low' | 'medium' | 'high'.
    if ('priority' in value) {
        const raw = value.priority;
        if (typeof raw !== 'string' || !PRIORITIES.has(raw)) {
            details.priority = 'Должно быть одним из: low, medium, high.';
        } else {
            result.priority = raw;
        }
    }

    // 6. categoryId: целое > 0 и существует в categoryIds.
    if ('categoryId' in value) {
        const raw = value.categoryId;
        if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) {
            details.categoryId = 'Должно быть целым положительным числом.';
        } else if (!categoryIds || !categoryIds.has(raw)) {
            details.categoryId = 'Категория не найдена.';
        } else {
            result.categoryId = raw;
        }
    }

    // 7. completed: строго boolean (в POST его нет в allowed → «Неизвестное поле»).
    if ('completed' in value) {
        if (typeof value.completed !== 'boolean') {
            details.completed = 'Должно быть булевым значением.';
        } else {
            result.completed = value.completed;
        }
    }

    // 8. PATCH: хотя бы одно разрешённое поле. Ключ — 'body'.
    if (partial) {
        const hasAny = Object.keys(value).some(k => allowed.has(k));
        if (!hasAny && Object.keys(details).length === 0) {
            details.body = 'Нужно передать хотя бы одно поле: title, priority, categoryId, completed.';
        }
    }

    if (Object.keys(details).length > 0) {
        const message = partial
            ? 'Некорректные данные для обновления задачи.'
            : 'Некорректные данные для создания задачи.';
        throw new ApiError(400, 'VALIDATION_ERROR', message, details);
    }

    return result;
}