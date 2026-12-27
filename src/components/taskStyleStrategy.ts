import { TASK_TYPE } from "../constants";

interface TaskStyle {
  barColor: string;
  barRing: string;
  typeTone: string;
}

const styles: Partial<Record<number, TaskStyle>> = {
  [TASK_TYPE.RESULT]: {
    barColor: "bg-[#E5ACF7]",
    barRing: "ring-2 ring-[#C06EDB]",
    typeTone: "text-violet-600 border-violet-100 bg-violet-50",
  },
  [TASK_TYPE.TASK]: {
    barColor: "bg-[#ACE9F7]",
    barRing: "ring-2 ring-[#3BAAD1]",
    typeTone: "text-sky-600 border-sky-100 bg-sky-50",
  },
  [TASK_TYPE.SUBTASK]: {
    barColor: "bg-[#F7DDAC]",
    barRing: "ring-2 ring-[#E0A44A]",
    typeTone: "text-amber-600 border-amber-100 bg-amber-50",
  },
};

const defaultStyle: TaskStyle = {
  barColor: "bg-gray-300",
  barRing: "ring-2 ring-gray-400",
  typeTone: "text-gray-600 border-gray-100 bg-gray-50",
};

export function getTaskStyle(type: number): TaskStyle {
  return styles[type] ?? defaultStyle;
}
