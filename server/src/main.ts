import { createConfiguredNestApp } from './app.factory.js';

async function bootstrap() {
  const { app, configService } = await createConfiguredNestApp();
  const port = configService.get<number>('PORT', 4000);
  await app.listen(port);
}
await bootstrap();
