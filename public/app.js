const form = document.getElementById('convertForm');
const submitBtn = document.getElementById('submitBtn');
const result = document.getElementById('result');
const resultMsg = document.getElementById('resultMsg');
const downloadLink = document.getElementById('downloadLink');
const error = document.getElementById('error');

function showError(msg) {
  error.textContent = msg;
  error.classList.remove('hidden');
  result.classList.add('hidden');
}

function hideError() {
  error.classList.add('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();
  result.classList.add('hidden');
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
    const filename =
      res.headers.get('content-disposition')?.match(/filename="(.+)"/)?.[1] ||
      'converted-file';
    const url = URL.createObjectURL(blob);

    downloadLink.href = url;
    downloadLink.download = filename;
    resultMsg.textContent = `Ready: ${filename}`;
    result.classList.remove('hidden');
  } catch (err) {
    showError(err.message || 'Conversion failed');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Convert';
  }
});
