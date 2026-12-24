import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { Hospital } from '../database/entities/hospital.entity.js';
import type { User } from '../database/entities/user.entity.js';
import { UserRole } from '../database/enums/domain.enums.js';
import { UsersService } from './users.service.js';

describe('UsersService (Module M5)', () => {
  it('requires hospitalId when creating a PHARMACIST account', async () => {
    const userRepo = {
      findOne: vi.fn().mockResolvedValue(null),
    } as unknown as Repository<User>;
    const hospitalRepo = {} as Repository<Hospital>;
    const service = new UsersService(userRepo, hospitalRepo);

    await expect(
      service.create({
        fullName: 'Unassigned Pharmacist',
        email: 'unassigned@vialrelay.org',
        password: 'StrongPassword123!',
        role: UserRole.PHARMACIST,
        hospitalId: null,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate email with ConflictException', async () => {
    const userRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'u1' }),
    } as unknown as Repository<User>;
    const hospitalRepo = {} as Repository<Hospital>;
    const service = new UsersService(userRepo, hospitalRepo);

    await expect(
      service.create({
        fullName: 'Dup User',
        email: 'admin@vialrelay.org',
        password: 'StrongPassword123!',
        role: UserRole.NETWORK_ADMIN,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
