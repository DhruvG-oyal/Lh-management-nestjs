import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // The frontend sends the JWT cookie, so credentials must be allowed.
  app.enableCors({ origin: ['http://localhost:3000'], credentials: true });

  // Fills req.cookies, which JwtAuthGuard reads.
  app.use(cookieParser());

  await app.listen(9000);
  console.log('Server running on port 9000');
}

bootstrap();
