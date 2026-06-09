import { Controller, Post, Body, UseGuards, Req, ForbiddenException, Get, Param, Delete, Query, Patch } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { AddOrderItemsDto } from './dto/add-order-items.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { AddSingleOrderItemDto } from './dto/add-single-order-item.dto';

@Controller('api/orders')
@UseGuards(AuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Creates a new empty order.
   * Accessible by OWNER or LABOR.
   */
  @Post()
  @Roles('OWNER', 'LABOR')
  async createOrder(@Body() createOrderDto: CreateOrderDto, @Req() req: any) {
    const user = req.user;

    // 1. Verify user is linked to a merchant
    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    // 2. Ownership Verification: Ensure merchantId in request matches user's merchantId
    if (createOrderDto.merchantId !== user.merchantId) {
      throw new ForbiddenException('Access denied: You can only create orders for your own merchant');
    }

    return this.ordersService.createOrder(createOrderDto);
  }

  /**
   * Adds details to an existing order.
   * Accessible by OWNER or LABOR.
   */
  @Post('items')
  @Roles('OWNER', 'LABOR')
  async addOrderItems(@Body() addOrderItemsDto: AddOrderItemsDto, @Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.addOrderItems(addOrderItemsDto, user.merchantId);
  }

  /**
   * Advanced filter search for merchant orders.
   * Accessible by OWNER only.
   */
  @Get()
  @Roles('OWNER', 'LABOR')
  async filterOrders(@Query() filterOrderDto: FilterOrderDto, @Req() req: any) {
    const user = req.user;

    // 1. Verify user is linked to a merchant
    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.filterOrders(filterOrderDto, user.merchantId);
  }

  @Get('merchant')
  @Roles('OWNER', 'LABOR')
  async getMerchantOrders(@Query() filterOrderDto: FilterOrderDto, @Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.filterOrders(filterOrderDto, user.merchantId);
  }

  @Get('dashboard')
  @Roles('OWNER')
  async getDashboardData(@Query() dashboardQueryDto: DashboardQueryDto, @Req() req: any) {
    const user = req.user;

    // 1. Verify user is linked to a merchant
    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.getDashboardData(dashboardQueryDto, user.merchantId);
  }

  /**
   * Retrieves checkout summary for an order.
   * Accessible by OWNER or LABOR.
   */
  @Get(':orderId/checkout-summary')
  @Roles('OWNER', 'LABOR')
  async getCheckoutSummary(@Param('orderId') orderId: string, @Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.getCheckoutSummary(orderId, user.merchantId);
  }

  /**
   * Completes checkout for an order.
   * Accessible by OWNER only.
   */
  @Post(':orderId/checkout')
  @Roles('OWNER')
  async checkout(@Param('orderId') orderId: string, @Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.checkout(orderId, user.merchantId);
  }

  /**
   * Deletes an item from a pending order and updates total amount.
   * Accessible by OWNER or LABOR.
   */
  @Delete(':orderId/items/:orderDetailId')
  @Roles('OWNER', 'LABOR')
  async removeOrderItem(
    @Param('orderId') orderId: string,
    @Param('orderDetailId') orderItemId: string,
    @Req() req: any
  ) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.removeOrderItem(orderId, orderItemId, user.merchantId);
  }

  /**
   * Retrieves all items inside a specific order.
   * Accessible by OWNER or LABOR.
   */
  @Get(':orderId/items')
  @Roles('OWNER', 'LABOR')
  async getOrderItems(@Param('orderId') orderId: string, @Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.getOrderItems(orderId, user.merchantId);
  }

  /**
   * Updates the quantity of a single item in a PENDING order.
   * Accessible by OWNER or LABOR.
   */
  @Patch('items/:itemId')
  @Roles('OWNER', 'LABOR')
  async updateOrderItem(
    @Param('itemId') orderItemId: string,
    @Body() updateDto: UpdateOrderItemDto,
    @Req() req: any
  ) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.updateOrderItemQuantity(orderItemId, updateDto.quantity, user.merchantId);
  }

  /**
   * Adds a single product item to a PENDING order.
   * Accessible by OWNER or LABOR.
   */
  @Post(':orderId/items')
  @Roles('OWNER', 'LABOR')
  async addSingleOrderItem(
    @Param('orderId') orderId: string,
    @Body() addDto: AddSingleOrderItemDto,
    @Req() req: any
  ) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.addSingleOrderItem(orderId, addDto, user.merchantId);
  }

  /**
   * Deletes an item from a PENDING order by its OrderItem ID.
   * Accessible by OWNER or LABOR.
   */
  @Delete('items/:itemId')
  @Roles('OWNER', 'LABOR')
  async removeOrderItemByItemId(
    @Param('itemId') orderItemId: string,
    @Req() req: any
  ) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.ordersService.removeOrderItemByItemId(orderItemId, user.merchantId);
  }
}
