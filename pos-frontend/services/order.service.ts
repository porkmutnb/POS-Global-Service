import { api } from './api';
import { Order } from './types';

export interface CreateOrderData {
  merchantId: string;
  customerId?: string;
  guestName?: string;
  guestPhone?: string;
}

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface AddOrderItemsData {
  orderId: string;
  items: OrderItemInput[];
}

export const orderService = {
  /**
   * Initializes a new order in PENDING status.
   */
  createOrder: async (data: CreateOrderData): Promise<Order> => {
    const response = await api.post<Order>('/api/orders', data);
    return response.data;
  },

  /**
   * Adds multiple items to a PENDING order.
   */
  addOrderItems: async (data: AddOrderItemsData): Promise<Order> => {
    const response = await api.post<Order>('/api/orders/items', data);
    return response.data;
  },

  /**
   * Sequential workflow: Creates an order, then adds items to it.
   */
  createOrderWithItems: async (
    orderData: CreateOrderData,
    items: OrderItemInput[]
  ): Promise<Order> => {
    // 1. Create the empty order
    const order = await orderService.createOrder(orderData);

    // 2. Add the order items using the newly created order ID
    const updatedOrder = await orderService.addOrderItems({
      orderId: order.id,
      items,
    });

    return updatedOrder;
  },
};
