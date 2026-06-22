# Production-Grade E-Commerce API (NestJS)

A high-performance, containerized, production-grade e-commerce backend built with NestJS, TypeScript, PostgreSQL, TypeORM, and JWT authentication. 

---

## ⚡ Features & Architecture
- **Catalog Management**: Hierarchical categories (self-referencing parent/child trees) and multi-variant product SKU configurations.
- **Transactional Checkout with Pessimistic Locking**: Prevents double-selling/over-selling of stock by locking the inventory record (`pessimistic_write`) within database transactions.
- **Global Logging Interceptor**: Tracks HTTP methods, path routes, client IPs, caller emails, status codes, and execution latencies in milliseconds.
- **Global Validation & Type Coercion**: Automatically sanitizes payloads and converts raw string parameters to matching primitives (e.g. string numbers in query params to integer types).
- **Interactive Swagger Docs**: Generates complete interactive OpenAPI listings mapped to `/api/docs`.
- **Role-Based Access Controls (RBAC)**: Global guards authenticate user JWT claims and enforce endpoint access policies.
- **Containerized Stack**: Ready-to-go Docker and Docker Compose environment.

---

## 🚀 Local Setup & Installation

### Option 1: Running with Docker Compose (Recommended)
This option fires up both a Postgres database container and the NestJS application container, automatically running all migrations on boot.

1. **Verify Docker Status**:
   Ensure Docker is running on your machine.
2. **Launch Stack**:
   Run the following command in the root folder:
   ```bash
   docker compose up --build -d
   ```
