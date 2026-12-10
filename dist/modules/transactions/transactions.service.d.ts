import { TransactionQueryDto } from './dto/transaction-query.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { PrismaService } from "../../prisma/prisma.service";
import { InventoryBatchesService } from '../inventory-batches/inventory-batches.service';
export declare class TransactionsService {
    private readonly prisma;
    private readonly inventoryBatches;
    constructor(prisma: PrismaService, inventoryBatches: InventoryBatchesService);
    create(dto: CreateTransactionDto, id: number): Promise<{
        items: {
            createdAt: Date;
            id: string;
            notes: string | null;
            productId: number;
            quantity: number;
            variantId: number | null;
            discountAmount: import("generated/prisma/runtime/library").Decimal;
            subtotal: import("generated/prisma/runtime/library").Decimal;
            unitPrice: import("generated/prisma/runtime/library").Decimal;
            transactionId: string;
        }[];
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: string;
        code: string;
        storeId: number;
        userId: number;
        status: string;
        customerId: string | null;
        discountAmount: import("generated/prisma/runtime/library").Decimal;
        subtotal: import("generated/prisma/runtime/library").Decimal;
        taxAmount: import("generated/prisma/runtime/library").Decimal;
        totalAmount: import("generated/prisma/runtime/library").Decimal;
        transactionDate: Date;
        shiftId: number;
    }>;
    private getTransactionAccess;
    findAll(query: TransactionQueryDto, userId: string): Promise<import("../../common/dto/response.dto").ResponseDto<{
        data: ({
            customer: {
                id: string;
                phone: string;
                code: string;
                fullName: string;
            } | null;
            user: {
                id: number;
                fullName: string;
                username: string;
            };
            shift: {
                id: number;
                openedAt: Date;
                closedAt: Date | null;
                status: string;
            };
            _count: {
                payments: number;
                items: number;
            };
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: string;
            code: string;
            storeId: number;
            userId: number;
            status: string;
            customerId: string | null;
            discountAmount: import("generated/prisma/runtime/library").Decimal;
            subtotal: import("generated/prisma/runtime/library").Decimal;
            taxAmount: import("generated/prisma/runtime/library").Decimal;
            totalAmount: import("generated/prisma/runtime/library").Decimal;
            transactionDate: Date;
            shiftId: number;
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
            hasNext: boolean;
            hasPrev: boolean;
        };
    }>>;
    findOne(id: string, userId: string): Promise<import("../../common/dto/response.dto").ResponseDto<{
        store: {
            name: string;
            id: number;
            code: string;
        };
        customer: {
            id: string;
            phone: string;
            email: string;
            code: string;
            fullName: string;
        } | null;
        user: {
            id: number;
            email: string;
            fullName: string;
            username: string;
        };
        shift: {
            id: number;
            openingCash: import("generated/prisma/runtime/library").Decimal;
            closingCash: import("generated/prisma/runtime/library").Decimal | null;
            openedAt: Date;
            closedAt: Date | null;
            status: string;
        };
        receivable: {
            createdAt: Date;
            updatedAt: Date;
            id: string;
            status: import("generated/prisma").$Enums.ReceivableStatus;
            customerId: string;
            transactionId: string;
            amountDue: import("generated/prisma/runtime/library").Decimal;
            dueDate: Date;
        } | null;
        payments: ({
            paymentMethod: {
                name: string;
                id: number;
                type: string;
            };
        } & {
            createdAt: Date;
            id: string;
            status: string;
            notes: string | null;
            paymentDate: Date;
            transactionId: string;
            paymentMethodId: number;
            amount: import("generated/prisma/runtime/library").Decimal;
            referenceNumber: string | null;
        })[];
        items: ({
            product: {
                name: string;
                id: number;
                sku: string;
            };
            variant: {
                name: string;
                id: number;
                type: string;
                sku: string;
                priceAdjustment: import("generated/prisma/runtime/library").Decimal;
            } | null;
        } & {
            createdAt: Date;
            id: string;
            notes: string | null;
            productId: number;
            quantity: number;
            variantId: number | null;
            discountAmount: import("generated/prisma/runtime/library").Decimal;
            subtotal: import("generated/prisma/runtime/library").Decimal;
            unitPrice: import("generated/prisma/runtime/library").Decimal;
            transactionId: string;
        })[];
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: string;
        code: string;
        storeId: number;
        userId: number;
        status: string;
        customerId: string | null;
        discountAmount: import("generated/prisma/runtime/library").Decimal;
        subtotal: import("generated/prisma/runtime/library").Decimal;
        taxAmount: import("generated/prisma/runtime/library").Decimal;
        totalAmount: import("generated/prisma/runtime/library").Decimal;
        transactionDate: Date;
        shiftId: number;
    }>>;
    update(id: string, updateTransactionDto: UpdateTransactionDto): string;
    remove(id: string): string;
}
