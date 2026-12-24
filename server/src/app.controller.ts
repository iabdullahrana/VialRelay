import { Controller, Get } from '@nestjs/common';
import { AppService, type HealthResponse } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';

@Controller('health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHealth(): HealthResponse {
    return this.appService.getHealth();
  }
}
