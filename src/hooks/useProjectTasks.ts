import { useEffect, useMemo, useState } from "react";
import { getTeamTasks, createTask, updateTask, deleteTask as deleteTaskApi, type TaskTree, type TaskType, type TaskStatus } from "../api/tasks";
import { TaskTypePolicy } from "../domain/TaskTypePolicy";
import { DateRange } from "../domain/DateRange";
import type { NotificationType } from "../components/NotificationProvider";

type Options = {
  targetTeamId: string | undefined;
  solutionId: string | null;
  showNotification: (message: string, type?: NotificationType) => void;
};

export const flattenTasks = (tasks: TaskTree[]): TaskTree[] => {
  const result: TaskTree[] = [];
  const stack = [...tasks];
  while (stack.length) {
    const current = stack.pop()!;
    result.push(current);
    if (current.subtasks && current.subtasks.length > 0) {
      stack.push(...current.subtasks);
    }
  }
  return result;
};

const sortTasksByStart = (list: TaskTree[]): TaskTree[] => {
  return [...list]
    .map((t) => ({
      ...t,
      subtasks: sortTasksByStart(t.subtasks ?? []),
    }))
    .sort((a, b) => {
      const aTime = DateRange.toUtcDate(a.startDate).getTime();
      const bTime = DateRange.toUtcDate(b.startDate).getTime();
      return aTime - bTime;
    });
};


