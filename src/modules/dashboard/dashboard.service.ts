import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { createResponse } from '../../common/dto/response.helper';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private getJakartaDayRange() {
    const now = new Date();

    const dateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const dateValues = Object.fromEntries(
      dateParts.map((part) => [part.type, part.value]),
    );

    const date = [dateValues.year, dateValues.month, dateValues.day].join('-');

    const start = new Date(`${date}T00:00:00+07:00`);

    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

    return {
      date,
      start,
      end,
    };
  }

  private async getAccess(userId: string) {
    const parsedUserId = Number(userId);

    if (!Number.isSafeInteger(parsedUserId) || parsedUserId <= 0) {
      throw new BadRequestException('User ID tidak valid');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: parsedUserId,
      },
      select: {
        id: true,
        storeId: true,
        isActive: true,
        role: {
          select: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new ForbiddenException('Akses user tidak tersedia');
    }

    const permissions = user.role.permissions as Record<string, unknown>;

    const isSuperAdmin = permissions?.all === true;

    if (!isSuperAdmin && user.storeId === null) {
      throw new ForbiddenException('User belum terhubung dengan toko');
    }

    return {
      userId: user.id,
      storeId: user.storeId,
      isSuperAdmin,
    };
  }

  async getSummary(userId: string) {
    const access = await this.getAccess(userId);
    const period = this.getJakartaDayRange();

    const transactionScope = access.isSuperAdmin
      ? {}
      : { storeId: access.storeId! };

    const successfulPaymentFilter = {
      status: 'SUCCESS',
      paymentDate: {
        gte: period.start,
        lt: period.end,
      },
      transaction: {
        is: transactionScope,
      },
    };

    const [paymentAggregate, transactionCount, customerRecords, productCount] =
      await Promise.all([
        this.prisma.payment.aggregate({
          where: successfulPaymentFilter,
          _sum: {
            amount: true,
          },
        }),

        this.prisma.transaction.count({
          where: {
            ...transactionScope,
            payments: {
              some: {
                status: 'SUCCESS',
                paymentDate: {
                  gte: period.start,
                  lt: period.end,
                },
              },
            },
          },
        }),

        this.prisma.transaction.findMany({
          where: {
            ...transactionScope,
            customerId: {
              not: null,
            },
            payments: {
              some: {
                status: 'SUCCESS',
                paymentDate: {
                  gte: period.start,
                  lt: period.end,
                },
              },
            },
          },
          distinct: ['customerId'],
          select: {
            customerId: true,
          },
        }),

        this.prisma.product.count({
          where: {
            isActive: true,
            inventories: {
              some: access.isSuperAdmin ? {} : { storeId: access.storeId! },
            },
          },
        }),
      ]);

    const totalSales = paymentAggregate._sum.amount ?? 0;

    return createResponse(
      {
        period: {
          date: period.date,
          timeZone: 'Asia/Jakarta',
          start: period.start.toISOString(),
          end: period.end.toISOString(),
        },
        scope: {
          type: access.isSuperAdmin ? 'ALL_STORES' : 'STORE',
          storeId: access.isSuperAdmin ? null : access.storeId,
        },
        metrics: {
          totalSales: totalSales.toString(),
          totalTransactions: transactionCount,
          totalProducts: productCount,
          totalCustomers: customerRecords.length,
        },
      },
      'Dashboard summary retrieved successfully',
    );
  }
}
