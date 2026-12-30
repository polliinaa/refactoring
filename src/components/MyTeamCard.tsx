import type { TeamWithMembers } from "../api/teams";

export default function MyTeamCard({ team }: { team: TeamWithMembers | null }) {
  return (
    <section>
      {team ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-5 flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-lg font-semibold text-gray-900">{team.name}</h4>
              <p className="text-xs text-gray-500 mt-1">Ваша текущая команда в этом проекте</p>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-gray-100 text-gray-600">Участников: {team.members.length}</span>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Участники команды</p>
            {team.members.length === 0 ? <p className="text-sm text-gray-500">В команде пока нет участников.</p> : (
              <div className="space-y-2">
                {team.members.map((member, index) => (
                  <div key={member.userId || `my-team-member-${index}`} className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{member.fullName}</p>
                      <p className="text-xs text-gray-500">{member.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : <p className="text-gray-500 text-sm">Вы не состоите ни в одной команде этого проекта.</p>}
    </section>
  );
}
