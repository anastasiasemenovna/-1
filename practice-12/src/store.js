import { notImplemented } from './errors.js';
import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

// Исходные данные из sql/02_seed.sql — для reset().
const SEED_CATEGORIES = [
    { id: 1, name: 'Учёба' },
    { id: 2, name: 'Проект' },
    { id: 3, name: 'Организация' },
];

const SEED_TASKS = [
    { id: 1, title: 'Изучить функции', completed: true, priority: 'medium', categoryId: 1 },
    { id: 4, title: 'Подготовить модель задач', completed: false, priority: 'high', categoryId: 2 },
    { id: 7, title: 'Проверить методы массивов', completed: false, priority: 'low', categoryId: 1 },
    { id: 10, title: 'Оформить README', completed: true, priority: 'medium', categoryId: 3 },
    { id: 13, title: 'Разобрать Promise', completed: false, priority: 'high', categoryId: 1 },
    { id: 16, title: 'Проверить учебный API', completed: true, priority: 'high', categoryId: 2 },
    { id: 19, title: 'Описать контракт запросов', completed: false, priority: 'medium', categoryId: 3 },
    { id: 22, title: 'Подготовить демонстрацию', completed: false, priority: 'low', categoryId: 2 },
    { id: 25, title: 'Исправить обработку ошибок', completed: true, priority: 'high', categoryId: 2 },
    { id: 28, title: 'Добавить фильтры API', completed: false, priority: 'medium', categoryId: 2 },
    { id: 31, title: 'Сверить отчёт', completed: true, priority: 'low', categoryId: 3 },
    { id: 34, title: 'Провести рефакторинг клиента', completed: false, priority: 'high', categoryId: 2 },
];

export function createPostgresStore(pool) {
    if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

    return {
        async ping() {
            const result = await pool.query('SELECT 1 AS ok');
            return result.rows[0]?.ok === 1;
        },

        async listCategories() {
            const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
            return result.rows;
        },

        async listTasks(filters = noFilters) {
            const query = buildListTasksQuery(filters);
            const result = await pool.query(query);
            return result.rows;
        },

        // Шаг 3. Чтение одной задачи.
        async getTask(id) {
            const result = await pool.query(
                `SELECT ${taskColumns}
         FROM public.tasks
         WHERE id = $1`,
                [id],
            );
            return result.rows[0] ?? null;
        },

        // Шаг 4. Создание задачи. completed назначает БД (DEFAULT false).
        async createTask(value) {
            const result = await pool.query(
                `INSERT INTO public.tasks (title, priority, category_id)
         VALUES ($1, $2, $3)
         RETURNING ${taskColumns}`,
                [value.title, value.priority, value.categoryId],
            );
            return result.rows[0];
        },

        // Шаг 4. Обновление задачи. Билдер уже собирает параметризованный UPDATE.
        async updateTask(id, changes) {
            const query = buildUpdateTaskQuery(id, changes);
            const result = await pool.query(query);
            return result.rows[0] ?? null;
        },

        // Шаг 4. Удаление задачи.
        async deleteTask(id) {
            const result = await pool.query(
                'DELETE FROM public.tasks WHERE id = $1',
                [id],
            );
            return result.rowCount === 1;
        },

        // Шаг 5. Транзакция: очистка, загрузка сида, синхронизация последовательностей.
        async reset() {
            const client = await pool.connect();
            try {
                await client.query('BEGIN');

                await client.query('DELETE FROM public.tasks');
                await client.query('DELETE FROM public.categories');

                for (const c of SEED_CATEGORIES) {
                    await client.query(
                        'INSERT INTO public.categories (id, name) VALUES ($1, $2)',
                        [c.id, c.name],
                    );
                }

                for (const t of SEED_TASKS) {
                    await client.query(
                        `INSERT INTO public.tasks (id, title, completed, priority, category_id)
             VALUES ($1, $2, $3, $4, $5)`,
                        [t.id, t.title, t.completed, t.priority, t.categoryId],
                    );
                }

                // Явные id не продвигают identity-последовательности — синхронизируем.
                await client.query(
                    `SELECT setval(
             pg_get_serial_sequence('public.categories', 'id'),
             (SELECT MAX(id) FROM public.categories),
             true
           )`,
                );
                await client.query(
                    `SELECT setval(
             pg_get_serial_sequence('public.tasks', 'id'),
             (SELECT MAX(id) FROM public.tasks),
             true
           )`,
                );

                await client.query('COMMIT');
                return { reset: true, total: SEED_TASKS.length };
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
        },
    };
}
