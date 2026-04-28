const PDFViewer = (() => {
  let currentObjectURL = null;
  let currentFileName = '';
  let zoom = 100;
  let rotation = 0;

  const dropZone = document.getElementById('pdfDropZone');
  const fileInput = document.getElementById('pdfFileInput');
  const viewerArea = document.getElementById('pdfViewerArea');
  const viewerFrame = document.getElementById('pdfFrame');
  const filenameEl = document.getElementById('pdfFilename');
  const metaEl = document.getElementById('pdfMeta');
  const statusEl = document.getElementById('pdfStatusText');
  const btnDownload = document.getElementById('pdfDownload');
  const btnFullscreen = document.getElementById('pdfFullscreen');
  const btnZoomIn = document.getElementById('pdfZoomIn');
  const btnZoomOut = document.getElementById('pdfZoomOut');
  const zoomLevelEl = document.getElementById('pdfZoomLevel');
  const btnRotate = document.getElementById('pdfRotate');

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function updateTransform() {
    if (viewerFrame) {
      viewerFrame.style.transform = `scale(${zoom / 100}) rotate(${rotation}deg)`;
      viewerFrame.style.width = zoom > 100 ? `${zoom}%` : '100%';
      viewerFrame.style.height = zoom > 100 ? `${zoom}%` : '100%';
    }
    if (zoomLevelEl) zoomLevelEl.textContent = `${zoom}%`;
  }

  function loadFile(file) {
    if (!file || file.type !== 'application/pdf') {
      setStatus('Please open a valid PDF file (.pdf).');
      return;
    }
    if (currentObjectURL) URL.revokeObjectURL(currentObjectURL);
    currentObjectURL = URL.createObjectURL(file);
    currentFileName = file.name;
    filenameEl.textContent = currentFileName;
    metaEl.textContent = formatSize(file.size);
    viewerFrame.src = currentObjectURL + '#toolbar=0&navpanes=0&scrollbar=0';
    viewerArea.classList.add('visible');
    dropZone.style.display = 'none';
    if (btnDownload) btnDownload.disabled = false;
    
    zoom = 100;
    rotation = 0;
    updateTransform();
    
    setStatus(`Loaded: ${currentFileName} — ${formatSize(file.size)}`);
  }

  function download() {
    if (!currentObjectURL) return;
    const a = document.createElement('a');
    a.href = currentObjectURL;
    a.download = currentFileName;
    a.click();
    setStatus('File downloaded.');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      viewerArea.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  function init() {
    if (!dropZone) return;

    fileInput.addEventListener('change', e => {
      const file = e.target.files[0];
      if (file) loadFile(file);
      fileInput.value = '';
    });

    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) loadFile(file);
    });

    if (btnDownload) { 
      btnDownload.disabled = true; 
      btnDownload.addEventListener('click', download); 
    }
    if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);

    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => {
        if (zoom < 300) {
          zoom += 10;
          updateTransform();
        }
      });
    }

    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => {
        if (zoom > 50) {
          zoom -= 10;
          updateTransform();
        }
      });
    }

    if (btnRotate) {
      btnRotate.addEventListener('click', () => {
        rotation = (rotation + 90) % 360;
        updateTransform();
      });
    }
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', PDFViewer.init);
