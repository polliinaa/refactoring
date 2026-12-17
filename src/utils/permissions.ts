/**
 * Утилиты для проверки прав доступа
 */

import type { CurrentUser } from "../types";
import { USER_ROLES } from "../constants";
//import type { ClassRole } from "../types";
import type { ClassMember } from "../api/classes";
import { CLASS_ROLES } from "../constants";

/**
 * Проверяет, является ли пользователь системным админом
 */
export function isSystemAdmin(user: CurrentUser | null): boolean {
  return user?.role === USER_ROLES.ADMIN;
}

/**
 * Проверяет, является ли пользователь учителем в классе
 */
export function isTeacherInClass(
  userEmail: string,
  members: ClassMember[]
): boolean {
  return members.some(
    (m) => m.email === userEmail && m.roleInClass === CLASS_ROLES.TEACHER
  );
}

/**
 * Проверяет, может ли пользователь управлять классом/проектом
 * (системный админ или учитель в классе)
 */
export function canManageClass(
  user: CurrentUser | null,
  members: ClassMember[]
): boolean {
  if (!user) return false;
  return isSystemAdmin(user) || isTeacherInClass(user.email, members);
}

