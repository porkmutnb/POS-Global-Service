export interface User {
  id: string;
  username: string;
  role: string;
  merchantId: string | null;
}

export interface LoginCredentials {
  username: string;
  password?: string; // or any validator rules
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export interface UserProfileResponse {
  id: string;
  username: string;
  role: string;
  merchantId: string | null;
  email?: string;
  firstName?: string;
  lastName?: string;
  createdAt?: string;
  updatedAt?: string;
  // Let's allow dynamic fields from the NestJS Prisma structure
  [key: string]: any;
}

export interface Merchant {
  id: string;
  merchantCode: string;
  storeName: string;
  businessType: string;
  taxId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMerchantData {
  storeName: string;
  businessType: string;
  taxId?: string;
}

export interface UpdateMerchantData {
  storeName?: string;
  businessType?: string;
  taxId?: string;
}

export interface Product {
  id: string;
  merchantId: string;
  name: string;
  productCode: string;
  sku: string;
  unitType: string;
  basePrice: number | string;
  salePrice: number | string;
  wholesalePrice: number | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductData {
  merchantId: string;
  name: string;
  unitType?: string;
  basePrice: number;
  salePrice: number;
  wholesalePrice: number;
}

export interface Customer {
  id: string;
  merchantId: string;
  name: string;
  phone: string;
  email: string | null;
  isMember: boolean;
  customerType: string;
  totalPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerData {
  merchantId: string;
  name: string;
  phone: string;
  email?: string;
  isMember?: boolean;
  customerType?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number | string;
  priceAtSale: number | string;
  product?: Product;
}

export interface Order {
  id: string;
  merchantId: string;
  sku: string;
  customerId: string | null;
  customer?: Customer | null;
  guestName: string | null;
  guestPhone: string | null;
  totalAmount: number | string;
  paymentStatus: 'PENDING' | 'COMPLETE' | string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface DashboardSummary {
  statusSummary: {
    PENDING: number;
    COMPLETE: number;
    [key: string]: number;
  };
  financialSummary: {
    totalRevenue: number;
    totalCost: number;
    totalProfit: number;
  };
}
