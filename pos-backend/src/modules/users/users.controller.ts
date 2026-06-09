import { Controller, Post, Body, UseGuards, Req, Patch, Get, Param, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsersService } from './users.service';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { CreateLaborDto } from './dto/create-labor.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('api/users')
@UseGuards(AuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('owner')
  @Roles('SUPER_ADMIN')
  async createOwner(@Body() createOwnerDto: CreateOwnerDto) {
    return this.usersService.createOwner(createOwnerDto);
  }

  @Post('labor')
  @Roles('OWNER')
  async createLabor(@Body() createLaborDto: CreateLaborDto, @Req() req: any) {
    const owner = req.user;
    return this.usersService.createLabor(createLaborDto, owner);
  }

  @Patch('profile')
  async updateProfile(@Body() updateProfileDto: UpdateProfileDto, @Req() req: any) {
    const userId = req.user.id;
    return this.usersService.updateProfile(updateProfileDto, userId);
  }

  @Get('profile')
  async getProfile(@Req() req: any) {
    const userId = req.user.id;
    return this.usersService.getProfile(userId);
  }

  @Get('owners')
  @Roles('SUPER_ADMIN')
  async getOwners() {
    return this.usersService.getOwners();
  }

  @Get('labors/merchant/:merchantId')
  @Roles('OWNER')
  async getLaborsByMerchant(@Param('merchantId') merchantId: string, @Req() req: any) {
    const owner = req.user;
    if (owner.merchantId !== merchantId) {
      throw new ForbiddenException('Access denied: You can only query labor for your own merchant');
    }
    return this.usersService.getLaborsByMerchant(merchantId);
  }
}
