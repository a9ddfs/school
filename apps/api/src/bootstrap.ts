import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { RedisStreamsIoAdapter } from './modules/realtime/adapters/redis-streams-io.adapter.js';
import { RealtimeService } from './modules/realtime/realtime.service.js';

export function configureApp(app: INestApplication) {
  const configService = app.get(ConfigService);
  const corsOrigin = configService.getOrThrow<string>('CORS_ORIGIN');

  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  if (configService.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Question Bank Platform API')
      .setDescription(
        'API for the ministerial question bank educational platform.',
      )
      .setVersion('0.1.0')
      .addBearerAuth()
      .addTag('Health')
      .addTag('Auth')
      .addTag('Catalog')
      .addTag('Challenges')
      .addTag('Matchmaking')
      .addTag('Exams')
      .addTag('Profile')
      .addTag('Favorites')
      .addTag('Progress')
      .addTag('Ministerial Models')
      .addTag('Admin Ministerial Models')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}

export function logStartup(port: number) {
  const logger = new Logger('Bootstrap');
  logger.log(`API: http://localhost:${port}/api/v1`);
  if (process.env.NODE_ENV !== 'production') {
    logger.log(`Swagger: http://localhost:${port}/api/docs`);
  }
}

export async function configureRealtimeAdapter(app: INestApplication) {
  const configService = app.get(ConfigService);
  const realtimeService = app.get(RealtimeService);
  const adapter = new RedisStreamsIoAdapter(
    app,
    configService,
    realtimeService,
  );
  await adapter.connectToRedis();
  app.useWebSocketAdapter(adapter);

  app.enableShutdownHooks();
  const closeAdapter = async () => {
    await adapter.close();
  };

  process.once('SIGINT', () => {
    void closeAdapter();
  });
  process.once('SIGTERM', () => {
    void closeAdapter();
  });

  return adapter;
}
