import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
    constructor(private readonly appService: AppService) {}

    @Get()
    getReport(): any {
        return { message: 'Report generated successfully' };
    }

    @Post('generate-report')
    async generateReport(@Body() body: any): Promise<any> {
        return await this.appService.generateReport(body);
    }
}
