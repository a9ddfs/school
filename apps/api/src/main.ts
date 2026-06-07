import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  configureApp,
  configureRealtimeAdapter,
  logStartup,
} from './bootstrap.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await configureRealtimeAdapter(app);

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  logStartup(port);
}
void bootstrap();
