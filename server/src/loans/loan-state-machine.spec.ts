import { ConflictException } from '@nestjs/common';
import { LoanStatus } from '../database/enums/domain.enums.js';
import {
  assertValidTransition,
  computeDisplayStatus,
  validateSettlementTerms,
} from './loan-state-machine.js';

describe('loan-state-machine (Module M7)', () => {
  it('permits valid lifecycle transitions and rejects illegal jumps with 409 Conflict', () => {
    expect(() => assertValidTransition(LoanStatus.REQUESTED, 'accept')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.REQUESTED, 'reject')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.REQUESTED, 'cancel')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.ACCEPTED, 'dispatch')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.ACCEPTED, 'cancel')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.IN_TRANSIT, 'receive')).not.toThrow();
    expect(() => assertValidTransition(LoanStatus.OUTSTANDING, 'settle')).not.toThrow();

    expect(() => assertValidTransition(LoanStatus.REQUESTED, 'settle')).toThrow(ConflictException);
    expect(() => assertValidTransition(LoanStatus.REQUESTED, 'dispatch')).toThrow(
      ConflictException,
    );
    expect(() => assertValidTransition(LoanStatus.IN_TRANSIT, 'cancel')).toThrow(ConflictException);
    expect(() => assertValidTransition(LoanStatus.SETTLED, 'accept')).toThrow(ConflictException);
  });

  it('enforces settlement quantity and newer-expiry rules', () => {
    expect(
      validateSettlementTerms({
        borrowedUnits: 4,
        sourceExpiryDate: '2027-06-01',
        unitsReturned: 4,
        replacementExpiry: '2027-12-01',
      }),
    ).toEqual({ valid: true });

    const shortQty = validateSettlementTerms({
      borrowedUnits: 4,
      sourceExpiryDate: '2027-06-01',
      unitsReturned: 3,
      replacementExpiry: '2027-12-01',
    });
    expect(shortQty.valid).toBe(false);

    const olderLot = validateSettlementTerms({
      borrowedUnits: 4,
      sourceExpiryDate: '2027-06-01',
      unitsReturned: 4,
      replacementExpiry: '2027-05-30',
    });
    expect(olderLot.valid).toBe(false);
  });

  it('computes OVERDUE displayStatus only for OUTSTANDING loans past dueDate', () => {
    const past = new Date('2026-01-01T00:00:00.000Z');
    const future = new Date('2028-01-01T00:00:00.000Z');
    const now = new Date('2026-12-01T00:00:00.000Z');

    expect(computeDisplayStatus(LoanStatus.OUTSTANDING, past, now)).toEqual({
      isOverdue: true,
      displayStatus: 'OVERDUE',
    });
    expect(computeDisplayStatus(LoanStatus.OUTSTANDING, future, now)).toEqual({
      isOverdue: false,
      displayStatus: LoanStatus.OUTSTANDING,
    });
    expect(computeDisplayStatus(LoanStatus.SETTLED, past, now)).toEqual({
      isOverdue: false,
      displayStatus: LoanStatus.SETTLED,
    });
  });
});
