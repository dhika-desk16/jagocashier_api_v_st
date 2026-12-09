import { ShiftsService } from './shifts.service';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import { AuthUserInterface } from '../interfaces/auth-user.interface';
import { CloseShiftDto } from './dto/close-shift.dto';
export declare class ShiftsController {
    private readonly shiftsService;
    constructor(shiftsService: ShiftsService);
    create(createShiftDto: CreateShiftDto, req: Request & {
        user: AuthUserInterface;
    }): Promise<{
        message: string;
        data: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            storeId: number;
            openingCash: import("generated/prisma/runtime/library").Decimal;
            closingCash: import("generated/prisma/runtime/library").Decimal | null;
            expectedCash: import("generated/prisma/runtime/library").Decimal | null;
            variance: import("generated/prisma/runtime/library").Decimal | null;
            userId: number;
            openedAt: Date;
            closedAt: Date | null;
            status: string;
            notes: string | null;
        };
    }>;
    closeShift(id: number, closeShiftDto: CloseShiftDto, req: Request & {
        user: AuthUserInterface;
    }): Promise<{
        message: string;
        data: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            storeId: number;
            openingCash: import("generated/prisma/runtime/library").Decimal;
            closingCash: import("generated/prisma/runtime/library").Decimal | null;
            expectedCash: import("generated/prisma/runtime/library").Decimal | null;
            variance: import("generated/prisma/runtime/library").Decimal | null;
            userId: number;
            openedAt: Date;
            closedAt: Date | null;
            status: string;
            notes: string | null;
        };
    }>;
    findAll(): import("generated/prisma").Prisma.PrismaPromise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        storeId: number;
        openingCash: import("generated/prisma/runtime/library").Decimal;
        closingCash: import("generated/prisma/runtime/library").Decimal | null;
        expectedCash: import("generated/prisma/runtime/library").Decimal | null;
        variance: import("generated/prisma/runtime/library").Decimal | null;
        userId: number;
        openedAt: Date;
        closedAt: Date | null;
        status: string;
        notes: string | null;
    }[]>;
    getCurrentShift(req: Request & {
        user: AuthUserInterface;
    }): import("generated/prisma").Prisma.Prisma__ShiftClient<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        storeId: number;
        openingCash: import("generated/prisma/runtime/library").Decimal;
        closingCash: import("generated/prisma/runtime/library").Decimal | null;
        expectedCash: import("generated/prisma/runtime/library").Decimal | null;
        variance: import("generated/prisma/runtime/library").Decimal | null;
        userId: number;
        openedAt: Date;
        closedAt: Date | null;
        status: string;
        notes: string | null;
    } | null, null, import("generated/prisma/runtime/library").DefaultArgs, import("generated/prisma").Prisma.PrismaClientOptions>;
    findOne(id: string, req: Request & {
        user: AuthUserInterface;
    }): import("generated/prisma").Prisma.Prisma__ShiftClient<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        storeId: number;
        openingCash: import("generated/prisma/runtime/library").Decimal;
        closingCash: import("generated/prisma/runtime/library").Decimal | null;
        expectedCash: import("generated/prisma/runtime/library").Decimal | null;
        variance: import("generated/prisma/runtime/library").Decimal | null;
        userId: number;
        openedAt: Date;
        closedAt: Date | null;
        status: string;
        notes: string | null;
    } | null, null, import("generated/prisma/runtime/library").DefaultArgs, import("generated/prisma").Prisma.PrismaClientOptions>;
    update(id: string, updateShiftDto: UpdateShiftDto): string;
    remove(id: string): string;
}
