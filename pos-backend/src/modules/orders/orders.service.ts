import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { AddOrderItemsDto } from './dto/add-order-items.dto';
import { AddSingleOrderItemDto } from './dto/add-single-order-item.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates an initial empty Order with status PENDING and totalAmount 0.
   * Runs in a transaction, validating merchant and customer details.
   */
  async createOrder(dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Verify merchant exists
      const merchant = await tx.merchant.findUnique({
        where: { id: dto.merchantId },
      });
      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${dto.merchantId} does not exist`);
      }

      // 2. Customer Logic: Use customerId if supplied, otherwise assign guest defaults
      let customerId: string | null = null;
      let guestName: string | null = null;
      let guestPhone: string | null = null;

      if (dto.customerId) {
        const customer = await tx.customer.findUnique({
          where: { id: dto.customerId },
        });
        if (!customer) {
          throw new NotFoundException(`Customer with ID ${dto.customerId} does not exist`);
        }
        if (customer.merchantId !== dto.merchantId) {
          throw new BadRequestException(
            `Customer with ID ${dto.customerId} does not belong to this merchant`
          );
        }
        customerId = dto.customerId;
      } else {
        guestName = dto.guestName || 'ลูกค้าทั่วไป';
        guestPhone = dto.guestPhone || '';
      }

      // 3. Generate sequential Order SKU
      const orderSku = await this.generateOrderSku(tx, dto.merchantId);

      // 4. Create the empty order record
      return tx.order.create({
        data: {
          merchantId: dto.merchantId,
          sku: orderSku,
          customerId,
          guestName,
          guestPhone,
          totalAmount: 0,
          paymentStatus: 'PENDING',
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Adds details to an Order.
   * If a product is already in the order, merges the quantity and updates the price.
   * Determines prices on the backend directly from the database based on the customer type.
   * Runs in a transaction, locking the order and recalculating the totalAmount.
   */
  async addOrderItems(dto: AddOrderItemsDto, userMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // a. Find and check Order status to prevent concurrent modifications
      const order = await tx.order.findUnique({
        where: { id: dto.orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${dto.orderId} does not exist`);
      }

      // Verify ownership: order merchant must match user merchant
      if (order.merchantId !== userMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only modify orders belonging to your own merchant'
        );
      }

      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Order items can only be updated for PENDING orders. Current status: ${order.paymentStatus}`
        );
      }

      // Determine customer price category: Wholesale if customerType is WHOLESALE, else retail
      let isWholesale = false;
      if (order.customerId) {
        const customer = await tx.customer.findUnique({
          where: { id: order.customerId },
        });
        if (customer) {
          isWholesale = customer.customerType === 'WHOLESALE';
        }
      }

      // b. Batch retrieve all products to check existence
      const productIds = dto.items.map((item) => item.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));

      // Fetch existing items for this order to perform quantity merge/updates
      const existingItems = await tx.orderItem.findMany({
        where: { orderId: dto.orderId },
      });
      const existingItemsMap = new Map(existingItems.map((item) => [item.productId, item]));

      for (const item of dto.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundException(`Product with ID ${item.productId} does not exist`);
        }

        // Validate product belongs to the merchant
        if (product.merchantId !== order.merchantId) {
          throw new BadRequestException(
            `Product ${product.name} (ID: ${product.id}) does not belong to this merchant`
          );
        }

        // Resolve price on backend based on wholesale status
        const selectedPrice = isWholesale && Number(product.wholesalePrice) > 0 ? product.wholesalePrice : product.salePrice;

        // c. Save / Update Order details (perform quantity merge if product exists)
        if (existingItemsMap.has(item.productId)) {
          const existing = existingItemsMap.get(item.productId)!;
          const newQuantity = Number(existing.quantity) + Number(item.quantity);

          await tx.orderItem.update({
            where: { id: existing.id },
            data: {
              quantity: newQuantity,
              priceAtSale: selectedPrice, // Update price to latest DB price
            },
          });
        } else {
          await tx.orderItem.create({
            data: {
              orderId: dto.orderId,
              productId: item.productId,
              quantity: item.quantity,
              priceAtSale: selectedPrice,
            },
          });
        }
      }

      // d. Recalculate total_amount from ALL items currently in the order database
      const allItems = await tx.orderItem.findMany({
        where: { orderId: dto.orderId },
      });

      let calculatedTotal = 0;
      for (const oi of allItems) {
        calculatedTotal += Number(oi.quantity) * Number(oi.priceAtSale);
      }

      // e. Update the total_amount in the order table
      return tx.order.update({
        where: { id: dto.orderId },
        data: {
          totalAmount: calculatedTotal,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Retrieves checkout summary for an order.
   * Restricts viewing to the OWNER of the merchant that owns the order.
   */
  async getCheckoutSummary(orderId: string, ownerMerchantId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        customer: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} does not exist`);
    }

    // Ownership Verification: Ensure order belongs to the owner's merchant
    if (order.merchantId !== ownerMerchantId) {
      throw new ForbiddenException(
        'Access denied: You can only view summaries of orders belonging to your own merchant'
      );
    }

    return order;
  }

  /**
   * Completes checkout for an order, changing status from PENDING to COMPLETE.
   * Executed inside a Prisma transaction, verifying ownership and ensuring the order is PENDING.
   */
  async checkout(orderId: string, ownerMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch and check status (performs locking check)
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} does not exist`);
      }

      // 2. Ownership Verification: Ensure order belongs to the owner's merchant
      if (order.merchantId !== ownerMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only checkout orders belonging to your own merchant'
        );
      }

      // 3. Validation: Verify order is currently PENDING
      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Checkout failed: Order must be in PENDING status. Current status is ${order.paymentStatus}`
        );
      }

      // 4. Update status to COMPLETE
      return tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'COMPLETE',
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Deletes an item from an order.
   * Runs in a Prisma transaction, verifying ownership, order status PENDING, and existence of the item.
   * If no items remain, sets the order totalAmount to 0.
   */
  async removeOrderItem(orderId: string, orderItemId: string, ownerMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch Order and check status/existence
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} does not exist`);
      }

      // 2. Ownership Verification: Ensure order belongs to Owner's merchant
      if (order.merchantId !== ownerMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only modify orders belonging to your own merchant'
        );
      }

      // 3. Validation: Verify order is currently PENDING
      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Deletion failed: Items can only be removed from PENDING orders. Current status: ${order.paymentStatus}`
        );
      }

      // 4. Fetch and verify OrderItem exists and belongs to this order
      const orderItem = await tx.orderItem.findUnique({
        where: { id: orderItemId },
      });

      if (!orderItem) {
        throw new NotFoundException(`Order item with ID ${orderItemId} does not exist`);
      }

      if (orderItem.orderId !== orderId) {
        throw new BadRequestException(
          `Order item with ID ${orderItemId} does not belong to order with ID ${orderId}`
        );
      }

      // 5. Delete the OrderItem
      await tx.orderItem.delete({
        where: { id: orderItemId },
      });

      // 6. Recalculate totalAmount from the remaining items in this order
      const remainingItems = await tx.orderItem.findMany({
        where: { orderId },
      });

      let calculatedTotal = 0;
      if (remainingItems.length > 0) {
        for (const oi of remainingItems) {
          calculatedTotal += Number(oi.quantity) * Number(oi.priceAtSale);
        }
      }

      // 7. Update totalAmount in the Order
      return tx.order.update({
        where: { id: orderId },
        data: {
          totalAmount: calculatedTotal,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Filters and retrieves orders with pagination/dynamic conditions.
   * Restricts search to the Owner's merchantId.
   */
  async filterOrders(dto: FilterOrderDto, ownerMerchantId: string) {
    const where: any = {
      merchantId: ownerMerchantId,
    };

    if (dto.sku) {
      where.sku = {
        contains: dto.sku,
        mode: 'insensitive',
      };
    }

    if (dto.status) {
      where.paymentStatus = dto.status;
    }

    if (dto.startDate || dto.endDate) {
      where.createdAt = {};
      if (dto.startDate) {
        where.createdAt.gte = new Date(dto.startDate);
      }
      if (dto.endDate) {
        where.createdAt.lte = new Date(dto.endDate);
      }
    }

    return this.prisma.order.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        customer: true,
      },
    });
  }

  /**
   * Summarizes sales order status counts, total revenue, costs, and profits.
   * Restricts viewing to the Owner's merchant, utilizing raw SQL to calculate values in-database.
   */
  async getDashboardData(dto: DashboardQueryDto, ownerMerchantId: string) {
    const start = dto.startDate ? new Date(dto.startDate) : new Date('1970-01-01T00:00:00.000Z');
    const end = dto.endDate ? new Date(dto.endDate) : new Date('2100-01-01T00:00:00.000Z');

    // 1. Order Status Summary
    const statusResult = await this.prisma.$queryRaw<Array<{ status: string; count: number }>>`
      SELECT payment_status as status, COUNT(*)::int as count
      FROM orders
      WHERE merchant_id = ${ownerMerchantId}
        AND created_at >= ${start}
        AND created_at <= ${end}
      GROUP BY payment_status
    `;

    const statusSummary = { PENDING: 0, COMPLETE: 0 };
    if (statusResult && statusResult.length > 0) {
      for (const row of statusResult) {
        if (row.status === 'PENDING' || row.status === 'COMPLETE') {
          statusSummary[row.status as 'PENDING' | 'COMPLETE'] = row.count;
        } else {
          (statusSummary as any)[row.status] = row.count;
        }
      }
    }

    // 2. Financial Summary (COMPLETE orders only)
    const revenueResult = await this.prisma.$queryRaw<Array<{ sum: number | null }>>`
      SELECT SUM(total_amount)::float as sum
      FROM orders
      WHERE merchant_id = ${ownerMerchantId}
        AND payment_status = 'COMPLETE'
        AND created_at >= ${start}
        AND created_at <= ${end}
    `;
    const totalRevenue = revenueResult[0]?.sum || 0;

    const costResult = await this.prisma.$queryRaw<Array<{ sum: number | null }>>`
      SELECT SUM(oi.quantity * p.base_price)::float as sum
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN products p ON oi.product_id = p.id
      WHERE o.merchant_id = ${ownerMerchantId}
        AND o.payment_status = 'COMPLETE'
        AND o.created_at >= ${start}
        AND o.created_at <= ${end}
    `;
    const totalCost = costResult[0]?.sum || 0;

    const totalProfit = totalRevenue - totalCost;

    return {
      statusSummary,
      financialSummary: {
        totalRevenue,
        totalCost,
        totalProfit,
      },
    };
  }

  /**
   * Retrieves all items inside a specific order.
   * Restricts retrieval to orders belonging to the user's merchant.
   */
  async getOrderItems(orderId: string, userMerchantId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} does not exist`);
    }

    if (order.merchantId !== userMerchantId) {
      throw new ForbiddenException(
        'Access denied: You do not have permission to view items belonging to another merchant'
      );
    }

    return this.prisma.orderItem.findMany({
      where: { orderId },
      include: {
        product: true,
      },
    });
  }

  /**
   * Updates the quantity of a single item in a PENDING order.
   * Runs in a transaction, recalculating the order's totalAmount.
   */
  async updateOrderItemQuantity(orderItemId: string, quantity: number, userMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch OrderItem and check existence
      const orderItem = await tx.orderItem.findUnique({
        where: { id: orderItemId },
        include: { order: true, product: true },
      });

      if (!orderItem) {
        throw new NotFoundException(`Order item with ID ${orderItemId} does not exist`);
      }

      const order = orderItem.order;

      // 2. Ownership Verification
      if (order.merchantId !== userMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only modify orders belonging to your own merchant'
        );
      }

      // 3. Validation: Verify order is currently PENDING
      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Update failed: Items can only be updated for PENDING orders. Current status: ${order.paymentStatus}`
        );
      }

      // 4. Update the quantity
      await tx.orderItem.update({
        where: { id: orderItemId },
        data: {
          quantity: quantity,
        },
      });

      // 5. Recalculate totalAmount
      const remainingItems = await tx.orderItem.findMany({
        where: { orderId: order.id },
      });

      let calculatedTotal = 0;
      if (remainingItems.length > 0) {
        for (const oi of remainingItems) {
          calculatedTotal += Number(oi.quantity) * Number(oi.priceAtSale);
        }
      }

      // 6. Update totalAmount in the Order
      return tx.order.update({
        where: { id: order.id },
        data: {
          totalAmount: calculatedTotal,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Adds a single product item to a PENDING order.
   * If the product already exists, merges the quantity and updates pricing to the current DB price.
   * Runs in a transaction, recalculating the order's totalAmount.
   */
  async addSingleOrderItem(orderId: string, dto: AddSingleOrderItemDto, userMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch Order and check status/existence
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} does not exist`);
      }

      // Verify ownership
      if (order.merchantId !== userMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only modify orders belonging to your own merchant'
        );
      }

      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Order items can only be updated for PENDING orders. Current status: ${order.paymentStatus}`
        );
      }

      // 2. Fetch product and check existence
      const product = await tx.product.findUnique({
        where: { id: dto.productId },
      });

      if (!product) {
        throw new NotFoundException(`Product with ID ${dto.productId} does not exist`);
      }

      // Validate product belongs to the merchant
      if (product.merchantId !== order.merchantId) {
        throw new BadRequestException(
          `Product ${product.name} (ID: ${product.id}) does not belong to this merchant`
        );
      }

      // Determine customer price category: Wholesale if customerType is WHOLESALE, else retail
      let isWholesale = false;
      if (order.customerId) {
        const customer = await tx.customer.findUnique({
          where: { id: order.customerId },
        });
        if (customer) {
          isWholesale = customer.customerType === 'WHOLESALE';
        }
      }

      // Resolve price on backend based on wholesale status
      const selectedPrice = isWholesale && Number(product.wholesalePrice) > 0 ? product.wholesalePrice : product.salePrice;

      // Check if product already exists in this order
      const existingItem = await tx.orderItem.findFirst({
        where: {
          orderId: orderId,
          productId: dto.productId,
        },
      });

      if (existingItem) {
        const newQuantity = Number(existingItem.quantity) + Number(dto.quantity);
        await tx.orderItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: newQuantity,
            priceAtSale: selectedPrice,
          },
        });
      } else {
        await tx.orderItem.create({
          data: {
            orderId: orderId,
            productId: dto.productId,
            quantity: dto.quantity,
            priceAtSale: selectedPrice,
          },
        });
      }

      // 3. Recalculate totalAmount
      const remainingItems = await tx.orderItem.findMany({
        where: { orderId: orderId },
      });

      let calculatedTotal = 0;
      for (const oi of remainingItems) {
        calculatedTotal += Number(oi.quantity) * Number(oi.priceAtSale);
      }

      // 4. Update totalAmount in the Order
      return tx.order.update({
        where: { id: orderId },
        data: {
          totalAmount: calculatedTotal,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Deletes an item from a PENDING order by its OrderItem ID.
   * Runs in a transaction, recalculating the order's totalAmount.
   */
  async removeOrderItemByItemId(orderItemId: string, userMerchantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch OrderItem and check existence
      const orderItem = await tx.orderItem.findUnique({
        where: { id: orderItemId },
        include: { order: true },
      });

      if (!orderItem) {
        throw new NotFoundException(`Order item with ID ${orderItemId} does not exist`);
      }

      const order = orderItem.order;

      // 2. Ownership Verification
      if (order.merchantId !== userMerchantId) {
        throw new ForbiddenException(
          'Access denied: You can only modify orders belonging to your own merchant'
        );
      }

      // 3. Validation: Verify order is currently PENDING
      if (order.paymentStatus !== 'PENDING') {
        throw new BadRequestException(
          `Deletion failed: Items can only be removed from PENDING orders. Current status: ${order.paymentStatus}`
        );
      }

      // 4. Delete the OrderItem
      await tx.orderItem.delete({
        where: { id: orderItemId },
      });

      // 5. Recalculate totalAmount
      const remainingItems = await tx.orderItem.findMany({
        where: { orderId: order.id },
      });

      let calculatedTotal = 0;
      if (remainingItems.length > 0) {
        for (const oi of remainingItems) {
          calculatedTotal += Number(oi.quantity) * Number(oi.priceAtSale);
        }
      }

      // 6. Update totalAmount in the Order
      return tx.order.update({
        where: { id: order.id },
        data: {
          totalAmount: calculatedTotal,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    });
  }

  /**
   * Private helper to search for the max Order SKU sequence, increment it,
   * and format it (e.g. O001, O002) for the merchant.
   */
  private async generateOrderSku(tx: any, merchantId: string): Promise<string> {
    const orders = await tx.order.findMany({
      where: { merchantId },
      select: { sku: true },
    });

    let maxNum = 0;
    for (const o of orders) {
      if (o.sku) {
        const match = o.sku.match(/^O(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) {
            maxNum = num;
          }
        }
      }
    }

    const nextNum = maxNum + 1;
    return `O${String(nextNum).padStart(3, '0')}`;
  }
}
