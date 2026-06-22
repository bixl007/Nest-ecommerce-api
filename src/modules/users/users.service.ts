import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>
    ) { }

    /**
     * Creates a new user, hashes their password with bcrypt, and saves them.
     */
    async create(dto: CreateUserDto) {
        // Hash password before persisting to DB
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(dto.password, saltRounds);

        const user = this.userRepository.create({
            ...dto,
            password: hashedPassword,
        });

        const savedUser = await this.userRepository.save(user);

        // Destructure to remove the password field from the returned object for security
        const { password, ...result } = savedUser;
        return result;
    }

    /**
     * Find a user by their unique UUID.
     */
    async findById(id: string): Promise<User | null> {
        return this.userRepository.findOne({ where: { id } });
    }

    /**
     * Find a user by their unique UUID and explicitly include the refresh token hash.
     */
    async findByIdWithRefreshToken(id: string): Promise<User | null> {
        return this.userRepository.findOne({
            where: { id },
            select: {
                id: true,
                email: true,
                role: true,
                refreshTokenHash: true,
            },
        });
    }

    /**
     * Find a user by their email address.
     */
    async findByEmail(email: string): Promise<User | null> {
        return this.userRepository.findOne({ where: { email } });
    }

    /**
     * Helper to find a user and explicitly select their password for credential verification.
     */
    async findByEmailWithPassword(email: string): Promise<User | null> {
        return this.userRepository.findOne({
            where: { email },
            // Selecting password and role explicitly for credential verification
            select: {
                id: true,
                email: true,
                password: true,
                role: true,
            },
        });
    }

    /**
     * Updates the user's refresh token hash in the database.
     * Storing a hashed version prevents database leaks from compromising active user sessions.
     */
    async updateRefreshToken(userId: string, refreshTokenHash: string | null): Promise<void> {
        await this.userRepository.update(userId, { refreshTokenHash });
    }
}
