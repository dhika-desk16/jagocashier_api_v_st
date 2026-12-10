import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';

import { Throttle } from '@nestjs/throttler';

import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from 'src/common/permissions/permission.guard';
import { RequirePermissions } from 'src/common/permissions/permissions.decorator';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('transactions.create')
  create(@Body() createTransactionDto: CreateTransactionDto, @Req() req) {
    return this.transactionsService.create(
      createTransactionDto,
      Number(req.user.userId),
    );
  }

  @Get()
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('transactions.read')
  findAll(@Query() query: TransactionQueryDto, @Req() req) {
    return this.transactionsService.findAll(query, req.user.userId);
  }

  @Get(':id')
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('transactions.read')
  findOne(@Param('id', new ParseUUIDPipe()) id: string, @Req() req) {
    return this.transactionsService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  @Throttle({ long: {} })
  update(
    @Param('id') id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(id, updateTransactionDto);
  }

  @Delete(':id')
  @Throttle({ long: {} })
  remove(@Param('id') id: string) {
    return this.transactionsService.remove(id);
  }
}
