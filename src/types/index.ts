/**
 * Централизованные типы для всего приложения
 */

// ============================================================================
// User Types
// ============================================================================

export type UserRole = 0 | 1; // 0 - обычный пользователь, 1 - админ

export type CurrentUser = {
  fullName: string;
  email: string;
  role: UserRole;
};

// ============================================================================
// Class Types
// ============================================================================

import { CLASS_ROLES } from "../constants";
export type ClassRole = (typeof CLASS_ROLES)[keyof typeof CLASS_ROLES];

export type MembersFilter = "all" | "teachers" | "students";

// ============================================================================
// Project Types
// ============================================================================

import { PROJECT_STATUS } from "../constants";
export type ProjectStatus = (typeof PROJECT_STATUS)[keyof typeof PROJECT_STATUS];

// ============================================================================
// Common Types
// ============================================================================

export type LoadingState = {
  loading: boolean;
  error: string | null;
};

