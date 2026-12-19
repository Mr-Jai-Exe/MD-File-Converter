const express = require('express');
const multer = require('multer');
const marked = require('marked');
const puppeteer = require('puppeteer');
const {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
} = require('docx');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const uploadsDir = path.join(__dirname, 'uploads');
const outputDir = path.join(__dirname, 'output');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

const upload = multer({ dest: uploadsDir });

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function wrapHtml(body) {
  return `<!DOCTYPE html>\n<html>\n<head><meta charset="utf-8"><title>Converted</title></head>\n<body>\n${body}\n</body>\n</html>`;
}

async function pdfFromHtml(html) {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '2cm', right: '2cm', bottom: '2cm', left: '2cm' } });
    return { type: 'pdf', ext: 'pdf', mime: 'application/pdf', content: pdfBuffer };
  } finally {
    await browser.close();
  }
}

function docxFromMarkdown(markdown) {
  const lines = markdown.split('\n');
  const paragraphs = lines.map((line) => {
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      return new Paragraph({
        text,
        heading: level === 1 ? HeadingLevel.TITLE : level === 2 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
      });
    }
    return new Paragraph({
      children: [new TextRun({ text: line })],
    });
  });

  const doc = new Document({
    sections: [{ properties: {}, children: paragraphs }],
  });

  return Packer.toBuffer(doc).then((content) => ({
    type: 'docx',
    ext: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    content,
  }));
}

function convert(markdown, format) {
  const htmlBody = marked.parse(markdown);
  switch (format) {
    case 'html':
      return Promise.resolve({
        type: 'html',
        ext: 'html',
        mime: 'text/html',
        content: wrapHtml(htmlBody),
      });
    case 'pdf':
      return pdfFromHtml(wrapHtml(htmlBody));
    case 'docx':
      return docxFromMarkdown(markdown);
    default:
      return Promise.reject(new Error(`Unsupported format: ${format}`));
  }
}

app.post('/convert', upload.single('file'), async (req, res) => {
  try {
    const format = req.body.format || 'html';
    if (!['html', 'pdf', 'docx'].includes(format)) {
      return res.status(400).json({ error: 'Invalid format' });
    }

    let markdown;
    if (req.file) {
      markdown = fs.readFileSync(req.file.path, 'utf8');
    } else if (req.body.text && req.body.text.trim()) {
      markdown = req.body.text;
    } else {
      return res.status(400).json({ error: 'No file or text provided' });
    }

    const result = await convert(markdown, format);
    const outName = `converted.${result.ext}`;
    const outPath = path.join(outputDir, outName);
    fs.writeFileSync(outPath, result.content);

    res.download(outPath, outName, (err) => {
      if (err) console.error('download error:', err);
      try { fs.unlinkSync(outPath); } catch (_) {}
      if (req.file) {
        try { fs.unlinkSync(req.file.path); } catch (_) {}
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Conversion failed' });
  }
});

app.listen(PORT, () => {
  console.log(`MD-File-Converter listening on http://localhost:${PORT}`);
});
