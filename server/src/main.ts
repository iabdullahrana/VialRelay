import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: configService.get<string>('CLIENT_ORIGIN', 'http://localhost:5173'),
    credentials: true,
  });

  const port = configService.get<number>('PORT', 4000);
  await app.listen(port);
}
await bootstrap();
