import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { TransactionQueryDto } from './dto/transaction-query.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';
import { TransactionItemPayload } from '../interfaces/TransactionItemPayload.interface';
import { createResponse } from 'src/common/dto/response.helper';
import { InventoryBatchesService } from '../inventory-batches/inventory-batches.service';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryBatches: InventoryBatchesService,
  ) {}
  async create(dto: CreateTransactionDto, id: number) {
    return this.prisma.$transaction(async (tx) => {
      try {
        const user = await tx.user.findUnique({
          where: { id },
          include: {
            store: true,
            shifts: {
              where: {
                status: 'OPEN',
              },
              orderBy: {
                openedAt: 'desc',
              },
              take: 1,
            },
          },
        });

        if (!user) {
          throw new BadRequestException('User tidak ditemukan');
        }

        const activeShift = user.shifts[0];

        if (!activeShift) {
          throw new ConflictException('Tidak ada shift aktif');
        }

        const transactionCode = `TRX-${Date.now()}`;

        const itemsPayload: TransactionItemPayload[] = [];

        let subtotal = new Decimal(0);

        for (const item of dto.items) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (!product || !product.isActive) {
            throw new BadRequestException(
              `Product ${item.productId} tidak tersedia`,
            );
          }

          let unitPrice = product.basePrice;

          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
            });

            if (!variant || !variant.isActive) {
              throw new BadRequestException(
                `Variant ${item.variantId} tidak tersedia`,
              );
            }

            unitPrice = unitPrice.plus(variant.priceAdjustment);
          }

          const qty = new Decimal(item.quantity);
          const price = new Decimal(unitPrice);
          const discount = new Decimal(item.discountAmount ?? 0);

          const itemSubtotal = price.mul(qty).minus(discount);

          if (itemSubtotal.lessThan(0)) {
            throw new BadRequestException('Subtotal item tidak valid');
          }

          subtotal = subtotal.plus(itemSubtotal);

          itemsPayload.push({
            productId: item.productId,
            variantId: item.variantId ?? null,
            quantity: item.quantity,
            unitPrice: price,
            discountAmount: discount,
            subtotal: itemSubtotal,
            notes: item.notes,
          });
        }

        const taxRate = new Decimal(dto.taxRate ?? 0);
        const taxAmount = subtotal.mul(taxRate);
        const totalAmount = subtotal.plus(taxAmount);

        const transaction = await tx.transaction.create({
          data: {
            code: transactionCode,

            storeId: user.storeId!,
            shiftId: activeShift.id,
            userId: user.id,

            customerId: dto.customerId ?? null,

            subtotal,
            discountAmount: new Decimal(0),
            taxAmount,
            totalAmount,

            status: 'PENDING',
            transactionDate: new Date(),

            items: {
              create: itemsPayload.map((item) => ({
                ...item,
              })),
            },
          },
          include: {
            items: true,
          },
        });

        for (const item of transaction.items) {
          await this.inventoryBatches.consume(tx, {
            storeId: user.storeId!,
            productId: item.productId,
            quantity: item.quantity,
            transactionItemId: item.id,
          });
        }

        return transaction;
      } catch (err: any) {
        console.error('PRISMA ERROR RAW: ', err);
        console.error('PRISMA ERROR MESSAGE: ', err?.message);
        console.error('PRISMA ERROR META: ', err?.meta);
        throw err;
      }
    });
  }

  private async getTransactionAccess(userId: string) {
    const parsedUserId = Number(userId);

    if (!Number.isSafeInteger(parsedUserId) || parsedUserId <= 0) {
      throw new BadRequestException('User ID tidak valid');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: parsedUserId },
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

  async findAll(query: TransactionQueryDto, userId: string) {
    const access = await this.getTransactionAccess(userId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (!access.isSuperAdmin) {
      where.storeId = access.storeId!;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.fromDate || query.toDate) {
      where.transactionDate = {};

      if (query.fromDate) {
        const from = new Date(query.fromDate);

        if (/^\d{4}-\d{2}-\d{2}$/.test(query.fromDate)) {
          from.setUTCHours(0, 0, 0, 0);
        }

        where.transactionDate.gte = from;
      }

      if (query.toDate) {
        const to = new Date(query.toDate);

        if (/^\d{4}-\d{2}-\d{2}$/.test(query.toDate)) {
          to.setUTCHours(0, 0, 0, 0);
          to.setUTCDate(to.getUTCDate() + 1);
          where.transactionDate.lt = to;
        } else {
          where.transactionDate.lte = to;
        }
      }

      if (
        where.transactionDate.gte &&
        where.transactionDate.lt &&
        where.transactionDate.gte >= where.transactionDate.lt
      ) {
        throw new BadRequestException('Rentang tanggal transaksi tidak valid');
      }

      if (
        where.transactionDate.gte &&
        where.transactionDate.lte &&
        where.transactionDate.gte > where.transactionDate.lte
      ) {
        throw new BadRequestException('Rentang tanggal transaksi tidak valid');
      }
    }

    if (query.search?.trim()) {
      const search = query.search.trim();

      where.OR = [
        {
          code: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          customer: {
            is: {
              fullName: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          user: {
            fullName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
      ];
    }

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ transactionDate: 'desc' }, { id: 'desc' }],
        include: {
          customer: {
            select: {
              id: true,
              code: true,
              fullName: true,
              phone: true,
            },
          },
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
            },
          },
          shift: {
            select: {
              id: true,
              status: true,
              openedAt: true,
              closedAt: true,
            },
          },
          _count: {
            select: {
              items: true,
              payments: true,
            },
          },
        },
      }),

      this.prisma.transaction.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return createResponse({
      data: transactions,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  }

  async findOne(id: string, userId: string) {
    const access = await this.getTransactionAccess(userId);

    const where: any = {
      id,
    };

    if (!access.isSuperAdmin) {
      where.storeId = access.storeId!;
    }

    const transaction = await this.prisma.transaction.findFirst({
      where,
      include: {
        store: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        customer: {
          select: {
            id: true,
            code: true,
            fullName: true,
            phone: true,
            email: true,
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
          },
        },
        shift: {
          select: {
            id: true,
            status: true,
            openingCash: true,
            closingCash: true,
            openedAt: true,
            closedAt: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
              },
            },
            variant: {
              select: {
                id: true,
                name: true,
                type: true,
                sku: true,
                priceAdjustment: true,
              },
            },
          },
        },
        payments: {
          include: {
            paymentMethod: {
              select: {
                id: true,
                name: true,
                type: true,
              },
            },
          },
          orderBy: {
            paymentDate: 'asc',
          },
        },
        receivable: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaksi tidak ditemukan');
    }

    return createResponse(transaction);
  }

  update(id: string, updateTransactionDto: UpdateTransactionDto) {
    return `This action updates a #${id} transaction`;
  }

  remove(id: string) {
    return `This action removes a #${id} transaction`;
  }
}