export function useProjectTasks({ targetTeamId, solutionId, showNotification }: Options) {
  const [localTasks, setLocalTasks] = useState<Record<string, TaskTree[]>>({});
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const teamTasks = useMemo(() => targetTeamId ? localTasks[targetTeamId] ?? [] : [], [localTasks, targetTeamId]);
  const flatTasksForForm = useMemo(() => flattenTasks(teamTasks), [teamTasks]);

  // Загрузка задач с API при изменении команды
  useEffect(() => {
    if (!targetTeamId) {
      setLocalTasks((prev) => ({ ...prev }));
      return;
    }

    const loadTasks = async () => {
      setTasksLoading(true);
      setTasksError(null);
      try {
        const tasks = await getTeamTasks(targetTeamId);
        setLocalTasks((prev) => ({
          ...prev,
          [targetTeamId]: sortTasksByStart(tasks),
        }));
      } catch (err) {
        console.error("Ошибка загрузки задач:", err);
        setTasksError(err instanceof Error && err.message || "Не удалось загрузить задачи");
      } finally {
        setTasksLoading(false);
      }
    };

    loadTasks();
  }, [targetTeamId]);

  // Функция для перезагрузки задач
  const reloadTasks = async () => {
    if (!targetTeamId) return;
    setTasksLoading(true);
    setTasksError(null);
    try {
      const tasks = await getTeamTasks(targetTeamId);
      setLocalTasks((prev) => ({
        ...prev,
        [targetTeamId]: sortTasksByStart(tasks),
      }));
    } catch (err) {
      console.error("Ошибка загрузки задач:", err);
      setTasksError(err instanceof Error && err.message || "Не удалось загрузить задачи");
    } finally {
      setTasksLoading(false);
    }
  };

  type TaskSubmission = {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    type: number;
    status: number;
    dependencies: string[];
    assignedUserIds: string[];
    parentTaskId?: string | null;
  };

  const createTaskAndReload = async (
    data: TaskSubmission, solutionId: string, teamId: string
  ): Promise<TaskTree | undefined> => {
    // Создаём задачу через API
    // Добавляем время UTC чтобы избежать проблем с часовыми поясами
    const utcStartDate = data.startDate + 'T00:00:00Z';
    const utcEndDate = data.endDate + 'T00:00:00Z';
    await createTask({
      title: data.title,
      description: data.description,
      startDate: utcStartDate,
      endDate: utcEndDate,
      type: data.type as TaskType,
      status: data.status as TaskStatus,
      parentTaskId: data.parentTaskId ?? null,
      solutionId,
      dependencies: data.dependencies,
      assignedUsers: data.assignedUserIds,
    });

    // Перезагружаем задачи с сервера для получения актуального дерева
    const tasks = await getTeamTasks(teamId);
    setLocalTasks((prev) => ({
      ...prev,
      [teamId]: sortTasksByStart(tasks),
    }));

    // Находим созданную задачу в дереве (по title и startDate)
    const findCreatedTask = (list: TaskTree[]): TaskTree | null => {
      for (const task of list) {
        if (task.title === data.title && DateRange.dateForInput(task.startDate) === data.startDate) {
          return task;
        }
        const found = findCreatedTask(task.subtasks ?? []);
        if (found) return found;
      }
      return null;
    };

    return findCreatedTask(tasks) ?? undefined;
  };

  const updateTaskAndReload = async (
    data: TaskSubmission, taskToUpdate: TaskTree, teamId: string
  ): Promise<TaskTree | undefined> => {
    // Обновляем задачу через API
    // Для задач и подзадач нельзя менять родителя - используем исходное значение
    const finalParentTaskId =
      TaskTypePolicy.fromCode(taskToUpdate.type).requiresParent
        ? taskToUpdate.parentTaskId ?? null  // Используем исходное значение
        : data.parentTaskId ?? null;        // Для результатов можно менять

    await updateTask(taskToUpdate.id, {
      title: data.title,
      description: data.description,
      startDate: data.startDate + 'T00:00:00Z',
      endDate: data.endDate + 'T00:00:00Z',
      type: data.type as TaskType,
      status: data.status as TaskStatus,
      parentTaskId: finalParentTaskId,
      dependencies: data.dependencies,
      assignedUsers: data.assignedUserIds,
    });

    // Перезагружаем задачи с сервера для получения актуального дерева
    const tasks = await getTeamTasks(teamId);
    setLocalTasks((prev) => ({
      ...prev,
      [teamId]: sortTasksByStart(tasks),
    }));

    // Находим обновлённую задачу в дереве (по id)
    const findUpdatedTask = (list: TaskTree[]): TaskTree | null => {
      for (const task of list) {
        if (task.id === taskToUpdate.id) return task;
        const found = findUpdatedTask(task.subtasks ?? []);
        if (found) return found;
      }
      return null;
    };

    return findUpdatedTask(tasks) ?? undefined;
  };

  const onSubmitTask = async (data: TaskSubmission, taskModalMode: "create" | "edit", editingTask: TaskTree | null): Promise<TaskTree | undefined> => {
    if (!targetTeamId) return;
    if (!solutionId) {
      throw new Error("Не удалось определить решение команды");
    }

    if (taskModalMode === "create") {
      return createTaskAndReload(data, solutionId, targetTeamId);
    }
    if (editingTask) {
      return updateTaskAndReload(data, editingTask, targetTeamId);
    }
    return undefined;
  };

  const onDeleteTask = async (task: TaskTree) => {
    if (!targetTeamId) return false;
    if (!confirm(`Удалить задачу "${task.title}"?`)) return false;

    try {
      await deleteTaskApi(task.id);

      // Обновляем локальное состояние
      setLocalTasks((prev) => {
        const current = prev[targetTeamId] ?? [];
        const removeRecursive = (list: TaskTree[]): TaskTree[] =>
          list
            .filter((t) => t.id !== task.id)
            .map((t) => ({ ...t, subtasks: removeRecursive(t.subtasks ?? []) }));
        return {
          ...prev,
          [targetTeamId]: removeRecursive(current),
        };
      });

      return true;
    } catch (err) {
      console.error("Ошибка при удалении задачи:", err);
      showNotification(err instanceof Error && err.message || "Не удалось удалить задачу", "error");
      return false;
    }
  };


  return { teamTasks, flatTasksForForm, tasksLoading, tasksError, reloadTasks, onSubmitTask, onDeleteTask };
}
