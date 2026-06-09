import { api } from './api';
import { Product, CreateProductData } from './types';

export const productService = {
  /**
   * Retrieves all products for the current user's merchant.
   */
  getProducts: async (): Promise<Product[]> => {
    const response = await api.get<Product[]>('/api/products');
    return response.data;
  },

  /**
   * Creates a new product.
   */
  createProduct: async (data: CreateProductData): Promise<Product> => {
    const response = await api.post<Product>('/api/products', data);
    return response.data;
  },

  /**
   * Updates an existing product's details.
   */
  updateProduct: async (
    productId: string,
    data: Partial<Omit<CreateProductData, 'merchantId'>>
  ): Promise<Product> => {
    const response = await api.patch<Product>(`/api/products/${productId}`, data);
    return response.data;
  }
};
