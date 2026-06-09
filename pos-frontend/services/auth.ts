import { api } from './api';
import { LoginCredentials, LoginResponse } from './types';

export const authService = {
  /**
   * Submits user credentials to retrieve a JWT token and user info.
   */
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    // Calling POST /api/auth/login directly on the backend
    const response = await api.post<LoginResponse>('/api/auth/login', credentials);
    return response.data;
  },

  /**
   * Logs out the user client-side and redirects to login page.
   */
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  },

  /**
   * Utility to check if user is authenticated client-side.
   */
  isAuthenticated: (): boolean => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('token');
    }
    return false;
  },

  /**
   * Get cached user info.
   */
  getCurrentUser: () => {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          return JSON.parse(userStr);
        } catch {
          return null;
        }
      }
    }
    return null;
  }
};
