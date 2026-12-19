const form = document.getElementById('convertForm');
const submitBtn = document.getElementById('submitBtn');
const result = document.getElementById('result');
const resultMsg = document.getElementById('resultMsg');
const downloadLink = document.getElementById('downloadLink');
const previewContent = document.getElementById('previewContent');
const pdfEmbed = document.getElementById('pdfEmbed');
const previewLabel = document.getElementById('previewLabel');
const error = document.getElementById('error');
const empty = document.getElementById('empty');
const themeToggle = document.getElementById('themeToggle');

/* ---------- Dark mode ---------- */
function applyTheme(dark) {
  document.body.classList.toggle('dark', dark);
  themeToggle.checked = dark;
  themeToggle.setAttribute('aria-checked', dark);
}
function loadTheme() {
  const stored = localStorage.getItem('mdc-theme');
  const dark = stored === null ? window.matchMedia('(prefers-color-scheme: dark)').matches : stored === '1';
  applyTheme(dark);
}
themeToggle.addEventListener('change', () => {
  applyTheme(themeToggle.checked);
  localStorage.setItem('mdc-theme', themeToggle.checked ? '1' : '0');
});
loadTheme();

/* ---------- Helpers ---------- */
function showError(msg) {
  error.textContent = msg;
  error.classList.remove('hidden');
  result.classList.add('hidden');
}
function hideError() {
  error.classList.add('hidden');
}

/* ---------- Convert + preview ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();
  result.classList.add('hidden');
  empty.classList.remove('hidden');
  pdfEmbed.classList.add('hidden');
  previewContent.innerHTML = '';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Converting...';

  const fileInput = document.getElementById('file');
  const textInput = document.getElementById('text');
  if (!fileInput.files.length && !textInput.value.trim()) {
    showError('Please upload a .md file or paste Markdown text.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Convert';
    return;
  }

  const formData = new FormData(form);

  try {
    const res = await fetch('/convert', { method: 'POST', body: formData });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Server error (${res.status})`);
    }

    const blob = await res.blob();
    const format = document.getElementById('format').value;
    const filename =
      res.headers.get('content-disposition')?.match(/filename="(.+)"/)?.[1] ||
      `converted.${format}`;
    const url = URL.createObjectURL(blob);

    // Download link
    downloadLink.href = url;
    downloadLink.download = filename;

    // Preview per format
    previewLabel.textContent = `Preview — ${format.toUpperCase()}`;
    if (format === 'pdf') {
      pdfEmbed.classList.remove('hidden');
      pdfEmbed.src = url;
      previewContent.innerHTML = '<p><em>PDF preview above. Use Download to save the file.</em></p>';
    } else if (format === 'html') {
      pdfEmbed.classList.add('hidden');
      const text = await blob.text();
      const bodyMatch = text.match(/<body[^>]*>([\s\S]*)<\/body>/i);
      previewContent.innerHTML = bodyMatch ? bodyMatch[1] : text;
    } else {
      // docx is binary; no client-side preview without an extra library
      pdfEmbed.classList.add('hidden');
      previewContent.innerHTML =
        '<p><em>DOCX preview is not available in the browser. Download the file to open it.</em></p>';
    }

    resultMsg.textContent = `Ready: ${filename}`;
    empty.classList.add('hidden');
    result.classList.remove('hidden');
  } catch (err) {
    showError(err.message || 'Conversion failed');
    empty.classList.remove('hidden');
    result.classList.add('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Convert';
  }
});
