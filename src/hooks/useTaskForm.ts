import { useEffect, useMemo, useState } from "react";
import type { TaskTree, TaskType, TaskStatus } from "../api/tasks";
import { TASK_STATUS, TASK_TYPE } from "../constants";
import { TaskTypePolicy } from "../domain/TaskTypePolicy";
import { DateRange } from "../domain/DateRange";
import { validateDependencies, validateDependentTasks } from "../utils/taskValidation";

export type TaskModalMode = "create" | "edit";

export type TaskFormValues = {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  type: TaskType;
  status: TaskStatus;
  dependencies: string[];
  assignedUserIds: string[];
  parentTaskId?: string | null;
};

type TaskFormOptions = {
  isOpen: boolean;
  mode: TaskModalMode;
  initialTask?: TaskTree;
  existingTasks: TaskTree[];
  onSubmit: (data: TaskFormValues) => Promise<void> | void;
  onClose: () => void;
};

export function useTaskForm({
  isOpen, mode, initialTask, existingTasks, onSubmit, onClose,
}: TaskFormOptions) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState<TaskType>(TASK_TYPE.RESULT);
  const [status, setStatus] = useState<TaskStatus>(TASK_STATUS.PLANNED);
  const [loading, setLoading] = useState(false);
  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [parentTaskId, setParentTaskId] = useState<string | null>(null);
  const taskRange = new DateRange(startDate, endDate);

  const flattenTasks = (tasks: TaskTree[]): TaskTree[] => {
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

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description ?? "");
      const dates = new DateRange(initialTask.startDate, initialTask.endDate).formatForInput();
      setStartDate(dates.startDate);
      setEndDate(dates.endDate);
      setType(initialTask.type);
      setStatus(initialTask.status);
      setSelectedDependencies(initialTask.dependencies ?? []);
      setSelectedAssignees(initialTask.assignedUsers?.map((u) => u.id) ?? []);
      setParentTaskId(initialTask.parentTaskId ?? null);
    } else {
      const today = DateRange.dateForInput(new Date().toISOString());
      setTitle("");
      setDescription("");
      setStartDate(today);
      setEndDate(today);
      setType(TASK_TYPE.RESULT);
      setStatus(TASK_STATUS.PLANNED);
      setSelectedDependencies([]);
      setSelectedAssignees([]);
      setParentTaskId(null);
    }
  }, [isOpen, initialTask]);

  const flatTasks = useMemo(() => flattenTasks(existingTasks), [existingTasks]);

  const dependencyOptions = useMemo(() => {
    const selfId = initialTask?.id;

    return flatTasks.filter((t) => {
      if (t.id === selfId) return false;

      // Можно начинать только после задач того же типа
      if (t.type !== type) return false;

      // Зависимости можно выбирать только в пределах одного родительского блока
      if (t.parentTaskId !== parentTaskId) return false;

      // Если дата начала текущей задачи не выбрана, не фильтруем по времени
      if (!startDate) return true;

      // Нельзя начинать задачу после той, которая заканчивается позже или в тот же день, что и начало текущей
      // Сравниваем только даты без учета времени и часовых поясов
      const dependencyEndDate = DateRange.dateForInput(t.endDate);
      const currentStartDate = startDate; // Уже в формате YYYY-MM-DD
      return dependencyEndDate < currentStartDate;
    });
  }, [flatTasks, initialTask?.id, type, startDate, parentTaskId]);

  const parentOptions = useMemo(() => {
    const selfId = initialTask?.id;
    const policy = TaskTypePolicy.fromCode(type);
    return flatTasks.filter((t) => t.id !== selfId && policy.canHaveParent(t.type));
  }, [flatTasks, initialTask?.id, type]);

  const toggleSelection = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const validateTaskForm = (): boolean => {
    if (!title.trim()) {
      alert("Название обязательно");
      return false;
    }
    if (!startDate || !endDate) {
      alert("Укажите даты");
      return false;
    }
    if (!taskRange.validate()) {
      alert("Укажите корректные даты начала и окончания");
      return false;
    }
    const policy = TaskTypePolicy.fromCode(type);
    if (policy.requiresParent && !parentOptions.some((task) => task.id === parentTaskId)) {
      alert(`Выберите допустимого родителя для типа «${policy.label}».`);
      return false;
    }
    
    // Валидация зависимостей
    const dependencyErrors = validateDependencies(selectedDependencies, taskRange, flatTasks);
    if (dependencyErrors.length > 0) {
      alert("Некорректные зависимости:\n" + dependencyErrors.join("\n"));
      return false;
    }
    
    // Валидация зависимых задач (только при редактировании)
    if (mode === "edit" && initialTask) {
      const dependentErrors = validateDependentTasks(initialTask.id, taskRange, flatTasks);
      if (dependentErrors.length > 0) {
        alert("Нарушены зависимости у других задач:\n" + dependentErrors.join("\n"));
        return false;
      }
    }
    
    return true;
  };

  const buildTaskPayload = (): TaskFormValues => ({
    title: title.trim(),
    description,
    startDate,
    endDate,
    type,
    status,
    dependencies: selectedDependencies,
    assignedUserIds: selectedAssignees,
    parentTaskId: TaskTypePolicy.fromCode(type).requiresParent ? parentTaskId : null,
  });

  const saveTask = async () => {
    setLoading(true);
    try {
      await Promise.resolve(onSubmit(buildTaskPayload()));
      onClose();
    } catch (err) {
      console.error(err);
      alert("Не удалось сохранить задачу");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!validateTaskForm()) return;

    await saveTask();
  };

  return {
    title, setTitle, description, setDescription, startDate, setStartDate,
    endDate, setEndDate, type, setType, status, setStatus, loading,
    selectedDependencies, setSelectedDependencies, selectedAssignees, setSelectedAssignees,
    parentTaskId, setParentTaskId, dependencyOptions, parentOptions, toggleSelection, handleSubmit,
  };
}
