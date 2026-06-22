import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { UpdateRoleDto, AdminPaginationDto } from './dto/admin.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/enums/role.enum';

@Controller('admin')
@Roles(UserRole.ADMIN) // Applies admin-only restriction on all endpoints inside this controller
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /**
   * Retrieves dashboard statistics (revenue, totals, and low stock warnings).
   */
  @Get('stats')
  getStats() {
    return this.adminService.getDashboardStats();
  }

  /**
   * Lists all registered users (paginated).
   */
  @Get('users')
  listUsers(@Query() query: AdminPaginationDto) {
    return this.adminService.listAllUsers(query.page, query.limit);
  }

  /**
   * Promotes or demotes a user's role.
   */
  @Patch('users/:id/role')
  updateUserRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.adminService.updateUserRole(id, dto.role);
  }

  /**
   * Lists all orders placed in the system (paginated).
   */
  @Get('orders')
  listOrders(@Query() query: AdminPaginationDto) {
    return this.adminService.listAllOrders(query.page, query.limit);
  }
}
