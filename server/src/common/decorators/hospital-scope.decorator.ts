import { SetMetadata } from '@nestjs/common';

export type HospitalScopeSource = 'params' | 'body' | 'query';

export interface HospitalScopeOptions {
  source?: HospitalScopeSource;
  field?: string;
}

export const HOSPITAL_SCOPE_KEY = 'hospitalScope';

/**
 * Declares which request location holds the target `hospitalId` so
 * `HospitalScopeGuard` can enforce tenant isolation for PHARMACIST users.
 */
export const HospitalScope = (options: HospitalScopeOptions = {}) =>
  SetMetadata(HOSPITAL_SCOPE_KEY, {
    source: options.source ?? 'params',
    field: options.field ?? 'hospitalId',
  });
