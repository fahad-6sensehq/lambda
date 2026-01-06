import { ChartConfiguration } from 'chart.js';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';
import PDFDocument from 'pdfkit';

export class PdfHelper {
    private static instance: PdfHelper;
    private constructor() {}
    static getInstance(): PdfHelper {
        PdfHelper.instance = PdfHelper.instance || new PdfHelper();
        return PdfHelper.instance;
    }

    async renderLineChart(canvas: any, title: string, labels: string[], data: number[]): Promise<Buffer> {
        const config: ChartConfiguration<'line'> = {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: title,
                        data,
                        backgroundColor: '#000000',
                        borderColor: '#000000',
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        spanGaps: true, // Connect points even when there are null values
                    },
                ],
            },
            options: {
                plugins: {
                    legend: { display: false },
                    title: { display: false },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            font: {
                                family: 'DejaVu Sans',
                                size: 12,
                            },
                        },
                    },
                    y: {
                        grid: { display: true },
                        beginAtZero: true,
                        ticks: {
                            font: {
                                family: 'DejaVu Sans',
                                size: 12,
                            },
                        },
                    },
                },
                responsive: false,
                animation: false,
            },
        };

        return canvas.renderToBuffer(config); // PNG buffer
    }

    async renderMultiLineChart(
        canvas: any,
        labels: string[],
        datasets: { label: string; data: (number | null)[]; color: string }[],
    ): Promise<Buffer> {
        const config: ChartConfiguration<'line'> = {
            type: 'line',
            data: {
                labels,
                datasets: datasets.map((dataset) => ({
                    label: dataset.label,
                    data: dataset.data,
                    borderColor: dataset.color,
                    backgroundColor: dataset.color,
                    borderWidth: 2,
                    tension: 0.3,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    spanGaps: true, // Connect points even when there are null values
                })),
            },
            options: {
                plugins: {
                    legend: {
                        display: true,
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 15,
                            font: {
                                family: 'DejaVu Sans',
                                size: 12,
                            },
                        },
                    },
                    title: {
                        display: false,
                    },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            font: {
                                family: 'DejaVu Sans',
                                size: 12,
                            },
                        },
                    },
                    y: {
                        grid: { display: true, color: '#E5E5E5' },
                        beginAtZero: true,
                        ticks: {
                            font: {
                                family: 'DejaVu Sans',
                                size: 12,
                            },
                            stepSize: 1,
                        },
                    },
                },
                responsive: false,
                animation: false,
            },
        };

        return canvas.renderToBuffer(config); // PNG buffer
    }

    constructCompanyAnalysisStructure(
        companyMatrix: any,
        companySummary: any,
    ): { title: string; data: number[]; labels: string[] }[] {
        const structure: { title: string; data: number[]; labels: string[] }[] = [];
        const overallScore = {
            title: 'Overall Score',
            data: companyMatrix.averageScores.map((item: any) => item.average),
            labels: companyMatrix.averageScores.map((item: any) => this.formatMonthLabel(item.month)),
        };
        structure.push(overallScore);
        for (const item of companySummary.data) {
            let valueTitle = '';
            switch (item.title) {
                case 'Ownership':
                    valueTitle = 'ownership';
                    break;
                case 'Expected Return':
                    valueTitle = 'expectedreturn';
                    break;
                case 'Estimated Value':
                    valueTitle = 'estimatedvalue';
                    break;
                default:
                    valueTitle = '';
                    break;
            }
            const data = item.data.map((dataItem: any) => dataItem[valueTitle]);
            const labels = item.data.map((dataItem: any) => this.formatMonthLabel(dataItem.month));
            const title = item.title;
            structure.push({ title, data, labels });
        }
        return structure;
    }

    constructCompanyMatrixStructure(companyMatrix: any): {
        title: string;
        labels: string[];
        datasets: { label: string; data: (number | null)[]; color: string }[];
    }[] {
        const structure: {
            title: string;
            labels: string[];
            datasets: { label: string; data: (number | null)[]; color: string }[];
        }[] = [];

        // Color palettes for different chart types
        const colorPalettes = {
            Traction: ['#000000', '#808080', '#D3D3D3'],
            Market: ['#000000', '#A9A9A9'],
            Capitalization: ['#000000', '#808080', '#D3D3D3'],
            Team: ['#000000', '#808080', '#D3D3D3'],
        };

        for (const item of companyMatrix.data) {
            const title = item.title;
            const labels: string[] = [];
            const datasetMap: Map<string, (number | null)[]> = new Map();

            // Extract all unique metric keys from the data
            const metricKeys = new Set<string>();
            for (const dataPoint of item.data) {
                labels.push(this.formatMonthLabel(dataPoint.month));
                Object.keys(dataPoint).forEach((key) => {
                    if (key !== 'month') {
                        metricKeys.add(key);
                    }
                });
            }

            // Initialize dataset map
            metricKeys.forEach((key) => {
                datasetMap.set(key, []);
            });

            // Populate datasets
            for (const dataPoint of item.data) {
                metricKeys.forEach((key) => {
                    datasetMap.get(key)!.push(dataPoint[key] ?? null);
                });
            }

            // Create datasets array with proper colors
            const datasets: { label: string; data: (number | null)[]; color: string }[] = [];
            const colors = colorPalettes[title as keyof typeof colorPalettes] || ['#000000', '#808080', '#D3D3D3'];
            let colorIndex = 0;

            datasetMap.forEach((data, key) => {
                datasets.push({
                    label: this.capitalizeLabel(key),
                    data,
                    color: colors[colorIndex % colors.length] || '#000000',
                });
                colorIndex++;
            });

            structure.push({
                title,
                labels,
                datasets,
            });
        }

        return structure;
    }

    private formatMonthLabel(month: string): string {
        // Convert "Dec 2024" to "Dec" or keep short format
        const parts = month.split(' ');
        return parts[0] || month; // Return just the month abbreviation or original if split fails
    }

    private capitalizeLabel(label: string): string {
        // Convert camelCase or lowercase to proper capitalization
        // e.g., "revenue" -> "Revenue", "investoruality" -> "Investor Quality"
        if (label === 'investoruality') return 'Investor Quality';
        if (label === 'expectedreturn') return 'Expected Return';
        if (label === 'estimatedvalue') return 'Estimated Value';

        // Split camelCase
        const result = label.replace(/([A-Z])/g, ' $1');
        return result.charAt(0).toUpperCase() + result.slice(1);
    }

    private calculateMultiplier(estimatedValue: number, invested: number): number {
        if (invested === 0) {
            return 0;
        }
        return estimatedValue / invested;
    }

    private calculateROI(estimatedValue: number, invested: number): number {
        if (invested === 0) {
            return 0;
        }
        return ((estimatedValue - invested) / invested) * 100;
    }

    private calculateOverallScore(portfolioAnalysis: any[]): number {
        const ANALYSIS_TYPES = ['Traction', 'Market', 'Capitalization', 'Team'];

        if (!portfolioAnalysis || portfolioAnalysis.length === 0) {
            return 0;
        }

        let totalScore = 0;
        let validAnalyses = 0;

        ANALYSIS_TYPES.forEach((analysisType) => {
            const analysis = portfolioAnalysis.find((item) => item.title === analysisType);
            if (analysis && analysis.portfolioMatrix && analysis.portfolioMatrix.length > 0) {
                const analysisScore =
                    analysis.portfolioMatrix.reduce((sum: number, metric: any) => sum + Number(metric.score), 0) /
                    analysis.portfolioMatrix.length;
                totalScore += analysisScore;
                validAnalyses++;
            }
        });

        return validAnalyses > 0 ? totalScore / validAnalyses : 0;
    }

    private formatCurrency(value: number): string {
        if (!value) return '-';
        if (value >= 1000000) {
            return `$ ${(value / 1000000).toFixed(1)}M`;
        } else if (value >= 1000) {
            return `$ ${(value / 1000).toFixed(1)}K`;
        }
        return `$ ${value.toFixed(2)}`;
    }

    private formatPercentage(value: number): string {
        if (!value) return '-';
        return `${value.toFixed(3)}%`;
    }

    private formatMultiplier(value: number): string {
        if (!value) return '-';
        return `${value.toFixed(1)}x`;
    }

    private formatScore(value: number): string {
        if (!value) return '0.0/5.00';
        return `${value.toFixed(1)}/5.00`;
    }

    private drawStatItem(doc: any, x: number, y: number, label: string, value: string): void {
        doc.fontSize(8).fillColor('#888888').text(label, x, y);
        doc.fontSize(10)
            .fillColor('#000000')
            .text(value, x, y + 12);
    }

    private calculateAnalysisScore(analysis: any): number {
        if (!analysis.portfolioMatrix || analysis.portfolioMatrix.length === 0) {
            return 0;
        }
        const totalScore = analysis.portfolioMatrix.reduce((sum: number, metric: any) => sum + Number(metric.score), 0);
        return totalScore / analysis.portfolioMatrix.length;
    }

    async generatePortfolioPdf(body: any): Promise<any> {
        const {
            companyName,
            startDate,
            endDate,
            companyMatrix,
            companySummary,
            exitMatrix,
            companyAnalysis,
            exitAnalysis,
            reserveStrategy,
        } = body;

        if (
            !companyName ||
            !startDate ||
            !endDate ||
            !companyMatrix ||
            !companySummary ||
            !exitMatrix ||
            !companyAnalysis ||
            !exitAnalysis ||
            !reserveStrategy
        ) {
            throw new Error('Missing required fields');
        }

        if (
            typeof companyName !== 'string' ||
            typeof startDate !== 'string' ||
            typeof endDate !== 'string' ||
            typeof companyMatrix !== 'object' ||
            typeof companySummary !== 'object' ||
            typeof exitMatrix !== 'object' ||
            typeof companyAnalysis !== 'object' ||
            typeof exitAnalysis !== 'object' ||
            typeof reserveStrategy !== 'object'
        ) {
            throw new Error('Invalid fields');
        }

        const doc = new PDFDocument({ size: 'A4', margin: 40 });
        const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const chunks: Buffer[] = [];
        const canvas = new ChartJSNodeCanvas({ width: 800, height: 250, backgroundColour: '#FCFCFC' });
        const expectedReturn = companySummary.data.find((item: any) => item.title === 'Expected Return');
        const expectedReturnLabels = expectedReturn?.data.map((item: any) => this.formatMonthLabel(item.month));
        const expectedReturnData = expectedReturn?.data.map((item: any) => item.expectedreturn?.toFixed(1));
        const expectedReturnChartBuffer = await this.renderLineChart(
            canvas,
            'Expected Return',
            expectedReturnLabels,
            expectedReturnData,
        );
        let x = doc.page.margins.left;
        let y = 165;

        doc.on('data', (chunk) => chunks.push(chunk as Buffer));
        const resultPromise = new Promise<Buffer>((resolve, reject) => {
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);
        });

        // === Layout ===
        // Header
        doc.fontSize(18).text('Portfolio Company Report');
        doc.moveDown(0.5);
        doc.fontSize(10).text(companyName);
        doc.fontSize(10).fillColor('#666666').text(`From ${startDate} – To ${endDate}`);
        doc.moveDown(3);

        // Exit analysis header
        doc.fontSize(12).fillColor('#000000').text('Exit Analysis Graph');
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, doc.y)
            .lineTo(x + pageWidth, doc.y)
            .stroke();

        doc.moveDown(1);
        // Expected Return Chart
        doc.fontSize(10).text('Expected Return');
        doc.moveDown(0.5);
        doc.image(expectedReturnChartBuffer, x, y + 5, { width: pageWidth });
        doc.moveDown(1);
        y += 180;

        // Exit Analysis Charts
        for (const [index, item] of exitMatrix.entries()) {
            doc.fontSize(10).text(item.title, x, y);

            const labels = item.data.map((dataItem: any) => this.formatMonthLabel(dataItem.month));
            const data = item.data.map((dataItem: any) => dataItem.value);
            const chartBuffer = await this.renderLineChart(canvas, item.title, labels, data);

            doc.image(chartBuffer, x, y + 15, { width: pageWidth / 2 - 10 });
            if (index % 2 === 0) {
                x += 260;
            } else {
                x = doc.page.margins.left;
                y += 100;
            }
            if (y > doc.page.height - doc.page.margins.bottom - 100) {
                doc.addPage();
                y = doc.page.margins.top;
                x = doc.page.margins.left;
            }
        }

        if (x !== doc.page.margins.left) {
            y += 100;
            x = doc.page.margins.left;
        }

        // Line stroke after Exit Analysis Graph section
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y)
            .lineTo(x + pageWidth, y)
            .stroke();

        // Company Analysis Header
        doc.fontSize(12).text('Company Analysis Graph', x, y + 40);
        y += 70;
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 10)
            .lineTo(x + pageWidth, y - 10)
            .stroke();
        const companyAnalysisStructure = this.constructCompanyAnalysisStructure(companyMatrix, companySummary);
        for (const [index, item] of companyAnalysisStructure.entries()) {
            if (y > doc.page.height - doc.page.margins.bottom - 100) {
                doc.addPage();
                y = doc.page.margins.top;
                x = doc.page.margins.left;
            }
            doc.fontSize(10).text(item.title, x, y);
            const chartBuffer = await this.renderLineChart(canvas, item.title, item.labels, item.data);
            doc.image(chartBuffer, x, y + 15, { width: pageWidth / 2 - 10 });
            if (index % 2 === 0) {
                x += 260;
            } else {
                x = doc.page.margins.left;
                y += 100;
            }
        }

        // Reset position for Company Matrix Charts
        if (x !== doc.page.margins.left) {
            y += 100;
            x = doc.page.margins.left;
        }

        // Company Matrix Multi-Line Charts (Traction, Market, Capitalization, Team)
        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        const companyMatrixStructure = this.constructCompanyMatrixStructure(companyMatrix);
        const matrixCanvas = new ChartJSNodeCanvas({ width: 800, height: 300, backgroundColour: '#FCFCFC' });

        for (const [index, item] of companyMatrixStructure.entries()) {
            // Render multi-line chart
            doc.fontSize(10).text(item.title, x, y);
            const chartBuffer = await this.renderMultiLineChart(matrixCanvas, item.labels, item.datasets);
            doc.image(chartBuffer, x, y + 15, { width: pageWidth / 2 - 10 });

            if (index % 2 === 0) {
                x += pageWidth / 2 + 10;
            } else {
                x = doc.page.margins.left;
                y += 120;
            }

            if (y > doc.page.height - doc.page.margins.bottom - 100) {
                doc.addPage();
                y = doc.page.margins.top;
                x = doc.page.margins.left;
            }
        }

        // Company Analysis Summary Section
        if (x !== doc.page.margins.left) {
            y += 120;
            x = doc.page.margins.left;
        }

        // Line stroke after Company Matrix Analysis section
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y)
            .lineTo(x + pageWidth, y)
            .stroke();

        if (y > doc.page.height - doc.page.margins.bottom - 300) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        // Calculate statistics
        const overallScore = this.calculateOverallScore(companyAnalysis.portfolioAnalysis);
        const multiplier = this.calculateMultiplier(companyAnalysis.estimatedValue, companyAnalysis.invested);
        const roi = this.calculateROI(companyAnalysis.estimatedValue, companyAnalysis.invested);

        // Statistics Section
        y += 30;
        doc.fontSize(12).text('Company Analysis', x, y);
        y += 25;
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 10)
            .lineTo(x + pageWidth, y - 10)
            .stroke();
        doc.fontSize(10).text('Statistics', x, y);
        y += 20;

        // Statistics Grid Layout (3 columns x 4 rows)
        const colWidth = pageWidth / 3;
        const rowHeight = 50;
        const startY = y;

        // Row 1
        this.drawStatItem(doc, x, y, 'Overall', this.formatScore(overallScore));
        this.drawStatItem(doc, x + colWidth, y, 'Ownership', this.formatPercentage(companyAnalysis.ownership));
        this.drawStatItem(
            doc,
            x + colWidth * 2,
            y,
            'Initial Investment',
            this.formatCurrency(companyAnalysis.initialInvestment),
        );

        // Row 2
        y += rowHeight;
        this.drawStatItem(doc, x, y, 'Invested', this.formatCurrency(companyAnalysis.invested));
        this.drawStatItem(doc, x + colWidth, y, 'Current NAV', this.formatCurrency(companyAnalysis.currentNav));
        this.drawStatItem(doc, x + colWidth * 2, y, 'Vintage', companyAnalysis.vintage?.title || 'N/A');

        // Row 3
        y += rowHeight;
        this.drawStatItem(doc, x, y, 'Estimated Value', this.formatCurrency(companyAnalysis.estimatedValue));
        this.drawStatItem(
            doc,
            x + colWidth,
            y,
            'Expected Return',
            `${companyAnalysis.expectedReturn?.toFixed(2) || 0}x`,
        );
        this.drawStatItem(doc, x + colWidth * 2, y, 'Multiplier', this.formatMultiplier(multiplier));

        // Row 4
        y += rowHeight;
        this.drawStatItem(doc, x, y, 'ROI %', roi >= 0 ? `+${roi.toFixed(0)}%` : `${roi.toFixed(0)}%`);
        this.drawStatItem(doc, x + colWidth, y, 'Current Stage', companyAnalysis.category || 'N/A');

        // Company Analysis Details (Traction, Market, Capitalization, Team)
        y += rowHeight + 30;

        for (const analysis of companyAnalysis.portfolioAnalysis) {
            if (y > doc.page.height - doc.page.margins.bottom - 150) {
                doc.addPage();
                y = doc.page.margins.top;
                x = doc.page.margins.left;
            }

            // Analysis Title and Subtitle
            doc.fontSize(10)
                .fillColor('#000000')
                .text(analysis.title, x, y, { continued: true })
                .fontSize(9)
                .fillColor('#666666')
                .text(`  ${this.calculateAnalysisScore(analysis).toFixed(1)}`, { width: pageWidth });

            y += 15;
            doc.fontSize(8).fillColor('#888888').text(analysis.subTitle, x, y);
            y += 20;

            // Portfolio Matrix Items
            for (const matrix of analysis.portfolioMatrix) {
                const reasoningHeight = doc.heightOfString(matrix.reasoning || '', { width: pageWidth });
                if (y > doc.page.height - doc.page.margins.bottom - 50 - reasoningHeight) {
                    doc.addPage();
                    y = doc.page.margins.top;
                    x = doc.page.margins.left;
                }

                // Matrix item name and score
                doc.fontSize(8)
                    .fillColor('#000000')
                    .text(matrix.name, x, y, { continued: true })
                    .text(`  ${matrix.score}`, { align: 'left' });

                y += 15;

                doc.fontSize(7).fillColor('#666666').text('Reason', x, y);
                y += 12;
                // Reasoning
                if (matrix.reasoning) {
                    doc.fontSize(8).fillColor('#000000').text(matrix.reasoning, x, y, { width: pageWidth });
                    y += reasoningHeight + 10;
                } else {
                    doc.fontSize(8).fillColor('#000000').text('-', x, y);
                    y += 20;
                }
            }

            y += 15;
        }

        // Line stroke after Company Analysis section
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 5)
            .lineTo(x + pageWidth, y - 5)
            .stroke();

        y += 30;
        // Exit Analysis Section
        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        doc.fontSize(12).fillColor('#000000').text('Exit Analysis', x, y);
        y += 25;
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 10)
            .lineTo(x + pageWidth, y - 10)
            .stroke();

        // Calculate Exit Analysis Statistics
        const totalProbability = exitAnalysis.exitAnalysis.reduce(
            (sum: number, scenario: any) => sum + scenario.probability,
            0,
        );

        // Calculate expected return (probability weighted)
        let expectedReturnWeighted = 0;
        exitAnalysis.exitAnalysis.forEach((scenario: any) => {
            const proceeds = scenario.revenueAtExit * scenario.exitMultiple * (exitAnalysis.ownership / 100);
            const returnMultiple = exitAnalysis.invested > 0 ? proceeds / exitAnalysis.invested : 0;
            expectedReturnWeighted += (scenario.probability / 100) * returnMultiple;
        });

        // Calculate best case (maximum multiplier)
        let bestCase = 0;
        exitAnalysis.exitAnalysis.forEach((scenario: any) => {
            const proceeds = scenario.revenueAtExit * scenario.exitMultiple * (exitAnalysis.ownership / 100);
            const returnMultiple = exitAnalysis.invested > 0 ? proceeds / exitAnalysis.invested : 0;
            if (returnMultiple > bestCase) {
                bestCase = returnMultiple;
            }
        });

        const numberOfScenarios = exitAnalysis.exitAnalysis.length;

        // Total Probability Section
        doc.fontSize(10).fillColor('#000000').text(`Total probability is ${totalProbability}%.`, x, y);
        y += 15;
        doc.fontSize(8)
            .fillColor('#888888')
            .text(
                `The remaining ${100 - totalProbability}% may represent downside scenarios or incomplete analysis.`,
                x,
                y,
            );
        y += 30;

        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        // Statistics Section
        doc.fontSize(10).fillColor('#000000').text('Statistics', x, y);
        y += 20;

        // Statistics Grid (3 columns)
        const statColWidth = pageWidth / 3;
        this.drawStatItem(doc, x, y, 'Expected Return', this.formatMultiplier(expectedReturnWeighted));
        doc.fontSize(7)
            .fillColor('#888888')
            .text('Probability weighted', x, y + 25);

        this.drawStatItem(doc, x + statColWidth, y, 'Best Case', this.formatMultiplier(bestCase));
        doc.fontSize(7)
            .fillColor('#888888')
            .text('Maximum potential', x + statColWidth, y + 25);

        this.drawStatItem(doc, x + statColWidth * 2, y, 'Scenarios', numberOfScenarios.toString());
        doc.fontSize(7)
            .fillColor('#888888')
            .text('Exit paths analyzed', x + statColWidth * 2, y + 25);

        y += 60;

        // Exit Scenarios Section
        doc.fontSize(10).fillColor('#000000').text('Exit Scenarios', x, y);
        y += 25;

        // Display each scenario
        for (const scenario of exitAnalysis.exitAnalysis) {
            if (y > doc.page.height - doc.page.margins.bottom - 150) {
                doc.addPage();
                y = doc.page.margins.top;
                x = doc.page.margins.left;
            }

            const proceeds = scenario.revenueAtExit * scenario.exitMultiple * (exitAnalysis.ownership / 100);
            const returnMultiple = exitAnalysis.invested > 0 ? proceeds / exitAnalysis.invested : 0;

            // Scenario Title and Multiple
            doc.fontSize(8)
                .fillColor('#000000')
                .text(scenario.title, x, y, { continued: true })
                .fontSize(8)
                .fillColor('#000000')
                .text(`    ${this.formatMultiplier(returnMultiple)}`, { align: 'left' });

            y += 20;

            // Scenario Details Grid (4 columns)
            const scenarioColWidth = pageWidth / 5;

            this.drawStatItem(doc, x, y, 'Probability %', `${scenario.probability}%`);
            this.drawStatItem(doc, x + scenarioColWidth, y, 'Exit Year', scenario.exitYear.toString());
            this.drawStatItem(
                doc,
                x + scenarioColWidth * 2,
                y,
                'Revenue at Exit',
                this.formatCurrency(scenario.revenueAtExit),
            );
            this.drawStatItem(doc, x + scenarioColWidth * 3, y, 'Exit Multiple', `${scenario.exitMultiple}x revenue`);

            // y += 35;

            this.drawStatItem(doc, x + scenarioColWidth * 4, y, 'Proceeds', this.formatCurrency(proceeds));

            y += 50;
        }

        // Line stroke after Exit Analysis section
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 5)
            .lineTo(x + pageWidth, y - 5)
            .stroke();

        // Reserve Strategy Section
        y += 30;
        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        doc.fontSize(12).text('Reserve Strategy', x, y);
        y += 25;
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 10)
            .lineTo(x + pageWidth, y - 10)
            .stroke();

        // Calculate recommended allocation (highest multiplier × proRataRights)
        let highestMultiplier = 0;
        if (reserveStrategy.reserveStrategy && reserveStrategy.reserveStrategy.length > 0) {
            highestMultiplier = Math.max(...reserveStrategy.reserveStrategy.map((rule: any) => rule.multiplier || 0));
        }
        const recommendedAllocation = (highestMultiplier * reserveStrategy.proRataRights) / 100;

        // Determine recommendation text based on overall score (using previously calculated overallScore)
        let recommendationText = '';
        if (overallScore >= 4.01) {
            recommendationText =
                'Seek to invest as much as possible into company / explore secondary opportunities as fund matures to enhance IRR';
        } else if (overallScore >= 3.01) {
            recommendationText = 'Participate at pro rata if well priced';
        } else {
            recommendationText =
                'No additional investment unless punitive terms are offered and avoidance of terms make economic sense';
        }

        // Recommendation Section
        doc.fontSize(10).fillColor('#000000').text('Recommendation', x, y);
        y += 20;
        doc.fontSize(8).fillColor('#666666').text(recommendationText, x, y, { width: pageWidth });
        y += 30;

        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        // Statistics Section
        doc.fontSize(10).fillColor('#000000').text('Statistics', x, y);
        y += 20;

        // Statistics Grid (3 columns)
        const reserveColWidth = pageWidth / 3;
        this.drawStatItem(doc, x, y, 'Pro-Rata Rights', this.formatCurrency(reserveStrategy.proRataRights || 0));
        doc.fontSize(7)
            .fillColor('#888888')
            .text('Available for follow-on', x, y + 25);

        this.drawStatItem(
            doc,
            x + reserveColWidth,
            y,
            'Recommended Allocation',
            this.formatCurrency(recommendedAllocation),
        );
        doc.fontSize(7)
            .fillColor('#888888')
            .text(`${highestMultiplier.toFixed(1)}x pro-rata`, x + reserveColWidth, y + 25);

        this.drawStatItem(
            doc,
            x + reserveColWidth * 2,
            y,
            'Current Reserve',
            this.formatCurrency(reserveStrategy.currentReserve || 0),
        );

        y += 60;

        if (y > doc.page.height - doc.page.margins.bottom - 100) {
            doc.addPage();
            y = doc.page.margins.top;
            x = doc.page.margins.left;
        }

        // Strategy Rules Section
        doc.fontSize(10).fillColor('#000000').text('Strategy Rules', x, y);
        y += 25;

        // Display each strategy rule
        if (reserveStrategy.reserveStrategy && reserveStrategy.reserveStrategy.length > 0) {
            for (const rule of reserveStrategy.reserveStrategy) {
                if (y > doc.page.height - doc.page.margins.bottom - 150) {
                    doc.addPage();
                    y = doc.page.margins.top;
                    x = doc.page.margins.left;
                }

                // Rule Title
                doc.fontSize(8).fillColor('#000000').text(rule.title, x, y);
                y += 15;

                // Rule Description
                doc.fontSize(7)
                    .fillColor('#666666')
                    .text(rule.subTitle || '', x, y, { width: pageWidth });
                const textHeight = doc.heightOfString(rule.subTitle || '', { width: pageWidth });
                y += textHeight + 15;

                // Multiplier and Condition (side by side)
                const ruleColWidth = pageWidth / 2;
                this.drawStatItem(doc, x, y, 'Multiplier', `${rule.multiplier}x`);
                this.drawStatItem(doc, x + ruleColWidth, y, 'Condition', rule.condition);

                y += 50;

                // Separator line
                // if (reserveStrategy.reserveStrategy.indexOf(rule) < reserveStrategy.reserveStrategy.length - 1) {
                //     doc.strokeColor('#E5E5E5')
                //         .lineWidth(1)
                //         .moveTo(x, y - 10)
                //         .lineTo(x + pageWidth, y - 10)
                //         .stroke();
                // }
            }
        }

        // Line stroke after Reserve Strategy section
        doc.strokeColor('#E5E5E5')
            .lineWidth(1)
            .moveTo(x, y - 5)
            .lineTo(x + pageWidth, y - 5)
            .stroke();

        doc.end();

        const buffer = await resultPromise;
        // fs.writeFileSync('src/public/portfolio/portfolio-report.pdf', buffer);
        console.log('Portfolio report generated successfully');
        return buffer;
    }
}
