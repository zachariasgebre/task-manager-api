import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

export type UserRole = 'user' | 'staff';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly users: UserRecord[] = [];

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    await this.seedStaff();
  }

  private async seedStaff() {
    const email = 'staff@example.com';
    if (await this.findByEmail(email)) return;

    const password = this.config.get<string>('STAFF_PASSWORD') ?? 'StaffPassword123';
    await this.create({
      name: 'Seed Staff',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'staff',
    });
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    return this.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  }

  async findById(id: number): Promise<UserRecord | undefined> {
    return this.users.find((user) => user.id === id);
  }

  async create(input: Omit<UserRecord, 'id'>): Promise<UserRecord> {
    const user: UserRecord = { id: this.users.length + 1, ...input };
    this.users.push(user);
    return user;
  }
}
