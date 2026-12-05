-- Вариант: невыполненные задачи категории «Учёба», с названием категории.
-- Только SELECT: данные не изменяются, результат воспроизводим на исходном наборе.
-- Ожидаемый результат: id 7 и 13.

SELECT
    t.id,
    t.title,
    t.completed,
    t.priority,
    c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
WHERE c.name = 'Учёба'
  AND t.completed = false
ORDER BY t.id;