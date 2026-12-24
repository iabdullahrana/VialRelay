import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator.js';
import { BatchesService } from './batches.service.js';
import { CreateBatchDto, UpdateBatchDto } from './dto/batch.dto.js';
import { NetworkSearchDto, QueryBatchesDto } from './dto/query-batches.dto.js';

@Controller('batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  private extractIp(req: Request): string | null {
    return req.ip ?? req.socket?.remoteAddress ?? null;
  }

  @Get()
  findAll(@Query() query: QueryBatchesDto) {
    return this.batchesService.findAll(query);
  }

  // Must remain declared before `:id` so Express does not treat "network-search" as a UUID.
  @Get('network-search')
  networkSearch(@Query() query: NetworkSearchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.batchesService.networkSearch(query, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.batchesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateBatchDto, @CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    return this.batchesService.create(dto, user, this.extractIp(req));
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBatchDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.batchesService.update(id, dto, user, this.extractIp(req));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.batchesService.remove(id, user, this.extractIp(req));
  }
}
