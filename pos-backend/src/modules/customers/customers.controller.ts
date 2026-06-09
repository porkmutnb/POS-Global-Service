import { Controller, Post, Body, UseGuards, Req, ForbiddenException, Get } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Controller('api/customers')
@UseGuards(AuthGuard, RolesGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @Roles('OWNER', 'LABOR')
  async createCustomer(@Body() createCustomerDto: CreateCustomerDto, @Req() req: any) {
    const currentUser = req.user;

    // 1. Verify user has a merchant associated
    if (!currentUser.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    // 2. Ownership Verification: Ensure merchantId in request body matches user's merchantId
    if (createCustomerDto.merchantId !== currentUser.merchantId) {
      throw new ForbiddenException(
        'Access denied: You can only create customers for your own merchant'
      );
    }

    return this.customersService.createCustomer(createCustomerDto);
  }

  @Get()
  @Roles('OWNER')
  async getCustomers(@Req() req: any) {
    const currentUser = req.user;

    if (!currentUser.merchantId) {
      throw new ForbiddenException('Access denied: User is not associated with any merchant yet');
    }

    return this.customersService.getCustomers(currentUser.merchantId);
  }
}
