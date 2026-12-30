import { useTaskForm, type TaskModalMode, type TaskFormValues } from "../hooks/useTaskForm";
import {
  TaskStatusLabels,
  TaskTypeLabels,
  type TaskTree,
  type TaskType,
  type TaskStatus,
  type TaskAssignee,
} from "../api/tasks";
import { TASK_STATUS, TASK_TYPE } from "../constants";
import FormButton from "./FormButton";
import { FormInput, formFieldClassName } from "./FormInput";

type TaskModalProps = {
  isOpen: boolean;
  mode: TaskModalMode;
  onClose: () => void;
  onSubmit: (data: TaskFormValues) => Promise<void> | void;
  initialTask?: TaskTree;
  existingTasks: TaskTree[];
  members: TaskAssignee[];
};

export default function TaskModal({
  isOpen,
  mode,
  onClose,
  onSubmit,
  initialTask,
  existingTasks,
  members,
}: TaskModalProps) {
  const {
    title, setTitle, description, setDescription, startDate, setStartDate,
    endDate, setEndDate, type, setType, status, setStatus, loading,
    selectedDependencies, setSelectedDependencies, selectedAssignees, setSelectedAssignees,
    parentTaskId, setParentTaskId, dependencyOptions, parentOptions, toggleSelection, handleSubmit,
  } = useTaskForm({ isOpen, mode, initialTask, existingTasks, onSubmit, onClose });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-semibold mb-4">
          {mode === "create" ? "Добавить задачу" : "Изменить задачу"}
        </h2>

        <FormInput
          type="text"
          className="w-full mb-3 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
          placeholder="Название"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <textarea
          className={`${formFieldClassName} mb-3 resize-none`}
          rows={3}
          placeholder="Описание"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Дата начала</label>
            <FormInput
              type="date"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Дата окончания</label>
            <FormInput
              type="date"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Тип</label>
            <select
              value={type}
              onChange={(e) => setType(Number(e.target.value) as TaskType)}
              className={formFieldClassName}
            >
              <option value={TASK_TYPE.RESULT}>{TaskTypeLabels[TASK_TYPE.RESULT]}</option>
              <option value={TASK_TYPE.TASK}>{TaskTypeLabels[TASK_TYPE.TASK]}</option>
              <option value={TASK_TYPE.SUBTASK}>{TaskTypeLabels[TASK_TYPE.SUBTASK]}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Статус</label>
            <select
              value={status}
              onChange={(e) => setStatus(Number(e.target.value) as TaskStatus)}
              className={formFieldClassName}
            >
              <option value={TASK_STATUS.PLANNED}>{TaskStatusLabels[TASK_STATUS.PLANNED]}</option>
              <option value={TASK_STATUS.IN_PROGRESS}>{TaskStatusLabels[TASK_STATUS.IN_PROGRESS]}</option>
              <option value={TASK_STATUS.COMPLETED}>{TaskStatusLabels[TASK_STATUS.COMPLETED]}</option>
            </select>
          </div>
        </div>

        {(type === TASK_TYPE.TASK || type === TASK_TYPE.SUBTASK) && (
          <div className="mb-4">
            <label className="block text-sm text-gray-700 mb-1">Родительская задача</label>
            <select
              value={parentTaskId ?? ""}
              onChange={(e) => setParentTaskId(e.target.value || null)}
              className={formFieldClassName}
            >
              <option value="">Без родителя</option>
              {parentOptions.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm text-gray-700 mb-2">Можно начинать после</label>
          <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {dependencyOptions.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">Пока нет других задач.</p>
            ) : (
              dependencyOptions.map((task) => (
                <label key={task.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedDependencies.includes(task.id)}
                    onChange={() =>
                      setSelectedDependencies((prev) => toggleSelection(prev, task.id))
                    }
                  />
                  <span>{task.title}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-sm text-gray-700 mb-2">Исполнители (участники команды)</label>
          <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {members.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">В команде пока нет участников.</p>
            ) : (
              members.map((member) => (
                <label key={member.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedAssignees.includes(member.id)}
                    onChange={() =>
                      setSelectedAssignees((prev) => toggleSelection(prev, member.id))
                    }
                  />
                  <span>{member.fullName}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <FormButton variant="secondary"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
          >
            Отмена
          </FormButton>
          <FormButton
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-900 transition disabled:opacity-50"
          >
            {loading ? "Сохраняем..." : mode === "create" ? "Создать" : "Сохранить"}
          </FormButton>
        </div>
      </div>
    </div>
  );
}


