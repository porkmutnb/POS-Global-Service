import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new product for a merchant.
   * Performs price validation and auto-generates productCode/SKU in a transaction.
   */
  async createProduct(dto: CreateProductDto) {
    // 1. Business Logic Price Validation: basePrice < wholesalePrice < salePrice
    if(dto.wholesalePrice ==0 && dto.salePrice == 0 && dto.basePrice == 0) {
      throw new BadRequestException(
          `Wholesale price (${dto.wholesalePrice}) or sale price (${dto.salePrice}) and base price (${dto.basePrice}) cannot be 0.`
        );
    }else {
      if(dto.basePrice > 0 && dto.wholesalePrice > 0 && dto.salePrice > 0) {
        if (dto.basePrice >= dto.wholesalePrice) {
          throw new BadRequestException(`Wholesale price (${dto.wholesalePrice}) must be greater than base price (${dto.basePrice})`); // ราคาขายส่งต้องมากกว่าราคาทุน (Base Price)
        }
        if (dto.wholesalePrice >= dto.salePrice) {
          throw new BadRequestException(`sale price (${dto.salePrice}) must be greater than Wholesale price (${dto.wholesalePrice})`); // ราคาขายปลีกต้องมากกว่าราคาขายส่ง
        }
      }
    }

    return this.prisma.$transaction(async (tx) => {
      // 2. Retrieve merchant and its merchantCode
      const merchant = await tx.merchant.findUnique({
        where: { id: dto.merchantId },
      });

      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${dto.merchantId} does not exist`);
      }

      // 3. Generate productCode and SKU
      const { productCode, sku } = await this.generateSku(
        tx,
        dto.merchantId,
        merchant.merchantCode
      );

      // 4. Create and save the product
      return tx.product.create({
        data: {
          merchantId: dto.merchantId,
          name: dto.name,
          productCode,
          sku,
          unitType: dto.unitType || 'pcs',
          basePrice: dto.basePrice,
          salePrice: dto.salePrice,
          wholesalePrice: dto.wholesalePrice,
        },
      });
    });
  }

  /**
   * Private helper to search for the max productCode sequence, increment it,
   * and combine it with merchantCode to produce a unique SKU.
   */
  private async generateSku(
    tx: any,
    merchantId: string,
    merchantCode: string
  ): Promise<{ productCode: string; sku: string }> {
    // a. Retrieve all products for the merchant to find the max productCode
    const products = await tx.product.findMany({
      where: { merchantId },
      select: { productCode: true },
    });

    let maxNum = 0;
    for (const p of products) {
      const match = p.productCode.match(/^P(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) {
          maxNum = num;
        }
      }
    }

    const nextNum = maxNum + 1;
    const productCode = `P${String(nextNum).padStart(3, '0')}`;

    // b. Form SKU as: {merchantCode}-{productCode} (e.g. M001-P001)
    const sku = `${merchantCode}-${productCode}`;

    return { productCode, sku };
  }

  /**
   * Lists all products for a merchant.
   */
  async getProducts(merchantId: string) {
    return this.prisma.product.findMany({
      where: { merchantId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Updates an existing product's fields.
   * Verifies the product exists and belongs to the owner's merchantId.
   * Performs partial price validation.
   */
  async updateProduct(productId: string, dto: UpdateProductDto, ownerMerchantId: string) {
    // 1. Fetch product
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${productId} does not exist`);
    }

    // 2. Ownership Verification: Ensure product belongs to the owner's merchant
    if (product.merchantId !== ownerMerchantId) {
      throw new ForbiddenException(
        'Access denied: You do not have permission to edit products belonging to another merchant'
      );
    }

    // 3. Price Validation: Merge inputs with DB states for validation
    const basePrice = dto.basePrice !== undefined ? dto.basePrice : Number(product.basePrice);
    const salePrice = dto.salePrice !== undefined ? dto.salePrice : Number(product.salePrice);
    const wholesalePrice = dto.wholesalePrice !== undefined ? dto.wholesalePrice : Number(product.wholesalePrice);

    if (wholesalePrice === 0 && salePrice === 0 && basePrice === 0) {
      throw new BadRequestException('Wholesale price, sale price, or base price cannot all be 0.');
    }

    if (basePrice > 0 && wholesalePrice > 0 && salePrice > 0) {
      if (basePrice >= wholesalePrice) {
        throw new BadRequestException(
          `Wholesale price (${wholesalePrice}) must be greater than cost (base price: ${basePrice})`
        );
      }
      if (wholesalePrice >= salePrice) {
        throw new BadRequestException(
          `Retail price (${salePrice}) must be greater than wholesale price (${wholesalePrice})`
        );
      }
    }

    // 4. Perform update
    return this.prisma.product.update({
      where: { id: productId },
      data: {
        name: dto.name,
        unitType: dto.unitType,
        basePrice: dto.basePrice,
        salePrice: dto.salePrice,
        wholesalePrice: dto.wholesalePrice,
      },
    });
  }
}
