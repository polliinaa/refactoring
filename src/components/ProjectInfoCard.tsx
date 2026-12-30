import { ProjectStatusLabels, type Project } from "../api/projects";

type Props = {
  project: Project;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
};

export default function ProjectInfoCard({ project, onEdit, onDelete, deleting }: Props) {
  return (
    <section className={onEdit
      ? "bg-white rounded-2xl px-8 py-6 shadow-sm"
      : "bg-white rounded-2xl px-8 py-6 shadow-sm h-full flex flex-col"}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <h2 className="text-2xl md:text-3xl font-semibold text-gray-900">{project.title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-600">{ProjectStatusLabels[project.status]}</span>
          <div className="flex gap-2">
            {onEdit && <button type="button" onClick={onEdit} className="text-sm text-gray-600 hover:text-gray-900 px-3 py-1 rounded-lg hover:bg-gray-100">Изменить</button>}
            {onDelete && <button type="button" onClick={onDelete} disabled={deleting} className="text-sm text-red-500 hover:text-red-700 px-3 py-1 rounded-lg hover:bg-red-50 disabled:opacity-50">{deleting ? "Удаление..." : "Удалить"}</button>}
          </div>
        </div>
      </div>
      {project.description && <p className="text-sm md:text-base text-gray-600 leading-relaxed">{project.description}</p>}
    </section>
  );
}
