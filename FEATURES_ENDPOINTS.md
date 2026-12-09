# Fitur & Endpoint API — Jagocashier POS API (NestJS + Prisma)

## Konteks global (dari `src/main.ts`)

- **Global prefix:** `api`, **URI versioning** dengan `defaultVersion: '1'` → semua endpoint berbasis **base URL: `/api/v1`**.
- **Global pipe:** `ValidationPipe` (whitelist, forbidNonWhitelisted, transform).
- **Global interceptor:** `TransformInterceptor` (respons berenvelope `{ success, message, data }`) dan `TimezoneInterceptor`.
- **Global filter:** `AllExceptionsFilter`.
- **Global guard:** `ThrottlerGuard` (short: 3 request/1 detik, medium: 20/10 detik, long: 100/60 detik).
- JWT guard **bukan** global (sengaja di-comment di `app.module.ts`), jadi keamanan ditentukan per-route via `@UseGuards` / `@Public` / `@RequirePermissions`.

---

## Fitur yang sudah ada (26 model di Prisma, 25 controller)

1. **Auth & JWT** — login (username/password), refresh token berbasis `deviceId`, profile user, cek token JWT. (Logout masih **dikomentari**.)
2. **RBAC / Permissions** — `Role`, `User`, `JwtAuthGuard`, `PermissionGuard`, `@RequirePermissions` (mis. `products.create`, `products.read`, `customers.read`, `customers.update`, `customers.delete`).
3. **Manajemen master data** — Stores, StoreSettings, ProductCategories, Products (+ ProductVariants, pencarian SKU & barcode, daftar produk dengan kategori), Promotions, PromotionProducts (pivot), Taxes, PaymentMethods, Customers, Roles, Users.
4. **Inventory** — Inventory, InventoryBatches (receive batch, expiring, write-off expired), StockAdjustments, StockTransfers.
5. **Transaksi POS** — Transactions, TransactionItems, Payments (relational ke transaction), Receipts, Receivables, LoyaltyPoints, LoyaltyTransactions.
6. **Shifts** — buat shift dan tutup shift (`PATCH /shifts/:id/close`).

---

## Endpoint lengkap

### A. Root
| Method | Endpoint | Catatan |
|---|---|---|
| GET | `/api/v1` | health/hello |

### B. Auth — `/auth`
| Method | Endpoint | Auth |
|---|---|---|
| POST | `/api/v1/auth/login` | public (`@Public`, throttle short). Body: `username`, `password`, `deviceId` |
| POST | `/api/v1/auth/refresh` | public. Body: `refreshToken`; header: `x-device-id` |
| GET | `/api/v1/auth/profile` | JWT (`JwtAuthGuard`) |
| GET | `/api/v1/auth/check-token` | JWT |
| POST | `/api/v1/auth/logout` | **tidak aktif** (sudah dikomentari) |

### C. CRUD umum (semua: `POST /api/v1/<resource>`, `GET /api/v1/<resource>`, `GET /api/v1/<resource>/:id`, `PATCH /api/v1/<resource>/:id`, `DELETE /api/v1/<resource>/:id`)
| Resource | Catatan keamanan |
|---|---|
| Users | tanpa guard |
| Roles | tanpa guard |
| Stores | `create` pakai `JwtAuthGuard` + `PermissionGuard` + permission `products.create` (kemungkinan typo, seharusnya `stores.create`); sisanya tanpa guard |
| ProductCategories | tanpa guard |
| ProductVariants | tanpa guard |
| Promotions | tanpa guard |
| PromotionProducts | tanpa guard |
| Taxes | tanpa guard |
| PaymentMethods | tanpa guard |
| Inventory | tanpa guard |
| StockAdjustments | tanpa guard |
| StockTransfers | tanpa guard |
| Receipts | tanpa guard |
| Receivables | tanpa guard |
| LoyaltyPoints | tanpa guard |
| LoyaltyTransactions | tanpa guard |
| TransactionItems | tanpa guard |

### D. Products — `/products` (punya route khusus & filter)
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/products` | JWT + permission `products.create` |
| GET | `/api/v1/products` | query opsional: `id` (categoryId), `name`, `page`+`limit`; permission `products.read` |
| GET | `/api/v1/products/sku` | query: `sku`; permission `products.read` |
| GET | `/api/v1/products/barcode` | query: `barcode`; permission `products.read` |
| GET | `/api/v1/products/all/categories` | permission `products.read` |
| GET | `/api/v1/products/all/categories/no-cache` | tanpa permission check |
| GET | `/api/v1/products/all/category/variants` | query opsional: `id` (productId) |
| GET | `/api/v1/products/:id` | tanpa guard |
| PATCH | `/api/v1/products/:id` | tanpa guard |
| DELETE | `/api/v1/products/:id` | tanpa guard |

### E. Customers — `/customers`
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/customers` | tanpa guard |
| GET | `/api/v1/customers` | JWT + permission `customers.read` |
| GET | `/api/v1/customers/:id` | JWT + permission `customers.read` |
| PATCH | `/api/v1/customers/:id` | JWT + permission `customers.update` |
| DELETE | `/api/v1/customers/:id` | JWT + permission `customers.delete` |

### F. Transactions — `/transactions`
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/transactions` | JWT + `PermissionGuard` (tanpa permission spesifik) |
| GET | `/api/v1/transactions` | tanpa guard |
| GET | `/api/v1/transactions/:id` | tanpa guard |
| PATCH | `/api/v1/transactions/:id` | tanpa guard |
| DELETE | `/api/v1/transactions/:id` | tanpa guard |

### G. Payments — `/payments`
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/payments/transactions/:transactionId/payments` | JWT, throttle long |
| GET | `/api/v1/payments` | tanpa guard |

> Dihapus (dikomentari): `POST /payments`, `GET /payments/:id`, `PATCH /payments/:id`, `DELETE /payments/:id`.

### H. Shifts — `/shifts`
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/shifts` | JWT, throttle long |
| PATCH | `/api/v1/shifts/:id/close` | JWT, throttle long |
| GET | `/api/v1/shifts` | throttle long |
| GET | `/api/v1/shifts/:id` | throttle long |
| PATCH | `/api/v1/shifts/:id` | throttle long |
| DELETE | `/api/v1/shifts/:id` | throttle long |

### I. InventoryBatches — `/inventory-batches` (class-level: `JwtAuthGuard` + `PermissionGuard`)
| Method | Endpoint | Catatan |
|---|---|---|
| POST | `/api/v1/inventory-batches` | receive batch (body: `ReceiveBatchDto`) |
| GET | `/api/v1/inventory-batches/expiring` | query: `storeId` (required), `days` (optional, default 30) |
| POST | `/api/v1/inventory-batches/write-off-expired` | `storeId` di body; mencatat user dari JWT |

---

## Catatan tambahan

- Response semua endpoint diproses `TransformInterceptor` → format `{ success: true, message, data }`.
- Permisi keamanan utama ada di: `products` (`products.create`, `products.read`), `customers` (`customers.read/update/delete`), `stores` (`products.create` — tampaknya salah ketik), `inventory-batches` (class-level).
