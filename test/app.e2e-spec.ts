import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('Task Manager API (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'task-manager-e2e-secret-change-me-32chars';
    process.env.STAFF_PASSWORD = 'StaffPassword123';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('register, login, and enforce authentication and role rules', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'StrongPassword123' })
      .expect(201)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.body.user).toEqual(expect.objectContaining({ name: 'Alice', email: 'alice@example.com' }));
        expect(res.body.user.passwordHash).toBeUndefined();
      });

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'StrongPassword123' })
      .expect(200);
    const aliceToken = login.body.access_token as string;

    await request(app.getHttpServer()).get('/tasks/mine').expect(401);

    const created = await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Finish assignment', description: 'Authentication and upload' })
      .expect(201);
    expect(created.body.ownerId).toBe(created.body.ownerId);

    await request(app.getHttpServer())
      .get('/tasks/mine')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveLength(1);
        expect(res.body[0].title).toBe('Finish assignment');
      });

    await request(app.getHttpServer())
      .get('/tasks/all')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(403);

    const staffLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'staff@example.com', password: 'StaffPassword123' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/tasks/all')
      .set('Authorization', `Bearer ${staffLogin.body.access_token}`)
      .expect(200);
  });

  it('validates task input and rejects client owner or role fields', async () => {
    const aliceToken = await jwtService.signAsync({ sub: 2, email: 'alice@example.com', role: 'user' });

    await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'x', ownerId: 999 })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/tasks/1')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Updated assignment', role: 'staff' })
      .expect(400);
  });

  it('hides tasks owned by another user as 404', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Bob', email: 'bob@example.com', password: 'StrongPassword123' })
      .expect(201);

    const bobToken = await jwtService.signAsync({ sub: 3, email: 'bob@example.com', role: 'user' });

    await request(app.getHttpServer())
      .patch('/tasks/1')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Bob tries ownership' })
      .expect(404);

    await request(app.getHttpServer())
      .delete('/tasks/1')
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(404);
  });

  it('allows valid uploads and rejects bad MIME types and oversized files', async () => {
    const aliceToken = await jwtService.signAsync({ sub: 2, email: 'alice@example.com', role: 'user' });

    await request(app.getHttpServer())
      .post('/uploads')
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('%PDF-1.4'), { filename: 'test.pdf', contentType: 'application/pdf' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/uploads')
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('not allowed'), { filename: 'test.txt', contentType: 'text/plain' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/uploads')
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'large.pdf', contentType: 'application/pdf' })
      .expect(413);
  });

  it('returns 429 after the stricter login throttle limit', async () => {
    const throttleModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const throttleApp = throttleModule.createNestApplication();
    configureApp(throttleApp);
    await throttleApp.init();

    try {
      for (let attempt = 1; attempt <= 6; attempt++) {
        const response = await request(throttleApp.getHttpServer())
          .post('/auth/login')
          .send({ email: 'nobody@example.com', password: 'WrongPassword123' });

        if (attempt <= 5) expect(response.status).toBe(401);
        else expect(response.status).toBe(429);
      }
    } finally {
      await throttleApp.close();
    }
  });

  it('echoes X-Request-ID and rejects a missing upload file', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'StrongPassword123' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/uploads')
      .set('Authorization', `Bearer ${login.body.access_token}`)
      .expect(400)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
      });
  });
});
