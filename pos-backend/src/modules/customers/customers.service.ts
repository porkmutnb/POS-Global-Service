import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new customer for a merchant.
   * Runs in a Prisma transaction to ensure safety and support future membership/point actions.
   */
  async createCustomer(dto: CreateCustomerDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Verify merchant exists
      const merchant = await tx.merchant.findUnique({
        where: { id: dto.merchantId },
      });

      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${dto.merchantId} does not exist`);
      }

      // 2. Uniqueness Check: Verify phone number is not duplicate within the same merchantId
      const existingCustomer = await tx.customer.findUnique({
        where: {
          merchantId_phone: {
            merchantId: dto.merchantId,
            phone: dto.phone,
          },
        },
      });

      if (existingCustomer) {
        throw new BadRequestException(
          `Customer with phone number ${dto.phone} already exists in this merchant`
        );
      }

      // 3. Create the customer record
      return tx.customer.create({
        data: {
          merchantId: dto.merchantId,
          name: dto.name,
          phone: dto.phone,
          email: dto.email,
          isMember: dto.isMember !== undefined ? dto.isMember : true,
          customerType: dto.customerType || 'RETAIL',
        },
      });
    });
  }

  /**
   * Lists all customers for a merchant.
   */
  async getCustomers(merchantId: string) {
    return this.prisma.customer.findMany({
      where: { merchantId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
