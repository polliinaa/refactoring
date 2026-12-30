import type { TaskTree } from "../api/tasks";

export function validateDependencies(
  dependencies: string[], startDate: string, tasks: TaskTree[]
): string[] {
  const errors: string[] = [];
  dependencies.forEach((depId) => {
    const task = tasks.find((item) => item.id === depId);
    if (!task) return;
    const end = task.endDate.slice(0, 10);
    if (end >= startDate) {
      errors.push(`Задача "${task.title}" заканчивается ${end}, но текущая задача начинается ${startDate}. Зависимость должна заканчиваться раньше начала текущей задачи.`);
    }
  });
  return errors;
}

export function validateDependentTasks(
  currentTaskId: string, endDate: string, tasks: TaskTree[]
): string[] {
  const errors: string[] = [];
  tasks.filter((task) => task.id !== currentTaskId && task.dependencies.includes(currentTaskId))
    .forEach((task) => {
      const start = task.startDate.slice(0, 10);
      if (start <= endDate) {
        errors.push(`Задача "${task.title}" зависит от текущей и начинается ${start}, но текущая задача заканчивается ${endDate}. Зависимая задача должна начинаться после окончания текущей.`);
      }
    });
  return errors;
}
