import type { TaskTree } from "../api/tasks";
import { DateRange } from "../domain/DateRange";

export function validateDependencies(
  dependencies: string[], range: DateRange, tasks: TaskTree[]
): string[] {
  const errors: string[] = [];
  dependencies.forEach((depId) => {
    const task = tasks.find((item) => item.id === depId);
    if (!task) return;
    const end = DateRange.dateForInput(task.endDate);
    if (end >= range.start) {
      errors.push(`Задача "${task.title}" заканчивается ${end}, но текущая задача начинается ${range.start}. Зависимость должна заканчиваться раньше начала текущей задачи.`);
    }
  });
  return errors;
}

export function validateDependentTasks(
  currentTaskId: string, range: DateRange, tasks: TaskTree[]
): string[] {
  const errors: string[] = [];
  tasks.filter((task) => task.id !== currentTaskId && task.dependencies.includes(currentTaskId))
    .forEach((task) => {
      const start = DateRange.dateForInput(task.startDate);
      if (start <= range.end) {
        errors.push(`Задача "${task.title}" зависит от текущей и начинается ${start}, но текущая задача заканчивается ${range.end}. Зависимая задача должна начинаться после окончания текущей.`);
      }
    });
  return errors;
}
