import { Controller, Post, Body, UseGuards, Req, ForbiddenException, Get, Patch, Param } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Controller('api/products')
@UseGuards(AuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Roles('OWNER')
  async createProduct(@Body() createProductDto: CreateProductDto, @Req() req: any) {
    const owner = req.user;

    // 1. Verify owner has a merchant associated
    if (!owner.merchantId) {
      throw new ForbiddenException('Access denied: Owner is not associated with any merchant yet');
    }

    // 2. Ownership Verification: Ensure merchantId in request body matches owner's merchantId
    if (createProductDto.merchantId !== owner.merchantId) {
      throw new ForbiddenException(
        'Access denied: You can only create products for your own merchant'
      );
    }

    return this.productsService.createProduct(createProductDto);
  }

  @Get()
  @Roles('OWNER', 'LABOR')
  async getProducts(@Req() req: any) {
    const user = req.user;

    if (!user.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.productsService.getProducts(user.merchantId);
  }

  @Patch(':productId')
  @Roles('OWNER')
  async updateProduct(
    @Param('productId') productId: string,
    @Body() updateProductDto: UpdateProductDto,
    @Req() req: any
  ) {
    const owner = req.user;

    if (!owner.merchantId) {
      throw new ForbiddenException('Access denied: Owner is not associated with any merchant yet');
    }

    return this.productsService.updateProduct(productId, updateProductDto, owner.merchantId);
  }
}
