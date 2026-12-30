import Button from "./Button";
import Input from "./Input";
import { CLASS_ROLES } from "../constants";
import type { Team, TeamWithMembers } from "../api/teams";
import type { ClassMember } from "../api/classes";
import type { useTeamManagement } from "../hooks/useTeamManagement";

type Props = {
  teams: Team[];
  teamsWithMembers: Map<string, TeamWithMembers>;
  classMembers: ClassMember[];
  management: ReturnType<typeof useTeamManagement>;
  onRemoveMember: (teamId: string, userId: string) => void;
};

export default function ProjectTeamsPanel({ teams, teamsWithMembers, classMembers, management, onRemoveMember }: Props) {
  const {
    newTeamName, setNewTeamName, creatingTeam, selectedTeamForMember,
    setSelectedTeamForMember, selectedMemberEmail, setSelectedMemberEmail, onCreateTeam, onAddMember,
  } = management;
  return (<section className="mt-8">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-2xl font-semibold text-gray-900">Команды проекта</h3>
      <div className="flex gap-3">
        <Input
          type="text"
          placeholder="Название команды"
          value={newTeamName}
          onChange={(e) => setNewTeamName(e.target.value)}
          className="max-w-xs"
        />
        <Button
          type="button"
          className="w-auto px-6 py-2 text-sm"
          disabled={creatingTeam || !newTeamName.trim()}
          onClick={onCreateTeam}
        >
          {creatingTeam ? "Создание..." : "Создать команду"}
        </Button>
      </div>
    </div>

    {teams.length === 0 ? (
      <p className="text-gray-500 text-sm">В этом проекте пока нет команд.</p>
    ) : (
      <div className="space-y-4">
        {teams.map((team) => (
          <div
            key={team.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900">{team.name}</h4>
              <button
                type="button"
                onClick={() =>
                  setSelectedTeamForMember(
                    selectedTeamForMember === team.id ? null : team.id
                  )
                }
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                {selectedTeamForMember === team.id ? "Отмена" : "Добавить участника"}
              </button>
            </div>

            {selectedTeamForMember === team.id && (
              <div className="mb-4 p-4 bg-gray-50 rounded-lg flex gap-3">
                <select
                  value={selectedMemberEmail}
                  onChange={(e) => setSelectedMemberEmail(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Выберите участника</option>
                  {classMembers
                    .filter((m) => m.roleInClass === CLASS_ROLES.STUDENT)
                    .map((m) => (
                      <option key={m.id || m.email} value={m.email}>
                        {m.fullName} ({m.email})
                      </option>
                    ))}
                </select>
                <Button
                  type="button"
                  className="w-auto px-4 py-2 text-sm"
                  disabled={!selectedMemberEmail}
                  onClick={onAddMember}
                >
                  Добавить
                </Button>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Участники команды:</p>
              {(() => {
                const teamWithMembers = teamsWithMembers.get(team.id);
                const members = teamWithMembers?.members ?? [];
                return members.length === 0 ? (
                  <p className="text-sm text-gray-500">В команде пока нет участников.</p>
                ) : (
                  <div className="space-y-2">
                    {members.map((member, index) => (
                      <div
                        key={member.userId || `member-${index}`}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {member.fullName}
                          </p>
                          <p className="text-xs text-gray-500">{member.email}</p>
                        </div>
                        {member.userId && (
                          <button
                            type="button"
                            className="text-xs px-3 py-1 rounded-full bg-red-50 text-red-500 hover:bg-red-100"
                            onClick={() => onRemoveMember(team.id, member.userId)}
                          >
                            Удалить
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
  );
}
