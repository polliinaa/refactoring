import { useMemo, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import HeaderClasses from "../components/HeaderClasses";
import ProjectModal from "../components/ProjectModal";
import ProjectInfoCard from "../components/ProjectInfoCard";
import MyTeamCard from "../components/MyTeamCard";
import ProjectTaskPanel from "../components/ProjectTaskPanel";
import ProjectTeamsPanel from "../components/ProjectTeamsPanel";
import GanttChart from "../components/GanttChart";
import type { ProjectStatus } from "../api/projects";
import type { TaskAssignee } from "../api/tasks";
import { useAuth } from "../hooks/useAuth";
import { useProject } from "../hooks/useProject";
import { useTeamManagement } from "../hooks/useTeamManagement";
import { useProjectTasks } from "../hooks/useProjectTasks";
import { useProjectTaskForm } from "../hooks/useProjectTaskForm";
import { useNotification } from "../components/NotificationProvider";
import { isSystemAdmin } from "../utils/permissions";

export default function ProjectPage() {
  const { projectId, classId } = useParams<{ projectId: string; classId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const {
    project, loading, error, teams, teamsWithMembers, canManage, classMembers, myTeam,
    handleCreateTeam, handleAddMemberToTeam, handleDeleteMemberFromTeam,
    handleUpdateProject, handleDeleteProject,
  } = useProject({ projectId, classId, user });
  const teamManagement = useTeamManagement({ classMembers, handleCreateTeam, handleAddMemberToTeam, showNotification });
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const isAdmin = isSystemAdmin(user);

  useEffect(() => {
    if (canManage && teams.length > 0 && !teams.some(t => t.id === selectedTeamId)) {
      setSelectedTeamId(teams[0].id);
    }
  }, [canManage, teams, selectedTeamId]);

  const targetTeamId = canManage ? selectedTeamId ?? undefined : myTeam?.id;
  const selectedTeam = teams.find(t => t.id === targetTeamId);
  const solutionId = canManage ? selectedTeam?.solutionId ?? null : myTeam?.solutionId ?? null;
  const teamNameForChart = canManage ? selectedTeam?.name : myTeam?.name;
  const { teamTasks, flatTasksForForm, tasksLoading, tasksError, reloadTasks, onSubmitTask, onDeleteTask } =
    useProjectTasks({ targetTeamId, solutionId, showNotification });
  const taskForm = useProjectTaskForm({
    targetTeamId, project, flatTasksForForm, showNotification, onSubmitTask, onDeleteTask,
  });
  const { selectedTask, openCreateTask, handleCreateChildTask, handleSelectTask } = taskForm;

  const currentMembers: TaskAssignee[] = useMemo(() => {
    if (canManage && selectedTeamId) {
      const teamWithMembers = teamsWithMembers.get(selectedTeamId);
      return teamWithMembers?.members?.map((m) => ({
        id: m.userId,
        fullName: m.fullName,
        email: m.email,
      })) ?? [];
    }
    if (!canManage && myTeam) {
      return myTeam.members.map((m) => ({
        id: m.userId,
        fullName: m.fullName,
        email: m.email,
      }));
    }
    return [];
  }, [canManage, selectedTeamId, teamsWithMembers, myTeam]);

  const onRemoveMember = async (teamId: string, userId: string) => {
    if (!confirm("Удалить участника из команды?")) return;
    try {
      await handleDeleteMemberFromTeam(teamId, userId);
      if (targetTeamId === teamId) await reloadTasks();
    } catch (err) {
      alert(err instanceof Error && err.message || "Не удалось удалить участника");
    }
  };

  const onEditProject = async (data: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: ProjectStatus;
  }) => {
    try {
      await handleUpdateProject(data);
      setProjectModalOpen(false);
      showNotification("Проект успешно обновлён", "success");
    } catch (err) {
      showNotification(err instanceof Error && err.message || "Не удалось обновить проект", "error");
    }
  };

  const onDeleteProject = async () => {
    if (!confirm("Вы уверены, что хотите удалить этот проект?")) {
      return;
    }

    setDeletingProject(true);
    try {
      await handleDeleteProject();
      showNotification("Проект успешно удалён", "success");
      navigate(`/classes/${classId}`);
    } catch (err) {
      showNotification(err instanceof Error && err.message || "Не удалось удалить проект", "error");
    } finally {
      setDeletingProject(false);
    }
  };

  if (!user || !project || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Загрузка данных проекта...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <HeaderClasses
        fullName={user.fullName}
        systemRole={isAdmin ? "Admin" : "User"}
        showClassAction={false}
      />

      <main className="px-6 mx-10 mt-8 mb-10 space-y-8">
        {/* Навигация назад к классу */}
        <div className="mb-2">
          <button
            onClick={() => navigate(`/classes/${classId}`)}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            ← Назад к классу
          </button>
        </div>

        {canManage && (
          <ProjectInfoCard project={project} onEdit={() => setProjectModalOpen(true)}
            onDelete={isAdmin ? onDeleteProject : undefined} deleting={deletingProject} />
        )}

        {/* Для студента: проект + моя команда в одной строке и диаграмма задач */}
        {!canManage && (
          <section>
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-stretch mb-8">
              <ProjectInfoCard project={project} />
              <MyTeamCard team={myTeam} />
            </div>

            <div className="mt-2 grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
              <GanttChart
                tasks={teamTasks}
                loading={tasksLoading}
                error={tasksError}
                onReload={reloadTasks}
                title="Диаграмма задач команды"
                placeholder="У вашей команды пока нет задач."
                onCreateTask={openCreateTask}
                onSelectTask={handleSelectTask}
                onCreateChild={handleCreateChildTask}
                projectStartDate={project.startDate}
                projectEndDate={project.endDate}
                selectedTaskId={selectedTask?.id}
              />

              {/* Правая панель информации и формы задачи */}
              <ProjectTaskPanel form={taskForm} currentMembers={currentMembers} />
            </div>
          </section>
        )}

        {/* Диаграмма задач для админа/учителя */}
        {canManage && (
          <section className="space-y-4 mt-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-2xl font-semibold text-gray-900">Диаграмма задач</h3>
                <p className="text-sm text-gray-500">
                  Выберите команду, чтобы посмотреть её задачи.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={selectedTeamId ?? ""}
                  onChange={(e) => setSelectedTeamId(e.target.value || null)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm min-w-[200px]"
                  disabled={teams.length === 0}
                >
                  <option value="">Выберите команду</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {teams.length === 0 ? (
              <p className="text-gray-500 text-sm">Сначала создайте команду, чтобы видеть задачи.</p>
            ) : (
              <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
                <GanttChart
                  tasks={teamTasks}
                  loading={tasksLoading}
                  error={tasksError}
                  onReload={undefined}
                  title={
                    teamNameForChart
                      ? `Задачи команды «${teamNameForChart}»`
                      : "Диаграмма задач команды"
                  }
                  placeholder="Для выбранной команды пока нет задач."
                  onCreateTask={openCreateTask}
                  onSelectTask={handleSelectTask}
                  onCreateChild={handleCreateChildTask}
                  projectStartDate={project.startDate}
                  projectEndDate={project.endDate}
                  selectedTaskId={selectedTask?.id}
                />

                {/* Правая панель информации и формы задачи */}
                <ProjectTaskPanel form={taskForm} currentMembers={currentMembers} managed />
              </div>
            )}
          </section>
        )}

        {canManage && (
          <ProjectTeamsPanel teams={teams} teamsWithMembers={teamsWithMembers}
            classMembers={classMembers} management={teamManagement} onRemoveMember={onRemoveMember} />
        )}
      </main>

      {/* Модальное окно редактирования проекта */}
      {canManage && (
        <ProjectModal
          isOpen={projectModalOpen}
          onClose={() => setProjectModalOpen(false)}
          mode="edit"
          classId={classId!}
          initialProject={project}
          onSubmit={onEditProject}
        />
      )}
    </div>
  );
}
