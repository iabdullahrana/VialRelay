import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import type { Hospital } from '../database/entities/hospital.entity.js';
import { HospitalsService } from './hospitals.service.js';

describe('HospitalsService (Module M5)', () => {
  const createSampleHospital = () =>
    ({
      id: 'hosp-1',
      name: 'Mayo Teaching Hospital',
      licenseNo: 'PK-PB-LHR-001',
      city: 'Lahore',
      address: 'Hospital Road',
      lat: 31.57,
      lng: 74.31,
      phone: '+92-42-99211101',
      isActive: true,
    }) as Hospital;

  it('rejects duplicate licenseNo with ConflictException on create', async () => {
    const hospitalRepo = {
      findOne: vi.fn().mockResolvedValue(createSampleHospital()),
    } as unknown as Repository<Hospital>;
    const loanRepo = {} as Repository<EmergencyLoan>;
    const service = new HospitalsService(hospitalRepo, loanRepo);

    await expect(
      service.create({
        name: 'Duplicate',
        licenseNo: 'PK-PB-LHR-001',
        city: 'Lahore',
        address: 'Road',
        lat: 31.5,
        lng: 74.3,
        phone: '+92-42-000',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks soft-deleting a hospital with open emergency loans (409 Conflict)', async () => {
    const saveMock = vi.fn();
    const hospitalRepo = {
      findOne: vi.fn().mockResolvedValue(createSampleHospital()),
      save: saveMock,
    } as unknown as Repository<Hospital>;
    const loanRepo = {
      count: vi.fn().mockResolvedValue(2),
    } as unknown as Repository<EmergencyLoan>;
    const service = new HospitalsService(hospitalRepo, loanRepo);

    await expect(service.remove('hosp-1')).rejects.toThrow(ConflictException);
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('soft-deletes a hospital cleanly when no open loans exist', async () => {
    const saveMock = vi.fn().mockImplementation(async (h: Hospital) => h);
    const hospitalRepo = {
      findOne: vi.fn().mockResolvedValue(createSampleHospital()),
      save: saveMock,
    } as unknown as Repository<Hospital>;
    const loanRepo = {
      count: vi.fn().mockResolvedValue(0),
    } as unknown as Repository<EmergencyLoan>;
    const service = new HospitalsService(hospitalRepo, loanRepo);

    const result = await service.remove('hosp-1');
    expect(result.isActive).toBe(false);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException when hospital does not exist', async () => {
    const hospitalRepo = {
      findOne: vi.fn().mockResolvedValue(null),
    } as unknown as Repository<Hospital>;
    const loanRepo = {} as Repository<EmergencyLoan>;
    const service = new HospitalsService(hospitalRepo, loanRepo);

    await expect(service.findOne('missing-id')).rejects.toThrow(NotFoundException);
  });
});
