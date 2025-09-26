import { randomUUID } from 'crypto';
(global as any).crypto = { randomUUID };

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { loggerConfig } from './config/logger.config';
import * as v8 from 'v8';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: loggerConfig,
  });

  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('TagMe API')
    .setDescription('API para gerenciamento de produtos com upload de imagens')
    .setVersion('1.0')
    .addTag('items', 'Operações relacionadas aos produtos')
    .addTag('metrics', 'Métricas do prometheus')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  try {
    const port = Number(process.env?.PORT) || 3000;
    await app.listen(port);
    console.log(`\n\n🎉 Server started on port: ${port}\n`);
    console.log(` Application is running on: http://localhost:${port}`);
    console.log(` Swagger: http://localhost:${port}/api/docs`);
    console.log(` Metrics endpoint: http://localhost:${port}/metrics`);

    setTimeout(() => {
      const mem = process.memoryUsage();
      for (const key in mem) {
        console.log(
          `Memory: ${key} ${
            Math.round((mem[key] / 1024 / 1024) * 100) / 100
          } MB`,
        );
      }

      console.log('node options:', process.execArgv);
      console.log(
        'V8 heap limit: %d MB',
        v8.getHeapStatistics().heap_size_limit / (1024 * 1024),
      );
    }, 1);
  } catch (err) {
    console.error(`\n\n❌ [Server error] Failed to start server:\n`, err, `\n`);
  }

  
}

bootstrap();