import { Controller, Post, Body, UseGuards, Req, Get, Patch, Param, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { MerchantsService } from './merchants.service';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { UpdateMerchantDto } from './dto/update-merchant.dto';

@Controller('api/merchants')
@UseGuards(AuthGuard, RolesGuard)
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) {}

  @Post()
  @Roles('OWNER')
  async createMerchant(@Body() createMerchantDto: CreateMerchantDto, @Req() req: any) {
    const ownerId = req.user.id;
    return this.merchantsService.createMerchant(createMerchantDto, ownerId);
  }

  @Get('my-merchant')
  @Roles('OWNER')
  async getMyMerchant(@Req() req: any) {
    const ownerId = req.user.id;
    return this.merchantsService.getMyMerchant(ownerId);
  }

  @Patch(':id')
  @Roles('OWNER')
  async updateMerchant(
    @Param('id') id: string,
    @Body() updateMerchantDto: UpdateMerchantDto,
    @Req() req: any
  ) {
    const ownerId = req.user.id;
    const userMerchantId = req.user.merchantId;

    // Strict ownership verification in controller before forwarding
    if (userMerchantId !== id) {
      throw new ForbiddenException('Access denied: You do not have permission to access other merchant accounts');
    }

    return this.merchantsService.updateMerchant(id, updateMerchantDto, ownerId);
  }
}
