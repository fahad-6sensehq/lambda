import { Injectable } from '@nestjs/common';
import { PdfHelper } from 'pdf.helper';

@Injectable()
export class AppService {
    async generateReport(body: any): Promise<any> {
        const pdfHelper = PdfHelper.getInstance();
        return await pdfHelper.generatePortfolioPdf(body);
    }
}
