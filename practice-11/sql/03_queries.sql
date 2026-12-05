-- Каждый запрос должен завершаться ; и содержать явный ORDER BY.
-- Заменить исключение семью запросами из раздела 7 методички.
-- Q1: все задачи с category_name, порядок t.id.
-- Q2: незавершённые high в категории 2 (id 4,34).
-- Q3: название содержит ПРОВЕР без учёта регистра (id 7,16).
-- Q4: число задач в каждой категории, включая пустые (LEFT JOIN).
-- Q5: число выполненных и невыполненных задач по категориям.
-- Q6: категории, у которых не менее 4 задач (HAVING).
-- Q7: задача id 4; category_id вывести как "categoryId".
-- Q1: все задачи с category_name, порядок t.id.
SELECT 
    t.id, 
    t.title, 
    t.completed, 
    t.priority, 
    c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON t.category_id = c.id
ORDER BY t.id;

-- Q2: незавершённые high в категории 2 (id 4,34).
SELECT 
    t.id, 
    t.title, 
    t.priority
FROM public.tasks t
WHERE t.category_id = 2 
  AND t.completed = false 
  AND t.priority = 'high'
ORDER BY t.id;

-- Q3: название содержит ПРОВЕР без учёта регистра (id 7,16).
-- ILIKE обеспечивает регистронезависимый поиск в Postgres.
SELECT 
    t.id, 
    t.title
FROM public.tasks t
WHERE t.title ILIKE '%ПРОВЕР%'
ORDER BY t.id;

-- Q4: число задач в каждой категории, включая пустые (LEFT JOIN).
SELECT 
    c.id AS category_id, 
    c.name AS category_name, 
    COUNT(t.id) AS task_count
FROM public.categories c
LEFT JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: число выполненных и невыполненных задач по категориям.
-- Используем FILTER для условной агрегации.
SELECT 
    c.id AS category_id,
    c.name AS category_name,
    COUNT(t.id) FILTER (WHERE t.completed = true) AS completed_count,
    COUNT(t.id) FILTER (WHERE t.completed = false) AS uncompleted_count
FROM public.categories c
LEFT JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории, у которых не менее 4 задач (HAVING).
-- Используем INNER JOIN, так как у пустых категорий 0 задач, они не попадут в результат.
SELECT 
    c.id AS category_id, 
    c.name AS category_name, 
    COUNT(t.id) AS task_count
FROM public.categories c
JOIN public.tasks t ON c.id = t.category_id
GROUP BY c.id, c.name
HAVING COUNT(t.id) >= 4
ORDER BY c.id;

-- Q7: задача id 4; category_id вывести как "categoryId".
-- Двойные кавычки сохраняют регистр (camelCase) в имени колонки результата.
SELECT 
    t.id, 
    t.title, 
    t.completed, 
    t.priority, 
    t.category_id AS "categoryId"
FROM public.tasks t
WHERE t.id = 4;

-- Дополнительная выборка: все невыполненные задачи высокого приоритета.
-- Сортировка по t.id (в схеме ПР11 нет created_at).
SELECT
    t.id,
    t.title,
    t.completed,
    t.priority,
    t.category_id
FROM public.tasks AS t
WHERE t.completed = false
  AND t.priority = 'high'
ORDER BY t.id;