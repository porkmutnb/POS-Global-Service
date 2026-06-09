import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordHelper } from '../../common/helpers/password.helper';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { CreateLaborDto } from './dto/create-labor.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * SuperAdmin creates a new OWNER user.
   */
  async createOwner(dto: CreateOwnerDto) {
    const hashedPassword = await PasswordHelper.hash(dto.password);

    // Verify username uniqueness
    const existingUser = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (existingUser) {
      throw new BadRequestException('Username is already taken');
    }

    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        password: hashedPassword,
        email: dto.email,
        role: 'OWNER',
      },
    });

    const { password, ...result } = user;
    return result;
  }

  /**
   * OWNER creates a new LABOR user.
   * Runs in a Prisma transaction, verifying merchant existence and mapping the direct relation.
   */
  async createLabor(dto: CreateLaborDto, owner: any) {
    // 1. Ensure the calling owner has a merchant associated
    if (!owner.merchantId) {
      throw new BadRequestException('Owner must create a merchant first before adding labor');
    }

    // 2. Prevent the owner from adding labor to other merchants
    if (dto.merchantId !== owner.merchantId) {
      throw new BadRequestException('Access denied: You can only create labor for your own merchant');
    }

    const hashedPassword = await PasswordHelper.hash(dto.password);

    return this.prisma.$transaction(async (tx) => {
      // 3. Validate that merchantId exists in the database
      const merchant = await tx.merchant.findUnique({
        where: { id: dto.merchantId },
      });

      if (!merchant) {
        throw new NotFoundException(`Merchant with ID ${dto.merchantId} does not exist`);
      }

      // 4. Validate username uniqueness within transaction
      const existingUser = await tx.user.findUnique({
        where: { username: dto.username },
      });
      if (existingUser) {
        throw new BadRequestException('Username is already taken');
      }

      // 5. Create labor user with direct relation set in a single statement
      const user = await tx.user.create({
        data: {
          username: dto.username,
          password: hashedPassword,
          email: dto.email,
          role: 'LABOR',
          merchantId: dto.merchantId,
        },
      });

      const { password, ...result } = user;
      return result;
    });
  }

  /**
   * Updates a user's own profile (username, email, password).
   * Validates password change using currentPassword checks, hashes the new password,
   * checks for email/username uniqueness, and updates the record securely.
   */
  async updateProfile(dto: UpdateProfileDto, userId: string) {
    // 1. Fetch user from DB
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};

    // 2. Validate and map username update
    if (dto.username !== undefined && dto.username !== user.username) {
      const existingUser = await this.prisma.user.findUnique({
        where: { username: dto.username },
      });
      if (existingUser) {
        throw new BadRequestException('Username is already taken');
      }
      updateData.username = dto.username;
    }

    // 3. Validate and map email update
    if (dto.email !== undefined && dto.email !== user.email) {
      const existingEmail = await this.prisma.user.findFirst({
        where: { email: dto.email },
      });
      if (existingEmail) {
        throw new BadRequestException('Email is already associated with another account');
      }
      updateData.email = dto.email;
    }

    // 4. Validate and map password update
    if (dto.password !== undefined) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Current password is required to set a new password');
      }

      const isCurrentPasswordValid = await PasswordHelper.compare(dto.currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new UnauthorizedException('Current password is incorrect');
      }

      updateData.password = await PasswordHelper.hash(dto.password);
    }

    // If no changes, return the user metadata directly
    if (Object.keys(updateData).length === 0) {
      const { password, ...result } = user;
      return result;
    }

    // 5. Update user
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    const { password, ...result } = updatedUser;
    return result;
  }

  /**
   * Retrieves the profile metadata of a user by ID.
   * Securely excludes the password field from the returned results.
   */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, ...result } = user;
    return result;
  }

  /**
   * Retrieves all users with role OWNER, joined with their merchant storeName.
   */
  async getOwners() {
    const owners = await this.prisma.user.findMany({
      where: { role: 'OWNER' },
      include: {
        merchant: {
          select: {
            storeName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return owners.map(({ password, ...user }) => user);
  }

  /**
   * Retrieves all users with role LABOR belonging to a specific merchantId.
   */
  async getLaborsByMerchant(merchantId: string) {
    const labors = await this.prisma.user.findMany({
      where: {
        role: 'LABOR',
        merchantId: merchantId,
      },
      orderBy: { createdAt: 'desc' },
    });
    return labors.map(({ password, ...user }) => user);
  }
}
