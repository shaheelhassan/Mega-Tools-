const JSONEditorApp = (() => {
  const dropZone = document.getElementById('jsonDropZone');
  const fileInput = document.getElementById('jsonFileInput');
  const editorArea = document.getElementById('jsonEditorArea');
  const codeInput = document.getElementById('jsonCodeInput');
  const lineNumbers = document.getElementById('jsonLineNumbers');
  const statusText = document.getElementById('jsonStatusText');
  const statsText = document.getElementById('jsonStats');
  const btnDownload = document.getElementById('jsonDownload');
  const btnFormat = document.getElementById('jsonFormat');
  const btnMinify = document.getElementById('jsonMinify');
  const filenameEl = document.getElementById('jsonFilename');

  function updateStats() {
    const content = codeInput.value;
    const lines = content.split('\n').length;
    const size = new Blob([content]).size;
    statsText.textContent = `Lines: ${lines} | Size: ${formatBytes(size)}`;
    updateLineNumbers(lines);
    validateJSON(content);
  }

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function updateLineNumbers(count) {
    let html = '';
    for (let i = 1; i <= count; i++) {
        html += `<div>${i}</div>`;
    }
    lineNumbers.innerHTML = html;
  }

  function validateJSON(str) {
    if (!str.trim()) {
        statusText.textContent = 'Ready';
        statusText.className = '';
        return;
    }
    try {
        JSON.parse(str);
        statusText.textContent = 'JSON is Valid';
        statusText.className = '';
    } catch (e) {
        statusText.textContent = 'Invalid JSON: ' + e.message;
        statusText.className = 'error';
    }
  }

  function loadFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        codeInput.value = e.target.result;
        filenameEl.textContent = file.name;
        dropZone.style.display = 'none';
        editorArea.classList.add('active');
        btnDownload.disabled = false;
        updateStats();
        statusText.textContent = `Loaded: ${file.name}`;
    };
    reader.readAsText(file);
  }

  function init() {
    fileInput.addEventListener('change', (e) => loadFile(e.target.files[0]));

    codeInput.addEventListener('input', updateStats);
    
    // Sync scroll
    codeInput.addEventListener('scroll', () => {
        lineNumbers.scrollTop = codeInput.scrollTop;
    });

    btnFormat.addEventListener('click', () => {
        try {
            const obj = JSON.parse(codeInput.value);
            codeInput.value = JSON.stringify(obj, null, 2);
            updateStats();
            statusText.textContent = 'JSON Formatted';
        } catch (err) {
            statusText.textContent = 'Format failed: Invalid JSON';
            statusText.className = 'error';
        }
    });

    btnMinify.addEventListener('click', () => {
        try {
            const obj = JSON.parse(codeInput.value);
            codeInput.value = JSON.stringify(obj);
            updateStats();
            statusText.textContent = 'JSON Minified';
        } catch (err) {
            statusText.textContent = 'Minify failed: Invalid JSON';
            statusText.className = 'error';
        }
    });

    btnDownload.addEventListener('click', () => {
        const blob = new Blob([codeInput.value], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filenameEl.textContent || 'data.json';
        a.click();
        statusText.textContent = 'File downloaded';
    });

    // Drop zone hooks
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        loadFile(e.dataTransfer.files[0]);
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', JSONEditorApp.init);
