import { TaskStatusLabels, TaskTypeLabels, type TaskAssignee, type TaskStatus } from "../api/tasks";
import { TASK_STATUS, TASK_TYPE } from "../constants";
import type { useProjectTaskForm } from "../hooks/useProjectTaskForm";

type Props = {
  form: ReturnType<typeof useProjectTaskForm>;
  currentMembers: TaskAssignee[];
  managed?: boolean;
};

export default function ProjectTaskPanel({ form, currentMembers, managed = false }: Props) {
  const {
    panelMode, selectedTask, taskModalMode, title, setTitle, description, setDescription,
    startDate, setStartDate, endDate, setEndDate, type, status, setStatus,
    parentTaskId, parentOptions, dependencyOptions, selectedDependencies, setSelectedDependencies,
    selectedAssignees, setSelectedAssignees, toggleSelection, savingTask,
    openCreateTask, openEditTask, deleteSelectedTask: onDeleteTask, handleCancelEdit, handleTaskSave,
  } = form;
  return (<aside className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 min-h-[260px]">
    {panelMode === "idle" && (
      <div className="space-y-3">
        <p className="text-sm text-gray-500">
          Выберите задачу в списке или на диаграмме, чтобы увидеть детали.
        </p>
        <button
          type="button"
          onClick={openCreateTask}
          className="px-3 py-1.5 text-xs rounded-lg bg-gray-900 text-white hover:bg-black"
        >
          Добавить задачу
        </button>
      </div>
    )}

    {panelMode === "view" && selectedTask && (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-lg font-semibold text-gray-900 break-words">
              {selectedTask.title}
            </h4>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full border ${selectedTask.type === TASK_TYPE.RESULT
                    ? "text-violet-600 border-violet-100 bg-violet-50"
                    : selectedTask.type === TASK_TYPE.TASK
                      ? "text-sky-600 border-sky-100 bg-sky-50"
                      : "text-amber-600 border-amber-100 bg-amber-50"
                  }`}
              >
                {TaskTypeLabels[selectedTask.type]}
              </span>
              <span className="text-xs text-gray-500">
                {TaskStatusLabels[selectedTask.status]}
              </span>
            </div>
            {selectedTask.description && (
              <p className="mt-2 text-sm text-gray-600 whitespace-pre-line break-words">
                {selectedTask.description}
              </p>
            )}
          </div>
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p>
            <span className="font-medium">{managed ? "Статус и дедлайн: " : "Даты: "}</span>
            {managed && <>{TaskStatusLabels[selectedTask.status]} · </>}{new Date(selectedTask.startDate).toLocaleDateString("ru-RU")} —
            {" "}
            {new Date(selectedTask.endDate).toLocaleDateString("ru-RU")}
          </p>
          {selectedTask.assignedUsers?.length > 0 && (
            <p>
              <span className="font-medium">Исполнители: </span>
              {selectedTask.assignedUsers.map((u) => u.fullName).join(", ")}
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => openEditTask(selectedTask)}
            className="px-3 py-1.5 text-xs rounded-lg bg-gray-900 text-white hover:bg-black"
          >
            Редактировать
          </button>
          <button
            type="button"
            onClick={() => onDeleteTask(selectedTask)}
            className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
          >
            Удалить
          </button>
        </div>
      </div>
    )}

    {panelMode === "edit" && (
      <div className="space-y-3">
        <h4 className="text-lg font-semibold text-gray-900 break-words">
          {taskModalMode === "create" ? "Добавить задачу" : "Изменить задачу"}
        </h4>

        <input
          type="text"
          className="w-full mb-3 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
          placeholder="Название"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <textarea
          className="w-full mb-3 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black resize-none text-sm"
          rows={3}
          placeholder="Описание"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Дата начала</label>
            <input
              type="date"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Дата окончания</label>
            <input
              type="date"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Тип</label>
            <div className="w-full px-4 py-2 border rounded-lg bg-gray-100 text-gray-500 text-sm cursor-not-allowed">
              {TaskTypeLabels[type]}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Статус</label>
            <select
              value={status}
              onChange={(e) => setStatus(Number(e.target.value) as TaskStatus)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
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
            <div className="w-full px-4 py-2 border rounded-lg bg-gray-100 text-gray-500 text-sm cursor-not-allowed">
              {parentTaskId
                ? parentOptions.find((t) => t.id === parentTaskId)?.title || ""
                : managed ? "Без родителя" : "Не выбрана"}
            </div>
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm text-gray-700 mb-2">Можно начинать после</label>
          <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {dependencyOptions.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">Пока нет других задач.</p>
            ) : (
              dependencyOptions.map((task) => (
                <label
                  key={task.id}
                  className="flex items-center gap-2 px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedDependencies.includes(task.id)}
                    onChange={() =>
                      setSelectedDependencies((prev) =>
                        toggleSelection(prev, task.id)
                      )
                    }
                  />
                  <span>{task.title}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-sm text-gray-700 mb-2">
            Исполнители (участники команды)
          </label>
          <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {currentMembers.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">
                В команде пока нет участников.
              </p>
            ) : (
              currentMembers.map((member) => (
                <label
                  key={member.id}
                  className="flex items-center gap-2 px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedAssignees.includes(member.id)}
                    onChange={() =>
                      setSelectedAssignees((prev) =>
                        toggleSelection(prev, member.id)
                      )
                    }
                  />
                  <span>{member.fullName}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCancelEdit}
            className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition text-xs"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleTaskSave}
            disabled={savingTask}
            className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-900 transition text-xs disabled:opacity-50"
          >
            {savingTask
              ? "Сохраняем..."
              : taskModalMode === "create"
                ? "Создать"
                : "Сохранить"}
          </button>
        </div>
      </div>
    )}
  </aside>
  );
}
