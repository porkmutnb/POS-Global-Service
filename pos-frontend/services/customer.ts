import { api } from './api';
import { Customer, CreateCustomerData } from './types';

export const customerService = {
  /**
   * Retrieves all customers for the current user's merchant.
   */
  getCustomers: async (): Promise<Customer[]> => {
    const response = await api.get<Customer[]>('/api/customers');
    return response.data;
  },

  /**
   * Registers a new customer under the merchant store.
   */
  createCustomer: async (data: CreateCustomerData): Promise<Customer> => {
    const response = await api.post<Customer>('/api/customers', data);
    return response.data;
  }
};
