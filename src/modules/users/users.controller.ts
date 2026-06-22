import { Body, Controller, Post } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from './enums/role.enum';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    /**
     * Admin-only endpoint to create a user.
     * Enforced by the global RolesGuard and Roles decorator.
     */
    @Roles(UserRole.ADMIN)
    @Post()
    create(@Body() dto: CreateUserDto) {
        return this.usersService.create(dto);
    }
}
