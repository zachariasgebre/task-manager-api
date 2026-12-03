import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { TasksService } from './tasks.service.js';

describe('TasksService ownership', () => {
  it('creates a task for the verified user and isolates owned tasks', () => {
    const service = new TasksService();
    const task = service.create({ title: 'Own task', description: 'Test' }, 7);

    expect(task.ownerId).toBe(7);
    expect(service.findForUser(7)).toEqual([task]);
    expect(service.findForUser(8)).toEqual([]);
  });

  it('allows a user to update and delete their own task', () => {
    const service = new TasksService();
    service.create({ title: 'Own task' }, 7);

    expect(service.update({ userId: 7, role: 'user' }, 1, { title: 'Updated task' }).title)
      .toBe('Updated task');
    service.remove({ userId: 7, role: 'user' }, 1);
    expect(service.findForUser(7)).toEqual([]);
  });

  it('uses the same 404 for missing and another user\'s task', () => {
    const service = new TasksService();
    service.create({ title: 'Other task' }, 7);

    expect(() => service.update({ userId: 8, role: 'user' }, 1, { title: 'Probe' }))
      .toThrowError(new NotFoundException('Task not found'));
    expect(() => service.remove({ userId: 8, role: 'user' }, 999))
      .toThrowError(new NotFoundException('Task not found'));
  });
});
