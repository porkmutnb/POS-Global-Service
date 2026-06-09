import { api } from './api';
import { Merchant, CreateMerchantData, UpdateMerchantData } from './types';

export const merchantService = {
  /**
   * Creates a new store merchant (for OWNER role).
   */
  createMerchant: async (data: CreateMerchantData): Promise<Merchant> => {
    const response = await api.post<Merchant>('/api/merchants', data);
    return response.data;
  },

  /**
   * Retrieves the merchant associated with the logged-in OWNER.
   * Returns null if no merchant has been created yet.
   */
  getMyMerchant: async (): Promise<Merchant | null> => {
    try {
      const response = await api.get<Merchant>('/api/merchants/my-merchant');
      return response.data;
    } catch (error: any) {
      // If no merchant is associated yet, some backend flows might return 404 or empty.
      // Let's handle 404 cleanly by returning null.
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Updates store details for the specified merchant ID.
   */
  updateMerchant: async (id: string, data: UpdateMerchantData): Promise<Merchant> => {
    const response = await api.patch<Merchant>(`/api/merchants/${id}`, data);
    return response.data;
  }
};
