import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
    try {
        const app = await NestFactory.create(AppModule, { cors: true });

        const cookieParser = require('cookie-parser').default || require('cookie-parser');
        const compression = require('compression').default || require('compression');

        app.useGlobalPipes(new ValidationPipe());
        app.use(cookieParser());
        app.use(compression());
        app.enableCors();

        const port = 4040;
        await app.listen(port);

        console.log(`
    ================================
    🚀 Application Configuration 🚀
    ================================
          PORT         : ${port}
    ================================
    `);
    } catch (error) {
        console.error(`❌ Application startup aborted due to ${error?.message}`);
        process.exit(1);
    }
}

bootstrap();
