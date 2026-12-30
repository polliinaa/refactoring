import { TASK_TYPE } from "../constants";

export type TaskTypeCode = (typeof TASK_TYPE)[keyof typeof TASK_TYPE];

/** Rules for each task type. Codes remain compatible with the API. */
export class TaskTypePolicy {
  readonly code: TaskTypeCode;
  readonly label: string;
  readonly allowedParentTypes: readonly TaskTypeCode[];
  readonly childType: TaskTypeCode | null;

  private constructor(
    code: TaskTypeCode,
    label: string,
    allowedParentTypes: readonly TaskTypeCode[],
    childType: TaskTypeCode | null,
  ) {
    this.code = code;
    this.label = label;
    this.allowedParentTypes = allowedParentTypes;
    this.childType = childType;
  }

  static readonly RESULT = new TaskTypePolicy(TASK_TYPE.RESULT, "Результат", [], TASK_TYPE.TASK);
  static readonly TASK = new TaskTypePolicy(TASK_TYPE.TASK, "Задача", [TASK_TYPE.RESULT], TASK_TYPE.SUBTASK);
  static readonly SUBTASK = new TaskTypePolicy(TASK_TYPE.SUBTASK, "Подзадача", [TASK_TYPE.TASK], null);

  static readonly values: readonly TaskTypePolicy[] = [
    TaskTypePolicy.RESULT, TaskTypePolicy.TASK, TaskTypePolicy.SUBTASK,
  ];

  static fromCode(code: TaskTypeCode): TaskTypePolicy {
    const policy = TaskTypePolicy.values.find((item) => item.code === code);
    if (!policy) throw new RangeError(`Unknown task type: ${code}`);
    return policy;
  }

  get requiresParent(): boolean {
    return this.allowedParentTypes.length > 0;
  }

  get canHaveChildren(): boolean {
    return this.childType !== null;
  }

  canHaveParent(parentType: TaskTypeCode): boolean {
    return this.allowedParentTypes.includes(parentType);
  }
}
