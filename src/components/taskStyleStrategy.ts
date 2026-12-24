import { TASK_TYPE } from "../constants";

interface TaskStyle {
  getBarColor(): string;
  getBarRing(): string;
  getTypeTone(): string;
}

class ResultStyleStrategy implements TaskStyle {
  getBarColor() { return "bg-[#E5ACF7]"; }
  getBarRing() { return "ring-2 ring-[#C06EDB]"; }
  getTypeTone() { return "text-violet-600 border-violet-100 bg-violet-50"; }
}

class TaskStyleStrategy implements TaskStyle {
  getBarColor() { return "bg-[#ACE9F7]"; }
  getBarRing() { return "ring-2 ring-[#3BAAD1]"; }
  getTypeTone() { return "text-sky-600 border-sky-100 bg-sky-50"; }
}

class SubtaskStyleStrategy implements TaskStyle {
  getBarColor() { return "bg-[#F7DDAC]"; }
  getBarRing() { return "ring-2 ring-[#E0A44A]"; }
  getTypeTone() { return "text-amber-600 border-amber-100 bg-amber-50"; }
}

class DefaultStyleStrategy implements TaskStyle {
  getBarColor() { return "bg-gray-300"; }
  getBarRing() { return "ring-2 ring-gray-400"; }
  getTypeTone() { return "text-gray-600 border-gray-100 bg-gray-50"; }
}

const strategies: Partial<Record<number, TaskStyle>> = {
  [TASK_TYPE.RESULT]: new ResultStyleStrategy(),
  [TASK_TYPE.TASK]: new TaskStyleStrategy(),
  [TASK_TYPE.SUBTASK]: new SubtaskStyleStrategy(),
};

const defaultStrategy = new DefaultStyleStrategy();

export function getTaskStyle(type: number): TaskStyle {
  return strategies[type] ?? defaultStrategy;
}
