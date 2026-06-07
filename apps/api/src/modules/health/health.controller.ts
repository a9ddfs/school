import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { HealthService } from './health.service.js';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(HealthService) private readonly healthService: HealthService,
  ) {}

  @Get()
  @ApiOkResponse({
    description:
      'Returns public health status. Production responses are intentionally minimal.',
  })
  getHealth() {
    return this.healthService.getHealth();
  }

  @Get('database')
  @ApiOkResponse({
    description:
      'Returns database health. Production responses omit question-bank statistics.',
  })
  getDatabaseHealth() {
    return this.healthService.getDatabaseHealth();
  }

  @Get('redis')
  @ApiOkResponse({
    description:
      'Returns Redis health. Production responses omit the raw ping response.',
  })
  getRedisHealth() {
    return this.healthService.getRedisHealth();
  }

  @Get('realtime')
  @ApiOkResponse({
    description:
      'Returns realtime health. Production responses omit adapter internals.',
  })
  getRealtimeHealth() {
    return this.healthService.getRealtimeHealth();
  }
}
