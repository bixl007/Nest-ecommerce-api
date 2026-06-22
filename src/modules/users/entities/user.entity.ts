import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { UserRole } from "../enums/role.enum";

@Entity('users') 
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;
    
    @Column({
        unique: true,
    })
    email: string;

    // The hashed password of the user. Never return this in JSON responses!
    @Column()
    password: string;

    // The user's authorization role. Defaults to standard 'user' role.
    @Column({
        type: 'enum',
        enum: UserRole,
        default: UserRole.USER,
    })
    role: UserRole;

    // We store hashed refresh tokens instead of raw tokens so a database leak
    // cannot be used to immediately impersonate users.
    @Column({
        type: 'varchar',
        nullable: true,
        select: false, // Do not fetch this column by default to avoid accidental exposure
    })
    refreshTokenHash: string | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
