import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { UpdateMerchantDto } from './dto/update-merchant.dto';

@Injectable()
export class MerchantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new merchant store and links it to the calling OWNER user.
   * Runs atomically in a Prisma transaction.
   */
  async createMerchant(dto: CreateMerchantDto, ownerId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Verify owner exists and check if already associated with a merchant
      const owner = await tx.user.findUnique({
        where: { id: ownerId },
      });

      if (!owner) {
        throw new BadRequestException('Owner user not found');
      }

      if (owner.merchantId) {
        throw new BadRequestException('Owner is already associated with a merchant');
      }

      // 2. Generate merchantCode (e.g. M001, M002) based on database count
      const merchantCount = await tx.merchant.count();
      const nextNum = merchantCount + 1;
      const merchantCode = `M${String(nextNum).padStart(3, '0')}`;

      // 3. Create the merchant in the database
      const merchant = await tx.merchant.create({
        data: {
          merchantCode,
          storeName: dto.storeName,
          businessType: dto.businessType,
          taxId: dto.taxId,
        },
      });

      // 4. Update the owner's record to connect directly with the new merchant
      await tx.user.update({
        where: { id: ownerId },
        data: { merchantId: merchant.id },
      });

      return merchant;
    });
  }

  /**
   * Retrieves the merchant linked to the owner.
   */
  async getMyMerchant(ownerId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
      include: { merchant: true },
    });

    if (!user) {
      throw new NotFoundException('Owner user not found');
    }

    return user.merchant;
  }

  /**
   * Updates merchant details. Verifies ownership.
   */
  async updateMerchant(id: string, dto: UpdateMerchantDto, ownerId: string) {
    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
    });

    if (!owner) {
      throw new NotFoundException('Owner user not found');
    }

    if (owner.merchantId !== id) {
      throw new BadRequestException('Access denied: You can only update your own merchant');
    }

    return this.prisma.merchant.update({
      where: { id },
      data: {
        storeName: dto.storeName,
        businessType: dto.businessType,
        taxId: dto.taxId,
      },
    });
  }
}
