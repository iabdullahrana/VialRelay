import {
  Body,
  Controller,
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
import { CreateLoanDto, QueryLoansDto, RejectLoanDto, SettleLoanDto } from './dto/loan.dto.js';
import { LoansService } from './loans.service.js';

@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  private extractIp(req: Request): string | null {
    return req.ip ?? req.socket?.remoteAddress ?? null;
  }

  @Get()
  findAll(@Query() query: QueryLoansDto, @CurrentUser() user: AuthenticatedUser) {
    return this.loansService.findAll(query, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.loansService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateLoanDto, @CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    return this.loansService.create(dto, user, this.extractIp(req));
  }

  @Patch(':id/accept')
  accept(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.accept(id, user, this.extractIp(req));
  }

  @Patch(':id/reject')
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectLoanDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.reject(id, dto, user, this.extractIp(req));
  }

  @Patch(':id/dispatch')
  dispatch(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.dispatch(id, user, this.extractIp(req));
  }

  @Patch(':id/receive')
  receive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.receive(id, user, this.extractIp(req));
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.cancel(id, user, this.extractIp(req));
  }

  @Post(':id/settle')
  settle(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SettleLoanDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.loansService.settle(id, dto, user, this.extractIp(req));
  }
}
