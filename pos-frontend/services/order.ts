import { api } from './api';
import { Order, DashboardSummary, OrderItem } from './types';

export const orderService = {
  /**
   * Retrieves merchant orders with optional SKU, status, and date range filters.
   */
  getMerchantOrders: async (filters?: {
    sku?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Order[]> => {
    const response = await api.get<Order[]>('/api/orders/merchant', {
      params: filters,
    });
    return response.data;
  },

  /**
   * Fetches financial statistics and order status summaries for the dashboard.
   */
  getDashboard: async (startDate?: string, endDate?: string): Promise<DashboardSummary> => {
    const response = await api.get<DashboardSummary>('/api/orders/dashboard', {
      params: { startDate, endDate },
    });
    return response.data;
  },

  /**
   * Gets details and checkout summary for a specific order.
   */
  getCheckoutSummary: async (orderId: string): Promise<Order> => {
    const response = await api.get<Order>(`/api/orders/${orderId}/checkout-summary`);
    return response.data;
  },

  /**
   * Commits the payment completion for a pending order.
   */
  checkout: async (orderId: string): Promise<Order> => {
    const response = await api.post<Order>(`/api/orders/${orderId}/checkout`);
    return response.data;
  },

  /**
   * Retrieves all items inside a specific order.
   */
  getOrderItems: async (orderId: string): Promise<OrderItem[]> => {
    const response = await api.get<OrderItem[]>(`/api/orders/${orderId}/items`);
    return response.data;
  },

  /**
   * Updates the quantity of a single order item.
   */
  updateOrderItem: async (itemId: string, quantity: number): Promise<Order> => {
    const response = await api.patch<Order>(`/api/orders/items/${itemId}`, { quantity });
    return response.data;
  },

  /**
   * Adds a single product to an order.
   */
  addOrderItem: async (orderId: string, productId: string, quantity: number): Promise<Order> => {
    const response = await api.post<Order>(`/api/orders/${orderId}/items`, { productId, quantity });
    return response.data;
  },

  /**
   * Deletes an item from an order.
   */
  deleteOrderItem: async (itemId: string): Promise<Order> => {
    const response = await api.delete<Order>(`/api/orders/items/${itemId}`);
    return response.data;
  }
};

