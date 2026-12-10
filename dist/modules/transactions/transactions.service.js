"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const library_1 = require("@prisma/client/runtime/library");
const response_helper_1 = require("../../common/dto/response.helper");
const inventory_batches_service_1 = require("../inventory-batches/inventory-batches.service");
let TransactionsService = class TransactionsService {
    prisma;
    inventoryBatches;
    constructor(prisma, inventoryBatches) {
        this.prisma = prisma;
        this.inventoryBatches = inventoryBatches;
    }
    async create(dto, id) {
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
                    throw new common_1.BadRequestException('User tidak ditemukan');
                }
                const activeShift = user.shifts[0];
                if (!activeShift) {
                    throw new common_1.ConflictException('Tidak ada shift aktif');
                }
                const transactionCode = `TRX-${Date.now()}`;
                const itemsPayload = [];
                let subtotal = new library_1.Decimal(0);
                for (const item of dto.items) {
                    const product = await tx.product.findUnique({
                        where: { id: item.productId },
                    });
                    if (!product || !product.isActive) {
                        throw new common_1.BadRequestException(`Product ${item.productId} tidak tersedia`);
                    }
                    let unitPrice = product.basePrice;
                    if (item.variantId) {
                        const variant = await tx.productVariant.findUnique({
                            where: { id: item.variantId },
                        });
                        if (!variant || !variant.isActive) {
                            throw new common_1.BadRequestException(`Variant ${item.variantId} tidak tersedia`);
                        }
                        unitPrice = unitPrice.plus(variant.priceAdjustment);
                    }
                    const qty = new library_1.Decimal(item.quantity);
                    const price = new library_1.Decimal(unitPrice);
                    const discount = new library_1.Decimal(item.discountAmount ?? 0);
                    const itemSubtotal = price.mul(qty).minus(discount);
                    if (itemSubtotal.lessThan(0)) {
                        throw new common_1.BadRequestException('Subtotal item tidak valid');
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
                const taxRate = new library_1.Decimal(dto.taxRate ?? 0);
                const taxAmount = subtotal.mul(taxRate);
                const totalAmount = subtotal.plus(taxAmount);
                const transaction = await tx.transaction.create({
                    data: {
                        code: transactionCode,
                        storeId: user.storeId,
                        shiftId: activeShift.id,
                        userId: user.id,
                        customerId: dto.customerId ?? null,
                        subtotal,
                        discountAmount: new library_1.Decimal(0),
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
                        storeId: user.storeId,
                        productId: item.productId,
                        quantity: item.quantity,
                        transactionItemId: item.id,
                    });
                }
                return transaction;
            }
            catch (err) {
                console.error('PRISMA ERROR RAW: ', err);
                console.error('PRISMA ERROR MESSAGE: ', err?.message);
                console.error('PRISMA ERROR META: ', err?.meta);
                throw err;
            }
        });
    }
    async getTransactionAccess(userId) {
        const parsedUserId = Number(userId);
        if (!Number.isSafeInteger(parsedUserId) || parsedUserId <= 0) {
            throw new common_1.BadRequestException('User ID tidak valid');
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
            throw new common_1.ForbiddenException('Akses user tidak tersedia');
        }
        const permissions = user.role.permissions;
        const isSuperAdmin = permissions?.all === true;
        if (!isSuperAdmin && user.storeId === null) {
            throw new common_1.ForbiddenException('User belum terhubung dengan toko');
        }
        return {
            userId: user.id,
            storeId: user.storeId,
            isSuperAdmin,
        };
    }
    async findAll(query, userId) {
        const access = await this.getTransactionAccess(userId);
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (!access.isSuperAdmin) {
            where.storeId = access.storeId;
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
                }
                else {
                    where.transactionDate.lte = to;
                }
            }
            if (where.transactionDate.gte &&
                where.transactionDate.lt &&
                where.transactionDate.gte >= where.transactionDate.lt) {
                throw new common_1.BadRequestException('Rentang tanggal transaksi tidak valid');
            }
            if (where.transactionDate.gte &&
                where.transactionDate.lte &&
                where.transactionDate.gte > where.transactionDate.lte) {
                throw new common_1.BadRequestException('Rentang tanggal transaksi tidak valid');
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
        return (0, response_helper_1.createResponse)({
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
    async findOne(id, userId) {
        const access = await this.getTransactionAccess(userId);
        const where = {
            id,
        };
        if (!access.isSuperAdmin) {
            where.storeId = access.storeId;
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
            throw new common_1.NotFoundException('Transaksi tidak ditemukan');
        }
        return (0, response_helper_1.createResponse)(transaction);
    }
    update(id, updateTransactionDto) {
        return `This action updates a #${id} transaction`;
    }
    remove(id) {
        return `This action removes a #${id} transaction`;
    }
};
exports.TransactionsService = TransactionsService;
exports.TransactionsService = TransactionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        inventory_batches_service_1.InventoryBatchesService])
], TransactionsService);
//# sourceMappingURL=transactions.service.js.map