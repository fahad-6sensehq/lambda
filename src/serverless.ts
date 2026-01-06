import serverlessExpress from '@codegenie/serverless-express';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

let server;

async function bootstrap() {
    try {
        process.env.NO_COLOR = 'true';

        const app = await NestFactory.create(AppModule, { cors: true });

        const cookieParser = require('cookie-parser').default || require('cookie-parser');
        const compression = require('compression').default || require('compression');

        app.useGlobalPipes(new ValidationPipe());
        app.use(cookieParser());
        app.use(compression());
        app.enableCors();

        await app.init();

        const expressApp = app.getHttpAdapter().getInstance();
        return serverlessExpress({ app: expressApp });
    } catch (error) {
        console.error(`❌ Application startup aborted due to: ${error?.message}`);
        process.exit(1);
    }
}

export const handler = async (event, context, callback) => {
    server = server ?? (await bootstrap());
    return server(event, context, callback);
};
