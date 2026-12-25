import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Request, Response } from 'express';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';

const FRONTEND_FOLDER = join(__dirname, '../../frontend/dist');
const FRONTEND_PAGES = ['/login', '/logout', '/book', '/requests', '/reqLogs'];

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // On a laptop the frontend runs on port 3000 and sends the JWT cookie,
  // so credentials must be allowed.
  app.enableCors({ origin: ['http://localhost:3000'], credentials: true });

  // Fills req.cookies, which JwtAuthGuard reads.
  app.use(cookieParser());

  // When deployed, this server also serves the built React app. React handles
  // these pages in the browser, so all of them get the same index.html.
  if (existsSync(FRONTEND_FOLDER)) {
    app.useStaticAssets(FRONTEND_FOLDER);
    app.use(FRONTEND_PAGES, (_req: Request, res: Response) =>
      res.sendFile(join(FRONTEND_FOLDER, 'index.html')),
    );
  }

  // Hosting platforms choose the port and pass it in PORT.
  const port = process.env.PORT || 9000;
  await app.listen(port);
  console.log(`Server running on port ${port}`);
}

bootstrap();
