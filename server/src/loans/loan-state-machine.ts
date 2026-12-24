import { ConflictException } from '@nestjs/common';
import { LoanStatus } from '../database/enums/domain.enums.js';

export type LoanTransitionAction =
  'accept' | 'reject' | 'dispatch' | 'receive' | 'settle' | 'cancel';

export const ALLOWED_TRANSITIONS: Record<LoanTransitionAction, readonly LoanStatus[]> = {
  accept: [LoanStatus.REQUESTED],
  reject: [LoanStatus.REQUESTED],
  dispatch: [LoanStatus.ACCEPTED],
  receive: [LoanStatus.IN_TRANSIT],
  settle: [LoanStatus.OUTSTANDING],
  cancel: [LoanStatus.REQUESTED, LoanStatus.ACCEPTED],
};

export function assertValidTransition(
  currentStatus: LoanStatus,
  action: LoanTransitionAction,
): void {
  const allowed = ALLOWED_TRANSITIONS[action];
  if (!allowed.includes(currentStatus)) {
    throw new ConflictException(
      `Cannot ${action} a loan in status ${currentStatus} (allowed: ${allowed.join(', ')})`,
    );
  }
}

export function validateSettlementTerms(params: {
  borrowedUnits: number;
  sourceExpiryDate: string;
  unitsReturned: number;
  replacementExpiry: string;
}): { valid: true } | { valid: false; reason: string } {
  if (params.unitsReturned < params.borrowedUnits) {
    return {
      valid: false,
      reason: `Replacement units (${params.unitsReturned}) must be at least the borrowed quantity (${params.borrowedUnits})`,
    };
  }

  const sourceDate = params.sourceExpiryDate.slice(0, 10);
  const replacementDate = params.replacementExpiry.slice(0, 10);
  if (replacementDate <= sourceDate) {
    return {
      valid: false,
      reason: `Replacement lot expiry (${replacementDate}) must be later than the borrowed lot expiry (${sourceDate})`,
    };
  }

  return { valid: true };
}

export function computeDisplayStatus(
  status: LoanStatus,
  dueDate: Date,
  now: Date = new Date(),
): { isOverdue: boolean; displayStatus: LoanStatus | 'OVERDUE' } {
  const isOverdue = status === LoanStatus.OUTSTANDING && dueDate.getTime() < now.getTime();
  return {
    isOverdue,
    displayStatus: isOverdue ? 'OVERDUE' : status,
  };
}
