-- CreateEnum
CREATE TYPE "EcomAdminLocation" AS ENUM ('EXISTING_ADMIN', 'WEBSITE_ADMIN');

-- CreateEnum
CREATE TYPE "EcomSubadminStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "EcomCustomerStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "EcomAddressType" AS ENUM ('SHIPPING', 'BILLING', 'BOTH');

-- CreateEnum
CREATE TYPE "EcomProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EcomOrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUND_REQUESTED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "EcomPaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED');

-- CreateEnum
CREATE TYPE "EcomFulfillmentStatus" AS ENUM ('UNFULFILLED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'RETURNED');

-- CreateEnum
CREATE TYPE "EcomPaymentMethod" AS ENUM ('RAZORPAY', 'STRIPE', 'COD', 'WALLET', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "EcomPaymentTransactionType" AS ENUM ('PAYMENT_INITIATED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'REFUND_INITIATED', 'REFUND_SUCCESS', 'REFUND_FAILED');

-- CreateEnum
CREATE TYPE "EcomRefundDestination" AS ENUM ('ORIGINAL_PAYMENT_METHOD', 'WALLET');

-- CreateEnum
CREATE TYPE "EcomRefundStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EcomWalletTransactionType" AS ENUM ('TOPUP', 'ORDER_PAYMENT', 'REFUND_CREDIT', 'ADMIN_ADJUSTMENT', 'CANCELLATION_CREDIT');

-- CreateEnum
CREATE TYPE "EcomInventoryChangeType" AS ENUM ('STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'ORDER_RESERVATION', 'ORDER_FULFILLMENT', 'ORDER_CANCELLATION', 'RETURN_RESTOCK');

-- CreateEnum
CREATE TYPE "EcomTicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "EcomTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "EcomMessageSenderType" AS ENUM ('CUSTOMER', 'ADMIN', 'SUBADMIN', 'SYSTEM');

-- CreateEnum
CREATE TYPE "EcomShipmentStatus" AS ENUM ('LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED_ATTEMPT', 'RETURNED');

-- CreateTable
CREATE TABLE "websites" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "domain" TEXT,
    "status" "EcomCustomerStatus" NOT NULL DEFAULT 'ACTIVE',
    "logo_url" TEXT,
    "support_email" TEXT,
    "support_phone" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "websites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_settings" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_admin_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "last_location" "EcomAdminLocation" NOT NULL DEFAULT 'EXISTING_ADMIN',
    "last_selected_website_id" UUID,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_admin_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_subadmins" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "status" "EcomSubadminStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_subadmins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_customers" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT,
    "status" "EcomCustomerStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_customer_addresses" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "address_type" "EcomAddressType" NOT NULL DEFAULT 'BOTH',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address_line1" TEXT NOT NULL,
    "address_line2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_customer_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_categories" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_products" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "category_id" UUID,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "specifications" JSONB,
    "brand" TEXT,
    "tags" JSONB,
    "base_price" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "compare_at_price" DECIMAL(12,2),
    "sku" TEXT,
    "barcode" TEXT,
    "status" "EcomProductStatus" NOT NULL DEFAULT 'DRAFT',
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "canonical_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_product_images" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "image_key" TEXT,
    "alt_text" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_product_options" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "website_product_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_product_option_values" (
    "id" UUID NOT NULL,
    "option_id" UUID NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "website_product_option_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "barcode" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "compare_at_price" DECIMAL(12,2),
    "cost_price" DECIMAL(12,2),
    "weight" DOUBLE PRECISION,
    "image_url" TEXT,
    "option_values" JSONB NOT NULL,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_inventories" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "low_stock_threshold" INTEGER NOT NULL DEFAULT 5,
    "track_quantity" BOOLEAN NOT NULL DEFAULT true,
    "allow_backorder" BOOLEAN NOT NULL DEFAULT false,
    "backorder_limit" INTEGER DEFAULT 10,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_inventories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_inventory_logs" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "inventory_id" UUID NOT NULL,
    "change_type" "EcomInventoryChangeType" NOT NULL,
    "quantity_delta" INTEGER NOT NULL,
    "quantity_after" INTEGER NOT NULL,
    "reference_order_id" UUID,
    "note" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_inventory_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_carts" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "customer_id" UUID,
    "guest_token" TEXT,
    "coupon_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_cart_items" (
    "id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_orders" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "customer_id" UUID,
    "customer_email" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "status" "EcomOrderStatus" NOT NULL DEFAULT 'PENDING',
    "payment_status" "EcomPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "fulfillment_status" "EcomFulfillmentStatus" NOT NULL DEFAULT 'UNFULFILLED',
    "subtotal_amount" DECIMAL(12,2) NOT NULL,
    "discount_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "tax_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "shipping_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "wallet_amount_used" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID,
    "variant_id" UUID,
    "product_name" TEXT NOT NULL,
    "variant_title" TEXT,
    "sku" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "snapshot_data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_order_addresses" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "address_type" "EcomAddressType" NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address_line1" TEXT NOT NULL,
    "address_line2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_order_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_order_status_histories" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "from_status" "EcomOrderStatus",
    "to_status" "EcomOrderStatus" NOT NULL,
    "changed_by_role" TEXT NOT NULL,
    "changed_by_id" UUID,
    "remarks" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_order_status_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_payments" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "payment_method" "EcomPaymentMethod" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "EcomPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "gateway_name" TEXT,
    "gateway_order_id" TEXT,
    "gateway_payment_id" TEXT,
    "gateway_signature" TEXT,
    "error_message" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_payment_transactions" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "transaction_type" "EcomPaymentTransactionType" NOT NULL,
    "gateway_transaction_id" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_refunds" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "payment_id" UUID,
    "refund_number" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "refund_destination" "EcomRefundDestination" NOT NULL,
    "status" "EcomRefundStatus" NOT NULL DEFAULT 'PENDING',
    "gateway_refund_id" TEXT,
    "processed_by" UUID,
    "approved_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_wallets" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "balance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "is_blocked" BOOLEAN NOT NULL DEFAULT false,
    "blocked_reason" TEXT,
    "blocked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_wallet_transactions" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "transaction_type" "EcomWalletTransactionType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "balance_before" DECIMAL(12,2) NOT NULL,
    "balance_after" DECIMAL(12,2) NOT NULL,
    "reference_order_id" UUID,
    "reference_refund_id" UUID,
    "description" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_support_tickets" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "ticket_number" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "order_id" UUID,
    "subject" TEXT NOT NULL,
    "category" TEXT,
    "priority" "EcomTicketPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "EcomTicketStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_support_messages" (
    "id" UUID NOT NULL,
    "ticket_id" UUID NOT NULL,
    "sender_type" "EcomMessageSenderType" NOT NULL,
    "sender_id" UUID,
    "message" TEXT NOT NULL,
    "attachments" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_support_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_shipments" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "carrier_name" TEXT NOT NULL,
    "tracking_number" TEXT,
    "tracking_url" TEXT,
    "shipping_method" TEXT,
    "shipping_cost" DECIMAL(12,2),
    "status" "EcomShipmentStatus" NOT NULL DEFAULT 'LABEL_CREATED',
    "shipped_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_shipment_trackings" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "status" "EcomShipmentStatus" NOT NULL,
    "location" TEXT,
    "description" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_shipment_trackings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "websites_code_key" ON "websites"("code");

-- CreateIndex
CREATE UNIQUE INDEX "websites_domain_key" ON "websites"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "website_settings_website_id_key_key" ON "website_settings"("website_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "website_admin_preferences_user_id_key" ON "website_admin_preferences"("user_id");

-- CreateIndex
CREATE INDEX "website_subadmins_website_id_idx" ON "website_subadmins"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_subadmins_website_id_email_key" ON "website_subadmins"("website_id", "email");

-- CreateIndex
CREATE INDEX "website_customers_website_id_idx" ON "website_customers"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_customers_website_id_email_key" ON "website_customers"("website_id", "email");

-- CreateIndex
CREATE INDEX "website_customer_addresses_website_id_idx" ON "website_customer_addresses"("website_id");

-- CreateIndex
CREATE INDEX "website_customer_addresses_customer_id_idx" ON "website_customer_addresses"("customer_id");

-- CreateIndex
CREATE INDEX "website_categories_website_id_idx" ON "website_categories"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_categories_website_id_slug_key" ON "website_categories"("website_id", "slug");

-- CreateIndex
CREATE INDEX "website_products_website_id_status_idx" ON "website_products"("website_id", "status");

-- CreateIndex
CREATE INDEX "website_products_category_id_idx" ON "website_products"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_products_website_id_slug_key" ON "website_products"("website_id", "slug");

-- CreateIndex
CREATE INDEX "website_product_images_product_id_idx" ON "website_product_images"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_product_options_product_id_name_key" ON "website_product_options"("product_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "website_product_option_values_option_id_value_key" ON "website_product_option_values"("option_id", "value");

-- CreateIndex
CREATE INDEX "website_product_variants_product_id_idx" ON "website_product_variants"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_product_variants_product_id_sku_key" ON "website_product_variants"("product_id", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "website_inventories_variant_id_key" ON "website_inventories"("variant_id");

-- CreateIndex
CREATE INDEX "website_inventories_website_id_idx" ON "website_inventories"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_inventories_product_id_variant_id_key" ON "website_inventories"("product_id", "variant_id");

-- CreateIndex
CREATE INDEX "website_inventory_logs_inventory_id_created_at_idx" ON "website_inventory_logs"("inventory_id", "created_at");

-- CreateIndex
CREATE INDEX "website_carts_website_id_guest_token_idx" ON "website_carts"("website_id", "guest_token");

-- CreateIndex
CREATE INDEX "website_carts_website_id_customer_id_idx" ON "website_carts"("website_id", "customer_id");

-- CreateIndex
CREATE INDEX "website_cart_items_cart_id_idx" ON "website_cart_items"("cart_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_cart_items_cart_id_product_id_variant_id_key" ON "website_cart_items"("cart_id", "product_id", "variant_id");

-- CreateIndex
CREATE INDEX "website_orders_website_id_status_idx" ON "website_orders"("website_id", "status");

-- CreateIndex
CREATE INDEX "website_orders_customer_id_idx" ON "website_orders"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_orders_website_id_order_number_key" ON "website_orders"("website_id", "order_number");

-- CreateIndex
CREATE INDEX "website_order_items_order_id_idx" ON "website_order_items"("order_id");

-- CreateIndex
CREATE INDEX "website_order_addresses_order_id_idx" ON "website_order_addresses"("order_id");

-- CreateIndex
CREATE INDEX "website_order_status_histories_order_id_created_at_idx" ON "website_order_status_histories"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "website_payments_website_id_idx" ON "website_payments"("website_id");

-- CreateIndex
CREATE INDEX "website_payments_order_id_idx" ON "website_payments"("order_id");

-- CreateIndex
CREATE INDEX "website_payment_transactions_payment_id_idx" ON "website_payment_transactions"("payment_id");

-- CreateIndex
CREATE INDEX "website_refunds_website_id_idx" ON "website_refunds"("website_id");

-- CreateIndex
CREATE INDEX "website_refunds_order_id_idx" ON "website_refunds"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_refunds_website_id_refund_number_key" ON "website_refunds"("website_id", "refund_number");

-- CreateIndex
CREATE UNIQUE INDEX "website_wallets_customer_id_key" ON "website_wallets"("customer_id");

-- CreateIndex
CREATE INDEX "website_wallets_website_id_idx" ON "website_wallets"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_wallets_website_id_customer_id_key" ON "website_wallets"("website_id", "customer_id");

-- CreateIndex
CREATE INDEX "website_wallet_transactions_wallet_id_created_at_idx" ON "website_wallet_transactions"("wallet_id", "created_at");

-- CreateIndex
CREATE INDEX "website_support_tickets_website_id_status_idx" ON "website_support_tickets"("website_id", "status");

-- CreateIndex
CREATE INDEX "website_support_tickets_customer_id_idx" ON "website_support_tickets"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_support_tickets_website_id_ticket_number_key" ON "website_support_tickets"("website_id", "ticket_number");

-- CreateIndex
CREATE INDEX "website_support_messages_ticket_id_created_at_idx" ON "website_support_messages"("ticket_id", "created_at");

-- CreateIndex
CREATE INDEX "website_shipments_website_id_idx" ON "website_shipments"("website_id");

-- CreateIndex
CREATE INDEX "website_shipments_order_id_idx" ON "website_shipments"("order_id");

-- CreateIndex
CREATE INDEX "website_shipment_trackings_shipment_id_idx" ON "website_shipment_trackings"("shipment_id");

-- AddForeignKey
ALTER TABLE "website_settings" ADD CONSTRAINT "website_settings_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_subadmins" ADD CONSTRAINT "website_subadmins_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_customers" ADD CONSTRAINT "website_customers_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_customer_addresses" ADD CONSTRAINT "website_customer_addresses_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_customer_addresses" ADD CONSTRAINT "website_customer_addresses_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "website_customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_categories" ADD CONSTRAINT "website_categories_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_categories" ADD CONSTRAINT "website_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "website_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_products" ADD CONSTRAINT "website_products_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_products" ADD CONSTRAINT "website_products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "website_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_product_images" ADD CONSTRAINT "website_product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_product_options" ADD CONSTRAINT "website_product_options_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_product_option_values" ADD CONSTRAINT "website_product_option_values_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "website_product_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_product_variants" ADD CONSTRAINT "website_product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventories" ADD CONSTRAINT "website_inventories_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventories" ADD CONSTRAINT "website_inventories_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventories" ADD CONSTRAINT "website_inventories_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "website_product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventory_logs" ADD CONSTRAINT "website_inventory_logs_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventory_logs" ADD CONSTRAINT "website_inventory_logs_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "website_inventories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_inventory_logs" ADD CONSTRAINT "website_inventory_logs_reference_order_id_fkey" FOREIGN KEY ("reference_order_id") REFERENCES "website_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_carts" ADD CONSTRAINT "website_carts_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_carts" ADD CONSTRAINT "website_carts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "website_customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_cart_items" ADD CONSTRAINT "website_cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "website_carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_cart_items" ADD CONSTRAINT "website_cart_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_cart_items" ADD CONSTRAINT "website_cart_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "website_product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_orders" ADD CONSTRAINT "website_orders_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_orders" ADD CONSTRAINT "website_orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "website_customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_order_items" ADD CONSTRAINT "website_order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_order_items" ADD CONSTRAINT "website_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "website_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_order_items" ADD CONSTRAINT "website_order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "website_product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_order_addresses" ADD CONSTRAINT "website_order_addresses_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_order_status_histories" ADD CONSTRAINT "website_order_status_histories_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_payments" ADD CONSTRAINT "website_payments_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_payments" ADD CONSTRAINT "website_payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_payment_transactions" ADD CONSTRAINT "website_payment_transactions_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "website_payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_refunds" ADD CONSTRAINT "website_refunds_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_refunds" ADD CONSTRAINT "website_refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_refunds" ADD CONSTRAINT "website_refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "website_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_wallets" ADD CONSTRAINT "website_wallets_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_wallets" ADD CONSTRAINT "website_wallets_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "website_customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_wallet_transactions" ADD CONSTRAINT "website_wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "website_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_wallet_transactions" ADD CONSTRAINT "website_wallet_transactions_reference_order_id_fkey" FOREIGN KEY ("reference_order_id") REFERENCES "website_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_wallet_transactions" ADD CONSTRAINT "website_wallet_transactions_reference_refund_id_fkey" FOREIGN KEY ("reference_refund_id") REFERENCES "website_refunds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_support_tickets" ADD CONSTRAINT "website_support_tickets_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_support_tickets" ADD CONSTRAINT "website_support_tickets_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "website_customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_support_tickets" ADD CONSTRAINT "website_support_tickets_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_support_messages" ADD CONSTRAINT "website_support_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "website_support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_shipments" ADD CONSTRAINT "website_shipments_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_shipments" ADD CONSTRAINT "website_shipments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "website_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_shipment_trackings" ADD CONSTRAINT "website_shipment_trackings_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "website_shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
