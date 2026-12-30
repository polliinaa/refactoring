import { useState } from "react";
import type { ClassMember } from "../api/classes";
import type { NotificationType } from "../components/NotificationProvider";

type TeamManagementOptions = {
  classMembers: ClassMember[];
  handleCreateTeam: (name: string) => Promise<unknown>;
  handleAddMemberToTeam: (teamId: string, userId: string) => Promise<unknown>;
  showNotification: (message: string, type?: NotificationType) => void;
};

export function useTeamManagement({
  classMembers, handleCreateTeam, handleAddMemberToTeam, showNotification,
}: TeamManagementOptions) {
  const [newTeamName, setNewTeamName] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [selectedTeamForMember, setSelectedTeamForMember] = useState<string | null>(null);
  const [selectedMemberEmail, setSelectedMemberEmail] = useState("");

  const onCreateTeam = async () => {
    if (!newTeamName.trim()) return;

    setCreatingTeam(true);
    try {
      await handleCreateTeam(newTeamName.trim());
      setNewTeamName("");
      showNotification("Команда создана", "success");
    } catch (err) {
      showNotification(err instanceof Error && err.message || "Не удалось создать команду", "error");
    } finally {
      setCreatingTeam(false);
    }
  };

  const onAddMember = async () => {
    if (!selectedTeamForMember || !selectedMemberEmail.trim()) return;

    const member = classMembers.find((m) => m.email === selectedMemberEmail.trim());
    if (!member || !member.id) {
      showNotification("Участник с таким email не найден в классе", "error");
      return;
    }

    try {
      await handleAddMemberToTeam(selectedTeamForMember, member.id);
      setSelectedMemberEmail("");
      setSelectedTeamForMember(null);
      showNotification(
        "Участник добавлен в команду. Студенту нужно обновить страницу класса, чтобы увидеть проект.",
        "success"
      );
    } catch (err) {
      showNotification(err instanceof Error && err.message || "Не удалось добавить участника", "error");
    }
  };

  return {
    newTeamName, setNewTeamName, creatingTeam,
    selectedTeamForMember, setSelectedTeamForMember,
    selectedMemberEmail, setSelectedMemberEmail, onCreateTeam, onAddMember,
  };
}
