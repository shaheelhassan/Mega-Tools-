const XMLViewerApp = (() => {
  const dropZone = document.getElementById('xmlDropZone');
  const fileInput = document.getElementById('xmlFileInput');
  const editorArea = document.getElementById('xmlEditorArea');
  const codeInput = document.getElementById('xmlCodeInput');
  const lineNumbers = document.getElementById('xmlLineNumbers');
  const statusText = document.getElementById('xmlStatusText');
  const statsText = document.getElementById('xmlStats');
  const btnDownload = document.getElementById('xmlDownload');
  const btnFormat = document.getElementById('xmlFormat');
  const btnMinify = document.getElementById('xmlMinify');
  const filenameEl = document.getElementById('xmlFilename');

  function updateStats() {
    const lines = codeInput.value.split('\n').length;
    const size = new Blob([codeInput.value]).size;
    statsText.textContent = `Lines: ${lines} | Size: ${formatBytes(size)}`;
    updateLineNumbers(lines);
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

  function formatXML(xml) {
    let formatted = '';
    let indent = '';
    const tab = '  ';
    xml.split(/>\s*</).forEach((node) => {
      if (node.match(/^\/\w/)) indent = indent.substring(tab.length);
      formatted += indent + '<' + node + '>\r\n';
      if (node.match(/^<?\w[^>]*[^\/]$/) && !node.startsWith('?')) indent += tab;
    });
    return formatted.substring(1, formatted.length - 3);
  }

  function minifyXML(xml) {
    return xml.replace(/>\s*</g, '><').trim();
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
        codeInput.value = formatXML(codeInput.value);
        updateStats();
        statusText.textContent = 'XML Formatted';
      } catch (err) {
        statusText.textContent = 'Formatting failed';
      }
    });

    btnMinify.addEventListener('click', () => {
      codeInput.value = minifyXML(codeInput.value);
      updateStats();
      statusText.textContent = 'XML Minified';
    });

    btnDownload.addEventListener('click', () => {
      const blob = new Blob([codeInput.value], { type: 'text/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filenameEl.textContent || 'document.xml';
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

document.addEventListener('DOMContentLoaded', XMLViewerApp.init);
