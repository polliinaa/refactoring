import { useEffect, useMemo, useState } from "react";
import type { Project } from "../api/projects";
import type { TaskTree, TaskType, TaskStatus } from "../api/tasks";
import type { NotificationType } from "../components/NotificationProvider";
import { TASK_STATUS, TASK_TYPE } from "../constants";
import { validateDependencies, validateDependentTasks } from "../utils/taskValidation";

type TaskSubmission = {
  title: string; description: string; startDate: string; endDate: string;
  type: number; status: number; dependencies: string[]; assignedUserIds: string[];
  parentTaskId?: string | null;
};
type Options = {
  targetTeamId: string | undefined;
  project: Project | null;
  flatTasksForForm: TaskTree[];
  showNotification: (message: string, type?: NotificationType) => void;
  onSubmitTask: (data: TaskSubmission, mode: "create" | "edit", task: TaskTree | null) => Promise<TaskTree | undefined>;
  onDeleteTask: (task: TaskTree) => Promise<boolean>;
};

export function useProjectTaskForm({ targetTeamId, project, flatTasksForForm, showNotification, onSubmitTask, onDeleteTask }: Options) {
  const [taskModalMode, setTaskModalMode] = useState<"create" | "edit">("create");
  const [editingTask, setEditingTask] = useState<TaskTree | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskTree | null>(null);

  type TaskPanelMode = "idle" | "view" | "edit";
  const [panelMode, setPanelMode] = useState<TaskPanelMode>("idle");

  // Локальное состояние формы задачи (ранее было в TaskModal)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState<TaskType>(TASK_TYPE.RESULT);
  const [status, setStatus] = useState<TaskStatus>(TASK_STATUS.PLANNED);
  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [parentTaskId, setParentTaskId] = useState<string | null>(null);
  const [savingTask, setSavingTask] = useState(false);

  const formatDateForInput = (value: string) => {
    const d = new Date(value);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const dependencyOptions = useMemo(() => {
    const selfId = editingTask?.id;

    return flatTasksForForm.filter((t) => {
      if (t.id === selfId) return false;
      if (t.type !== type) return false;

      // Зависимости можно выбирать только в пределах одного родительского блока
      if (t.parentTaskId !== parentTaskId) return false;

      // Если дата начала текущей задачи не выбрана, не фильтруем по времени
      if (!startDate) return true;

      // Нельзя начинать задачу после той, которая заканчивается позже или в тот же день, что и начало текущей
      // Сравниваем только даты без учета времени и часовых поясов
      const dependencyEndDate = t.endDate.slice(0, 10); // Берем только дату из YYYY-MM-DD...
      const currentStartDate = startDate; // Уже в формате YYYY-MM-DD
      return dependencyEndDate < currentStartDate;
    });
  }, [flatTasksForForm, editingTask?.id, type, startDate, parentTaskId]);

  const parentOptions = useMemo(() => {
    const selfId = editingTask?.id;
    return flatTasksForForm.filter((t) => {
      if (t.id === selfId) return false;

      // type === 1 ("задача") — обязательно должен быть родитель типа "результат" (0)
      if (type === TASK_TYPE.TASK) {
        return t.type === TASK_TYPE.RESULT;
      }

      // type === 2 ("подзадача") — родителем может быть только задача (type === 1)
      if (type === TASK_TYPE.SUBTASK) {
        return t.type === TASK_TYPE.TASK;
      }

      // для результата (type === 0) родителя быть не должно
      return false;
    });
  }, [flatTasksForForm, editingTask?.id, type]);

  // Гарантируем, что при создании/редактировании задачи типа 1 или 2
  // в state всегда актуальный parentTaskId, соответствующий доступным parentOptions.
  useEffect(() => {
    if (type !== TASK_TYPE.TASK && type !== TASK_TYPE.SUBTASK) {
      // Для результата родитель не нужен
      if (parentTaskId !== null) {
        setParentTaskId(null);
      }
      return;
    }

    if (parentOptions.length === 0) {
      // Нет доступных родителей — явно держим parentTaskId пустым
      if (parentTaskId !== null) {
        setParentTaskId(null);
      }
      return;
    }

    const existsInOptions = parentTaskId
      ? parentOptions.some((t) => t.id === parentTaskId)
      : false;

    // Если родитель ещё не выбран или текущий id выпал из списка опций,
    // автоматически выбираем первого доступного родителя.
    if (!existsInOptions) {
      setParentTaskId(parentOptions[0].id);
    }
  }, [type, parentOptions, parentTaskId]);

  const validateChildTasksFit = (currentTaskId: string, newStartDate: string, newEndDate: string): string[] => {
    const errors: string[] = [];

    // Находим текущую задачу в дереве
    const currentTask = flatTasksForForm.find(t => t.id === currentTaskId);
    if (!currentTask) return errors;

    // Рекурсивная функция для поиска всех дочерних задач
    const findAllChildTasks = (task: TaskTree): TaskTree[] => {
      const children: TaskTree[] = [];

      const traverse = (t: TaskTree) => {
        if (t.subtasks && t.subtasks.length > 0) {
          t.subtasks.forEach(child => {
            children.push(child);
            traverse(child);
          });
        }
      };

      traverse(task);
      return children;
    };

    const childTasks = findAllChildTasks(currentTask);

    childTasks.forEach(child => {
      const childStart = child.startDate.slice(0, 10);
      const childEnd = child.endDate.slice(0, 10);

      // Проверяем, что дочерняя задача полностью входит в новый диапазон родительской
      if (childStart < newStartDate || childEnd > newEndDate) {
        errors.push(`Дочерняя задача "${child.title}" (${childStart} - ${childEnd}) не входит в новый диапазон дат родительской задачи (${newStartDate} - ${newEndDate}).`);
      }
    });

    return errors;
  };

  const toggleSelection = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const openCreateTask = () => {
    if (!targetTeamId) {
      showNotification("Сначала выберите команду", "info");
      return;
    }
    setTaskModalMode("create");
    setEditingTask(null);
    setSelectedTask(null);

    const today = new Date().toISOString().slice(0, 10);
    setTitle("");
    setDescription("");
    setStartDate(today);
    setEndDate(today);
    setType(0);
    setStatus(0);
    setSelectedDependencies([]);
    setSelectedAssignees([]);
    setParentTaskId(null);

    setPanelMode("edit");
  };

  const handleCreateChildTask = (parent: TaskTree) => {
    if (!targetTeamId) {
      showNotification("Сначала выберите команду", "info");
      return;
    }

    setTaskModalMode("create");
    setEditingTask(null);
    setSelectedTask(null);

    const today = formatDateForInput(new Date().toISOString());

    setTitle("");
    setDescription("");
    setStartDate(today);
    setEndDate(today);

    if (parent.type === TASK_TYPE.RESULT) {
      // Для результата создаём задачу
      setType(1);
    } else if (parent.type === TASK_TYPE.TASK) {
      // Для задачи создаём подзадачу
      setType(2);
    }

    setStatus(0);
    setSelectedDependencies([]);
    setSelectedAssignees([]);
    setParentTaskId(parent.id);

    setPanelMode("edit");
  };

  const openEditTask = (task: TaskTree) => {
    setEditingTask(task);
    setTaskModalMode("edit");
    setSelectedTask(task);

    setTitle(task.title);
    setDescription(task.description ?? "");
    setStartDate(formatDateForInput(task.startDate));
    setEndDate(formatDateForInput(task.endDate));
    setType(task.type as TaskType);
    setStatus(task.status as TaskStatus);
    setSelectedDependencies(task.dependencies ?? []);
    setSelectedAssignees(task.assignedUsers?.map((u) => u.id) ?? []);
    setParentTaskId(task.parentTaskId ?? null);

    setPanelMode("edit");
  };

  const handleSelectTask = (task: TaskTree) => {
    setSelectedTask((prev) => {
      if (prev && prev.id === task.id) {
        // Повторный клик по уже выбранной задаче — снимаем выделение
        setEditingTask(null);
        setPanelMode("idle");
        return null;
      }

      // Новый выбор задачи — показываем в правой панели
      setEditingTask(task);
      setPanelMode("view");
      return task;
    });
  };

  const validateTaskFields = (): boolean => {
    if (!title.trim()) {
      showNotification("Название обязательно", "error");
      return false;
    }
    if (!startDate || !endDate) {
      showNotification("Укажите даты", "error");
      return false;
    }
    if (new Date(startDate) > new Date(endDate)) {
      showNotification("Дата начала не может быть позже окончания", "error");
      return false;
    }

    return true;
  };

  const validateTaskDateRange = (): boolean => {
    // Ограничение задач датами проекта (по календарным дням)
    const projectStart = new Date(formatDateForInput(project!.startDate));
    const projectEnd = new Date(formatDateForInput(project!.endDate));
    const taskStart = new Date(formatDateForInput(startDate));
    const taskEnd = new Date(formatDateForInput(endDate));

    if (taskStart < projectStart || taskEnd > projectEnd) {
      const projectStartStr = project!.startDate.slice(0, 10);
      const projectEndStr = project!.endDate.slice(0, 10);
      showNotification(
        `Даты задачи должны находиться в пределах дат проекта: с ${projectStartStr} по ${projectEndStr}.`,
        "error"
      );
      return false;
    }

    // Ограничение дочерних задач датами родительской задачи (по календарным дням)
    if ((type === TASK_TYPE.TASK || type === TASK_TYPE.SUBTASK) && parentTaskId) {
      const parentTask = flatTasksForForm.find((t) => t.id === parentTaskId);
      if (parentTask) {
        const parentStart = new Date(formatDateForInput(parentTask.startDate));
        const parentEnd = new Date(formatDateForInput(parentTask.endDate));

        if (taskStart < parentStart || taskEnd > parentEnd) {
          showNotification(
            `Даты задачи должны находиться в пределах дат родительской задачи: с ${new Date(
              parentTask.startDate
            ).toLocaleDateString("ru-RU")} по ${new Date(
              parentTask.endDate
            ).toLocaleDateString("ru-RU")}.`,
            "error"
          );
          return false;
        }
      }
    }

    return true;
  };

  const validateTaskParent = (): boolean => {
    // Валидация родителя в зависимости от типа
    if (type === TASK_TYPE.TASK || type === TASK_TYPE.SUBTASK) {
      if (!parentTaskId) {
        if (type === TASK_TYPE.TASK) {
          showNotification(
            "Для задачи типа \"задача\" необходимо выбрать родительскую задачу типа \"результат\". Сначала создайте задачу-результат.",
            "error"
          );
        } else if (type === TASK_TYPE.SUBTASK) {
          showNotification(
            "Для задачи типа \"подзадача\" необходимо выбрать родительскую задачу типа \"задача\". Сначала создайте обычную задачу.",
            "error"
          );
        } else {
          showNotification("Для задачи этого типа необходимо выбрать родительскую задачу", "error");
        }
        return false;
      }
    }

    return true;
  };

  const validateTaskRelations = (): boolean => {
    // Валидация зависимостей
    const dependencyErrors = validateDependencies(selectedDependencies, startDate, flatTasksForForm);
    if (dependencyErrors.length > 0) {
      showNotification("Некорректные зависимости:\n" + dependencyErrors.join("\n"), "error");
      return false;
    }

    // Валидация зависимых задач (только при редактировании)
    if (taskModalMode === "edit" && editingTask) {
      const dependentErrors = validateDependentTasks(editingTask.id, endDate, flatTasksForForm);
      if (dependentErrors.length > 0) {
        showNotification("Нарушены зависимости у других задач:\n" + dependentErrors.join("\n"), "error");
        return false;
      }

      // Валидация дочерних задач (только для родительских задач при редактировании)
      if (editingTask.type === TASK_TYPE.RESULT || editingTask.type === TASK_TYPE.TASK) {
        const childFitErrors = validateChildTasksFit(editingTask.id, startDate, endDate);
        if (childFitErrors.length > 0) {
          showNotification("Некоторые дочерние задачи не входят в новый диапазон дат:\n" + childFitErrors.join("\n"), "error");
          return false;
        }
      }
    }

    return true;
  };

  const saveTask = async () => {
    setSavingTask(true);
    try {
      const result = await onSubmitTask({
        title: title.trim(),
        description,
        startDate,
        endDate,
        type,
        status,
        dependencies: selectedDependencies,
        assignedUserIds: selectedAssignees,
        parentTaskId,
      }, taskModalMode, editingTask);

      if (taskModalMode === "edit" && result) {
        // переключаемся обратно в режим просмотра и показываем обновлённую задачу
        setSelectedTask(result);
        setEditingTask(result);
        setPanelMode("view");
      } else {
        // создание новой задачи — возвращаемся в idle, задача появится в списке/диаграмме
        setPanelMode("idle");
        setSelectedTask(null);
      }
    } catch (err) {
      console.error(err);
      showNotification("Не удалось сохранить задачу", "error");
    } finally {
      setSavingTask(false);
    }
  };

  const handleTaskSave = async () => {
    if (!validateTaskFields()) return;
    if (!validateTaskDateRange()) return;
    if (!validateTaskParent()) return;
    if (!validateTaskRelations()) return;

    await saveTask();
  };

  const handleCancelEdit = () => {
    if (taskModalMode === "edit" && selectedTask) {
      setPanelMode("view");
    } else {
      setPanelMode("idle");
      setSelectedTask(null);
    }
  };


  const deleteSelectedTask = async (task: TaskTree) => {
    if (await onDeleteTask(task)) {
      if (selectedTask?.id === task.id) {
        setSelectedTask(null);
        setEditingTask(null);
        setPanelMode("idle");
      }
    }
  };
  return {
    taskModalMode, selectedTask, panelMode, title, setTitle, description, setDescription,
    startDate, setStartDate, endDate, setEndDate, type, status, setStatus,
    selectedDependencies, setSelectedDependencies, selectedAssignees, setSelectedAssignees,
    parentTaskId, parentOptions, dependencyOptions, toggleSelection, savingTask,
    openCreateTask, handleCreateChildTask, openEditTask, handleSelectTask,
    handleTaskSave, handleCancelEdit, deleteSelectedTask,
  };
}