3. **Verify API Access**:
   The NestJS server will start on port `3000`. You can access the interactive Swagger documentation at:
   [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

---

### Option 2: Running Locally without Docker
To run locally, you need a running PostgreSQL server on port `5432`.

1. **Configure Environment Variables**:
   Create a `.env` file at the root of the project by copying the example:
   ```bash
   cp .env.example .env
   ```
   Update the database username, password, and secrets as necessary inside `.env`.

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Execute Database Migrations**:
   We strictly use TypeORM migrations. Run them using the CLI:
   ```bash
   # Run local database migrations
   npx typeorm-ts-node-commonjs migration:run -d src/database/data-source.ts
   ```

4. **Run the Server**:
   ```bash
   # Development watch mode
   npm run start:dev

   # Production build
   npm run build
   npm run start:prod
   ```

5. **Run the Test Suite**:
   ```bash
   npm run test
   ```

---

## 📖 API Documentation Reference

All requests that are guarded require the header: `Authorization: Bearer <JWT_ACCESS_TOKEN>`.

---

### 1. Authentication (`/auth`)

* **`POST /auth/register`** (Public)
  * **Description**: Create a new user account.
  * **Request Body** (`RegisterDto`):
    ```json
    {
      "email": "user@example.com",
      "password": "securepassword123"
    }
    ```

* **`POST /auth/login`** (Public)
  * **Description**: Authenticate credentials. Returns Access Token (15m expiration) and Refresh Token (7d expiration).
  * **Request Body** (`LoginDto`):
    ```json
    {
      "email": "user@example.com",
      "password": "securepassword123"
    }
    ```

* **`POST /auth/refresh`** (Public)
  * **Description**: Refresh an expired access token using a valid refresh token.
  * **Request Body** (`RefreshTokenDto`):
    ```json
    {
      "refreshToken": "<refresh_token_string>"
    }
    ```

* **`POST /auth/logout`** (Guarded: `JwtAuthGuard`)
  * **Description**: Terminate the current session. Clears the refresh token hash from the database.

---

### 2. User Management (`/users`)

* **`POST /users`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Create a user profile directly with credentials.
  * **Request Body** (`CreateUserDto`):
    ```json
    {
      "email": "another@example.com",
      "password": "anotherpassword"
    }
    ```

---

### 3. Catalog Categories (`/categories`)

* **`POST /categories`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Add a new category.
  * **Request Body** (`CreateCategoryDto`):
    ```json
    {
      "name": "Electronics",
      "slug": "electronics", // Optional (auto-generated from name if omitted)
      "description": "Electronic gadgets and appliances", // Optional
      "parentId": "d7b322a3-2c1b-4158-b610-ea5f2a1b94d1" // Optional UUID v4
    }
    ```

* **`GET /categories`** (Public)
  * **Description**: Fetch all categories formatted as a hierarchical category tree.

* **`GET /categories/:id`** (Public)
  * **Description**: Fetch category details by ID.

* **`GET /categories/slug/:slug`** (Public)
  * **Description**: Fetch category details by slug.

* **`PATCH /categories/:id`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Update category details.
  * **Request Body** (`UpdateCategoryDto`):
    ```json
    {
      "name": "Laptops & Accessories",
      "slug": "laptops-accessories", // Optional
      "description": "Laptops, notebooks, and peripherals", // Optional
      "parentId": null // Optional
    }
    ```

* **`DELETE /categories/:id`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Delete a category.

---

### 4. Product Catalog (`/products`)

* **`POST /products`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Create a product and populate its variants and stock levels.
  * **Request Body** (`CreateProductDto`):
    ```json
    {
      "name": "Smart Watch",
      "slug": "smart-watch", // Optional
      "description": "A premium health-tracking smartwatch", // Optional
      "categoryId": "d7b322a3-2c1b-4158-b610-ea5f2a1b94d1", // Optional UUID v4
      "variants": [
        {
          "sku": "SMART-WATCH-BLACK",
          "name": "Black Edition",
          "price": 199.99,
          "stock": 50 // Optional (defaults to 0)
        }
      ]
    }
    ```

* **`GET /products`** (Public)
  * **Description**: List products with filters and search tools.
  * **Query Parameters** (`GetProductsQueryDto`):
    * `search` (string, optional): Searches product titles or description.
    * `categoryId` (UUID, optional): Filter by category.
    * `minPrice` (number, optional): Min price filter.
    * `maxPrice` (number, optional): Max price filter.
    * `page` (number, optional, default: `1`): Pagination page.
    * `limit` (number, optional, default: `10`, max: `100`): Items per page.
    * `sortBy` (string, optional, default: `createdAt`): Sort by `name`, `price`, or `createdAt`.
    * `sortOrder` (string, optional, default: `DESC`): Sort order `ASC` or `DESC`.

* **`GET /products/:id`** (Public)
  * **Description**: Fetch product by ID.

* **`GET /products/slug/:slug`** (Public)
  * **Description**: Fetch product by slug.

* **`PATCH /products/:id`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Update product metadata.
  * **Request Body** (`UpdateProductDto`):
    ```json
    {
      "name": "Smart Watch Series 2",
      "slug": "smart-watch-series-2", // Optional
      "description": "Upgraded tracking capabilities", // Optional
      "categoryId": "d7b322a3-2c1b-4158-b610-ea5f2a1b94d1", // Optional
      "isActive": true // Optional
    }
    ```

* **`DELETE /products/:id`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Delete a product.

---

### 5. Inventory Management (`/inventory`)

* **`GET /inventory/:variantId`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Retrieve stock metrics (physical quantity, reserved quantity, net quantity available) of a variant.

* **`PATCH /inventory/:variantId/stock`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Replenish or adjust variant inventory stock.
  * **Request Body** (`UpdateStockDto`):
    * *Option A (Absolute)*: Set quantity directly.
      ```json
      {
        "quantity": 100
      }
      ```
    * *Option B (Relative)*: Adjust stock up or down.
      ```json
      {
        "adjustment": -15
      }
      ```

---

### 6. User Shipping Addresses (`/addresses`)

* **`POST /addresses`** (Guarded: `JwtAuthGuard`)
  * **Description**: Add a new shipping address.
  * **Request Body** (`CreateAddressDto`):
    ```json
    {
      "fullName": "John Doe",
      "phone": "+1234567890",
      "streetAddress": "123 Main St, Apt 4B",
      "city": "New York",
      "state": "NY",
      "postalCode": "10001",
      "country": "USA",
      "isDefault": true // Optional
    }
    ```

* **`GET /addresses`** (Guarded: `JwtAuthGuard`)
  * **Description**: Fetch all shipping addresses for the logged-in user.

* **`GET /addresses/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Fetch specific address details (verifies user ownership).

* **`PATCH /addresses/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Update address details (verifies user ownership).
  * **Request Body** (`UpdateAddressDto`):
    ```json
    {
      "fullName": "John H. Doe",
      "phone": "+1987654321", // Optional
      "streetAddress": "456 Oak Rd", // Optional
      "isDefault": false // Optional
    }
    ```

* **`DELETE /addresses/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Delete address (verifies user ownership).

---

### 7. Shopping Cart (`/cart`)

* **`GET /cart`** (Guarded: `JwtAuthGuard`)
  * **Description**: Fetch active shopping cart. Automatically instantiates an empty cart if none is present.

* **`POST /cart/items`** (Guarded: `JwtAuthGuard`)
  * **Description**: Add a variant item to the cart (validates available stock).
  * **Request Body** (`AddCartItemDto`):
    ```json
    {
      "variantId": "e2b322a3-2c1b-4158-b610-ea5f2a1b94d2",
      "quantity": 2
    }
    ```

* **`PATCH /cart/items/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Adjust quantity of an item in the cart (validates available stock).
  * **Request Body** (`UpdateCartItemDto`):
    ```json
    {
      "quantity": 5
    }
    ```

* **`DELETE /cart/items/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Remove an item from the cart.

* **`DELETE /cart`** (Guarded: `JwtAuthGuard`)
  * **Description**: Empty the entire shopping cart.

---

### 8. Wishlist (`/wishlist`)

* **`POST /wishlist/:productId`** (Guarded: `JwtAuthGuard`)
  * **Description**: Add a product to the user's wishlist (idempotent, prevents duplicates).

* **`GET /wishlist`** (Guarded: `JwtAuthGuard`)
  * **Description**: Retrieve all products in the user's wishlist.

* **`DELETE /wishlist/:productId`** (Guarded: `JwtAuthGuard`)
  * **Description**: Remove a product from the wishlist.

---

### 9. Orders & Checkout (`/orders`)

* **`POST /orders/checkout`** (Guarded: `JwtAuthGuard`)
  * **Description**: Place an order using items inside the user's cart (performs transaction-safe, pessimistic-lock checkouts to prevent overselling, saves shipping address details in JSONB, and clears the cart).
  * **Request Body** (`CheckoutDto`):
    ```json
    {
      "addressId": "c8b322a3-2c1b-4158-b610-ea5f2a1b94d5",
      "paymentMethod": "COD" // Optional (default: COD)
    }
    ```

* **`GET /orders`** (Guarded: `JwtAuthGuard`)
  * **Description**: Retrieve all orders placed by the user.

* **`GET /orders/:id`** (Guarded: `JwtAuthGuard`)
  * **Description**: Fetch specific order details (verifies user ownership).

* **`PATCH /orders/:id/cancel`** (Guarded: `JwtAuthGuard`)
  * **Description**: Cancel a pending order (reverts and replenishes variant stock levels, verifies user ownership).

* **`PATCH /orders/:id/status`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Adjust order shipping/delivery status.
  * **Request Body** (`UpdateStatusDto`):
    ```json
    {
      "status": "shipped" // Options: pending, shipped, delivered, cancelled
    }
    ```

---

### 10. Shop Administration (`/admin`)

* **`GET /admin/stats`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Fetch dashboard metrics: total system user count, total order count, accumulated revenue (total sum of `delivered` orders), and alerts listing low stock variant details (net stock < 5 items).

* **`GET /admin/users`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Retrieve a paginated list of all system users.
  * **Query Parameters**:
    * `page` (number, optional, default: `1`)
    * `limit` (number, optional, default: `10`)

* **`PATCH /admin/users/:id/role`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: Promote or demote user roles.
  * **Request Body** (`UpdateRoleDto`):
    ```json
    {
      "role": "admin" // Options: admin, user
    }
    ```

* **`GET /admin/orders`** (Guarded: `JwtAuthGuard`, `RolesGuard` - Admin Only)
  * **Description**: View all orders in the system (paginated).
  * **Query Parameters**:
    * `page` (number, optional, default: `1`)
    * `limit` (number, optional, default: `10`)
.
