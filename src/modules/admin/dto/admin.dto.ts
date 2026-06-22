import { IsEnum, IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '../../users/enums/role.enum';

export class UpdateRoleDto {
  @IsEnum(UserRole, {
    message: 'Role must be either admin or user',
  })
  @IsNotEmpty({ message: 'Role is required' })
  role: UserRole;
}

export class AdminPaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
