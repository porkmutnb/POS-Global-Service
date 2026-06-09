import { api } from './api';
import { UserProfileResponse } from './types';

export const userService = {
  /**
   * Fetches the profile of the current logged-in user.
   */
  getProfile: async (): Promise<UserProfileResponse> => {
    const response = await api.get<UserProfileResponse>('/api/users/profile');
    return response.data;
  },

  /**
   * Updates the logged-in user profile fields.
   */
  updateProfile: async (data: {
    username?: string;
    email?: string;
    password?: string;
    currentPassword?: string;
  }): Promise<UserProfileResponse> => {
    const response = await api.patch<UserProfileResponse>('/api/users/profile', data);
    return response.data;
  },

  /**
   * Creates a new store Owner (SUPER_ADMIN role only).
   */
  createOwner: async (data: {
    username: string;
    email?: string;
    password?: string;
  }): Promise<any> => {
    const response = await api.post('/api/users/owner', data);
    return response.data;
  },

  /**
   * Creates a new labor worker linked to Owner's merchant (OWNER role only).
   */
  createLabor: async (data: {
    username: string;
    email?: string;
    password?: string;
    merchantId: string;
  }): Promise<any> => {
    const response = await api.post('/api/users/labor', data);
    return response.data;
  },

  /**
   * Retrieves all store Owners (SUPER_ADMIN role only).
   */
  getOwners: async (): Promise<any[]> => {
    const response = await api.get<any[]>('/api/users/owners');
    return response.data;
  },

  /**
   * Retrieves all labor workers for a specific merchant (OWNER role only).
   */
  getLabors: async (merchantId: string): Promise<any[]> => {
    const response = await api.get<any[]>(`/api/users/labors/merchant/${merchantId}`);
    return response.data;
  }
};
