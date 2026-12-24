import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../database/enums/domain.enums.js';
import { CreateDrugDto, QueryDrugsDto, UpdateDrugDto } from './dto/drug.dto.js';
import { DrugsService } from './drugs.service.js';

@Controller('drugs')
export class DrugsController {
  constructor(private readonly drugsService: DrugsService) {}

  @Get()
  findAll(@Query() query: QueryDrugsDto) {
    return this.drugsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.drugsService.findOne(id);
  }

  @Roles(UserRole.NETWORK_ADMIN)
  @Post()
  create(@Body() dto: CreateDrugDto) {
    return this.drugsService.create(dto);
  }

  @Roles(UserRole.NETWORK_ADMIN)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDrugDto) {
    return this.drugsService.update(id, dto);
  }
}
