import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('/metrics (GET)', () => {
    return request(app.getHttpServer())
      .get('/metrics')
      .expect(200)
      .expect((res) => {
        expect(res.text).toContain('# HELP');
        expect(res.text).toContain('# TYPE');
      });
  });

  it('/items (GET) should return paginated empty result initially', () => {
    return request(app.getHttpServer())
      .get('/items')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('data');
        expect(res.body).toHaveProperty('pagination');
        expect(Array.isArray(res.body.data)).toBe(true);
      });
  });

  it('/items (GET) with pagination query', () => {
    return request(app.getHttpServer())
      .get('/items?page=1&limit=5')
      .expect(200)
      .expect((res) => {
        expect(res.body.pagination.page).toBe(1);
        expect(res.body.pagination.limit).toBe(5);
      });
  });

  afterAll(async () => {
    await app.close();
  });
});