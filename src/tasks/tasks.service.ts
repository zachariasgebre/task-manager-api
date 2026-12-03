import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

export interface TaskRecord {
  id: number;
  title: string;
  description: string;
  ownerId: number;
  createdAt: Date;
}

export interface AuthenticatedTaskUser {
  userId: number;
  role: 'user' | 'staff';
}

@Injectable()
export class TasksService {
  private readonly tasks: TaskRecord[] = [];

  create(dto: CreateTaskDto, userId: number): TaskRecord {
    const task: TaskRecord = {
      id: this.tasks.length + 1,
      title: dto.title,
      description: dto.description ?? '',
      ownerId: userId,
      createdAt: new Date(),
    };
    this.tasks.push(task);
    return task;
  }

  findForUser(userId: number): TaskRecord[] {
    return this.tasks.filter((task) => task.ownerId === userId);
  }

  findAll(): TaskRecord[] {
    return this.tasks;
  }

  update(user: AuthenticatedTaskUser, id: number, dto: UpdateTaskDto): TaskRecord {
    const task = this.tasks.find((item) => item.id === id && item.ownerId === user.userId);
    if (!task) throw new NotFoundException('Task not found');

    if (dto.title !== undefined) task.title = dto.title;
    if (dto.description !== undefined) task.description = dto.description;
    return task;
  }

  remove(user: AuthenticatedTaskUser, id: number): void {
    const index = this.tasks.findIndex((item) => item.id === id && item.ownerId === user.userId);
    if (index === -1) throw new NotFoundException('Task not found');
    this.tasks.splice(index, 1);
  }
}
