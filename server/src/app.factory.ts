import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import { AppModule } from './app.module.js';

export async function createConfiguredNestApp(expressInstance?: Express) {
  const adapter = expressInstance ? new ExpressAdapter(expressInstance) : undefined;
  const app = adapter
    ? await NestFactory.create(AppModule, adapter)
    : await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const rawOrigin = configService.get<string>('CLIENT_ORIGIN', 'http://localhost:5173');
  const allowedOrigins = rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  return { app, configService };
}

let cachedExpressApp: Express | null = null;
let bootstrapPromise: Promise<Express> | null = null;

export async function getServerlessHandler(): Promise<Express> {
  if (cachedExpressApp) {
    return cachedExpressApp;
  }
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const expressApp = express();
      const { app } = await createConfiguredNestApp(expressApp);
      await app.init();
      cachedExpressApp = expressApp;
      return expressApp;
    })();
  }
  return bootstrapPromise;
}
