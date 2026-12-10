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


Berikut adalah penjelasan mengenai implementasi **CRUD** dan **Aggregates** pada proyek **JagoCashier API** ini:

---

### 1. Implementasi CRUD (Create, Read, Update, Delete)
**Sudah terimplementasi dengan sangat komprehensif.**

Proyek ini berbasis **NestJS + Prisma ORM** dan telah mengimplementasikan operasional CRUD penuh pada hampir seluruh modul/entitas POS (Point of Sale).

#### Modul yang Mengimplementasikan CRUD:
- **Master Data & Katalog:**
  - `Products` (`POST`, `GET`, `GET /sku`, `GET /barcode`, `PATCH`, `DELETE`)
  - `ProductCategories`
  - `ProductVariants`
  - `Stores` & `StoreSettings`
  - `Users` & `Roles`
  - `Customers`
  - `PaymentMethods` & `Taxes`
  - `Promotions` & `PromotionProducts`
- **Inventaris & Stok:**
  - `Inventory`
  - `InventoryBatches` (Receive batch, lookup expiring batch, write-off expired)
  - `StockAdjustments`
  - `StockTransfers`
- **Transaksi & Operasional Kasir:**
  - `Transactions` & `TransactionItems`
  - `Payments`
  - `Receipts`
  - `Receivables` (Piutang)
  - `Shifts` (Buka shift, update, dan `PATCH /shifts/:id/close`)
  - `LoyaltyPoints` & `LoyaltyTransactions`

---

### 2. Implementasi Aggregates

Pengertian **Aggregates** dapat dilihat dari 2 sudut pandang:

#### A. Database / Query Aggregations (Fungsi Agregasi Query)
- **Prisma ORM Aggregations (`_sum`, `_count`, `_avg`, `groupBy`):**
  Prisma Client yang digunakan mendukung fungsi agregasi bawaan. 
- **Kalkulasi & Rekapitulasi di Service Layer:**
  Beberapa fitur transaksi dan inventaris melakukan kalkulasi agregat secara programatis, seperti:
  - Penjumlahan subtotal item, diskon, dan pajak pada transaksi (`TransactionsService`).
  - Kalkulasi sisa stok dan penyesuaian batch stok pada inventaris (`InventoryBatchesService` & `StockTransfersService`).
  - Rekapitulasi saldo shift kasir saat penutupan shift (`ShiftsService`).

#### B. Domain-Driven Design (DDD) Aggregates
- Proyek ini **tidak** menggunakan arsitektur *Domain-Driven Design (DDD) Aggregates* secara ketat (tidak ada file *Aggregate Root*, *Domain Entities*, atau *Domain Events* terpisah).
- Proyek ini menggunakan **NestJS Standard Layered Architecture**:
  $$\text{Controller} \longrightarrow \text{Service} \longrightarrow \text{PrismaService (ORM)} \longrightarrow \text{PostgreSQL}$$
- Meskipun demikian, relasi antar entitas yang bersifat komposit (seperti `Transaction` sebagai induk dari `TransactionItem`, `Payment`, dan `Receipt`) dikelola secara konsisten menggunakan **Prisma Transactions (`$transaction`)** untuk menjaga integritas data (ACID).

---

### Ringkasan
- **CRUD:** ✅ **Sudah diimplementasikan penuh** untuk lebih dari 20 modul endpoint REST API.
- **Aggregates:** 
  - Fungsi agregasi query & kalkulasi bisnis: ✅ **Ada** pada tingkat service (transaksi, stok batch, shift, piutang).
  - Pola arsitektur DDD Aggregates: ❌ **Tidak digunakan**, melainkan menggunakan *Modular NestJS Layered Architecture*.


Penerapan **Agregat (Aggregates)** dalam proyek **JagoCashier API** ini terbagi ke dalam **3 bentuk/lokasi utama**:

---

### 1. Akumulasi & Kalkulasi Nilai Agregat Bisnis (di Service Layer)

Kode kalkulasi agregat logika bisnis diterapkan di file-file **Service** menggunakan operasi aritmatika, fungsi `Decimal`, dan manipulasi data.

#### A. Transaksi & Penjualan (`src/modules/transactions/transactions.service.ts`)
Di modul ini, service melakukan perhitungan agregasi harga secara mendalam saat transaksi dibuat:
* **Item Subtotal:** Mengagregasikan harga produk, penyesuaian harga varian, kuantitas, dan diskon item:
  ```ts
  const itemSubtotal = price.mul(qty).minus(discount);
  subtotal = subtotal.plus(itemSubtotal);
  ```
* **Pajak & Total Transaksi:** Mengagregasikan seluruh subtotal dengan persentase pajak:
  ```ts
  const taxAmount = subtotal.mul(taxRate);
  const totalAmount = subtotal.plus(taxAmount);
  ```

#### B. Stok & Batch Kedaluwarsa (`src/modules/inventory-batches/inventory-batches.service.ts`)
* **Pengurangan Stok Berantai (FEFO Aggregation):** Menghitung pengurangan stok dari multiple batch yang valid sampai kuantitas terpenuhi:
  ```ts
  let need = p.quantity;
  for (const b of batches) {
    if (need <= 0) break;
    const take = Math.min(b.quantity, need);
    ...
    need -= take;
  }
  ```
* **Kalkulasi Sisa Hari & Agregasi Status Expiry (`findExpiring`):**
  ```ts
  isExpired: b.expiryDate < today,
  daysLeft: Math.ceil((b.expiryDate.getTime() - today.getTime()) / 86_400_000)
  ```
* **Agregasi Pembuangan Stok Kedaluwarsa (`writeOffExpired`):** Menghitung total batch dan melakukan akumulasi pengurangan stok inventaris akibat produk *expired*.

#### C. Penutupan Shift Kasir (`src/modules/shifts/shifts.service.ts`)
* **Kalkulasi Selisih Kasir (`closeShift`):** Menghitung variansi (selisih agregat kas fisik vs ekspektasi kas):
  ```ts
  const variance = closeShiftDto.closingCash - closeShiftDto.expectedCash;
  ```

---

### 2. Database Query Aggregations (Prisma ORM)

Secara infrastruktur database, metode agregasi ORM sudah digenerate dan didukung oleh **Prisma Client** di `generated/prisma/index.d.ts`. 

Method bawaan Prisma seperti `_sum`, `_count`, `_avg`, `_min`, `_max`, dan `groupBy` tersedia pada semua model data (misalnya `prisma.transaction.aggregate({ _sum: { totalAmount: true } })` atau `prisma.inventory.groupBy(...)`).

---

### 3. Aggregates dalam Konsep Relasi Entitas (Aggregate Root & $transaction)

Dalam arsitektur data POS ini, entitas **`Transaction`** bertindak sebagai **Aggregate Root** yang mengontrol entitas dependennya:
* `Transaction` (Induk / Root)
  * ├── `TransactionItem` (Child)
  * ├── `TransactionItemBatch` (Child)
  * ├── `Payment` (Child)
  * └── `Receipt` (Child)

Seluruh perubahan state pada entitas-entitas terkait diproses sebagai satu kesatuan agregat dalam **Prisma Transaction Client (`this.prisma.$transaction(async (tx) => { ... })`)** di `transactions.service.ts` dan `inventory-batches.service.ts`.