import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ShiftsService } from './shifts.service';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import { AuthUserInterface } from '../interfaces/auth-user.interface';
import { CloseShiftDto } from './dto/close-shift.dto';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Post()
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard)
  create(
    @Body() createShiftDto: CreateShiftDto,
    @Req() req: Request & { user: AuthUserInterface },
  ) {
    const user = req.user;
    return this.shiftsService.create(createShiftDto, user);
  }

  @Patch(':id/close')
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard)
  closeShift(
    @Param('id') id: number,
    @Body() closeShiftDto: CloseShiftDto,
    @Req() req: Request & { user: AuthUserInterface },
  ) {
    const user = req.user;
    return this.shiftsService.closeShift(id, closeShiftDto, user);
  }

  @Get()
  @Throttle({ long: {} })
  findAll() {
    return this.shiftsService.findAll();
  }

  @Get('current')
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard)
  getCurrentShift(@Req() req: Request & { user: AuthUserInterface }) {
    return this.shiftsService.findCurrent(req.user);
  }

  @Get(':id')
  @Throttle({ long: {} })
  @UseGuards(JwtAuthGuard)
  findOne(
    @Param('id') id: string,
    @Req() req: Request & { user: AuthUserInterface },
  ) {
    const user = req.user;
    return this.shiftsService.findOne(+id, user);
  }

  @Patch(':id')
  @Throttle({ long: {} })
  update(@Param('id') id: string, @Body() updateShiftDto: UpdateShiftDto) {
    return this.shiftsService.update(+id, updateShiftDto);
  }

  @Delete(':id')
  @Throttle({ long: {} })
  remove(@Param('id') id: string) {
    return this.shiftsService.remove(+id);
  }
}
