import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import puppeteer from 'puppeteer';
import handlebars from 'handlebars';
import chokidar from 'chokidar';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = process.env.REPORT_OUTPUT_DIR || path.join(__dirname, '../../reports/output');
const PDF_DIR = path.join(REPORTS_DIR, 'pdf');

// Ensure directories exist
fs.ensureDirSync(REPORTS_DIR);
fs.ensureDirSync(PDF_DIR);

const app = express();
app.use(cors());
app.use(express.json());

// Handlebars Helpers
handlebars.registerHelper('percentage', (value, total) => {
    return ((value / total) * 100).toFixed(1);
});
handlebars.registerHelper('gt', (a, b) => a > b);

// PDF Generation Logic
async function generatePDF(jsonPath) {
    try {
        console.log(`📄 Processing new report: ${jsonPath}`);
        const data = await fs.readJson(jsonPath);
        const templateHtml = await fs.readFile(path.join(__dirname, 'template.html'), 'utf-8');
        
        const template = handlebars.compile(templateHtml);
        const html = template(data);

        const browser = await puppeteer.launch({
            executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || null,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        
        const pdfName = path.basename(jsonPath).replace('.json', '.pdf');
        const pdfPath = path.join(PDF_DIR, pdfName);
        
        await page.pdf({
            path: pdfPath,
            format: 'A4',
            printBackground: true,
            margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
        });

        await browser.close();
        console.log(`✅ PDF Generated: ${pdfPath}`);
        
        // Mark as processed (optional: move JSON to archive)
        const archiveDir = path.join(REPORTS_DIR, 'archive');
        await fs.ensureDir(archiveDir);
        await fs.move(jsonPath, path.join(archiveDir, path.basename(jsonPath)), { overwrite: true });

    } catch (error) {
        console.error(`❌ PDF Generation Error: ${error.message}`);
    }
}

// Watcher for JSON reports
const watcher = chokidar.watch(REPORTS_DIR, {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    depth: 0
});

watcher.on('add', (filePath) => {
    if (filePath.endsWith('.json')) {
        // Debounce or wait a bit to ensure file is fully written
        setTimeout(() => generatePDF(filePath), 1000);
    }
});

// API Endpoints
app.get('/api/reports', async (req, res) => {
    try {
        const files = await fs.readdir(PDF_DIR);
        const reports = files
            .filter(f => f.endsWith('.pdf'))
            .map(f => ({
                id: f,
                name: f,
                url: `/api/reports/download/${f}`,
                date: fs.statSync(path.join(PDF_DIR, f)).birthtime
            }))
            .sort((a, b) => b.date - a.date);
            
        res.json(reports);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/reports/download/:filename', (req, res) => {
    const filePath = path.join(PDF_DIR, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).send('Report not found');
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'report-engine' });
});

const PORT = 3004;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Report Service listening on http://0.0.0.0:${PORT}`);
    console.log(`👀 Watching for results in: ${REPORTS_DIR}`);
});
