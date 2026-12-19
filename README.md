# MD-File-Converter

A webpage for converting Markdown (`.md`) files into **HTML**, **PDF**, and **DOCX**.

## Features

- Upload a `.md` file **or paste Markdown text** directly into the page
- **Live preview** of the converted output before downloading
- **Dark mode** toggle (remembers your preference)
- Two-column layout: form on the left, preview on the right (stacks on mobile)
- Convert to **HTML** (full Markdown rendering via [marked](https://marked.js.org))
- Convert to **PDF** (rich rendering via [Puppeteer](https://pptr.dev/) → Chromium, preserves headings, lists, code blocks, bold/italic)
- Convert to **DOCX** (via [docx](https://docx.js.org/))
- Download the converted file immediately

## Supported formats

- **Input:** Markdown (`.md`) or pasted text
- **Output:** `.html`, `.pdf`, `.docx`

## Usage

```sh
cd <your-project-folder>
npm install   # install dependencies (express, multer, marked, puppeteer, docx)
node server.js
```

Then open `http://localhost:3000`, upload a `.md` file or paste Markdown, pick a format, and click **Convert** to download.

## Project structure

- `server.js` — Express server (`GET /` serves the page, `POST /convert` converts and returns the file)
- `public/index.html` — upload/paste form
- `public/style.css` — styling
- `public/app.js` — submits the form and triggers the browser download
- `uploads/`, `output/` — temp dirs (created at runtime, gitignored)

## Status

Complete — HTML, PDF, and DOCX conversion verified end to end.
