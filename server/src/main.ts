import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module.js';

async function bootstrap() {
  console.log('[STARTUP] Starting NestJS...');

  const app = await NestFactory.create(AppModule);
  console.log('[STARTUP] NestJS application created.');

  app.enableCors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  });

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  console.log('[STARTUP] Starting HTTP listener...');

  await app.listen(process.env.PORT ?? 3000);

  console.log('[STARTUP] HTTP listener started.');
}

bootstrap().catch((error) => {
  console.error('[STARTUP FAILED]', error);
  process.exit(1);
});
