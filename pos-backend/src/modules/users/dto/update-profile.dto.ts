import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsString({ message: 'Username must be a string' })
  @IsOptional()
  username?: string;

  @IsEmail({}, { message: 'Invalid email format' })
  @IsOptional()
  email?: string;

  @IsString({ message: 'New password must be a string' })
  @MinLength(6, { message: 'New password must be at least 6 characters long' })
  @IsOptional()
  password?: string;

  @IsString({ message: 'Current password must be a string' })
  @IsOptional()
  currentPassword?: string;
}
