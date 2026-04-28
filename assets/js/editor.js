const ImageEditor = (() => {
  let sourceImg = null;
  let canvas = null;
  let ctx = null;
  let currentFileName = '';
  
  // State
  let filters = {
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    blur: 0,
    hue: 0
  };
  
  let rotation = 0;
  let flipH = 1;
  let flipV = 1;

  let history = [];
  let historyIndex = -1;
  const MAX_HISTORY = 30;

  const dropZone = document.getElementById('editorDropZone');
  const fileInput = document.getElementById('editorFileInput');
  const contentArea = document.getElementById('editorContent');
  const canvasEl = document.getElementById('editorCanvas');
  const filenameEl = document.getElementById('editorFilename');
  const metaEl = document.getElementById('editorMeta');
  const statusEl = document.getElementById('editorStatusText');
  const btnDownload = document.getElementById('editorDownload');
  const btnReset = document.getElementById('editorReset');
  const btnUndo = document.getElementById('editorUndo');
  const btnRedo = document.getElementById('editorRedo');

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function pushHistory() {
    const state = JSON.stringify({ filters, rotation, flipH, flipV });
    history = history.slice(0, historyIndex + 1);
    history.push(state);
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    updateUndoRedo();
  }

  function updateUndoRedo() {
    if (btnUndo) btnUndo.disabled = historyIndex <= 0;
    if (btnRedo) btnRedo.disabled = historyIndex >= history.length - 1;
  }

  function applyFilters() {
    if (!sourceImg) return;
    
    // Calculate final dimensions
    const isRotated = (rotation / 90) % 2 !== 0;
    const canvasWidth = isRotated ? sourceImg.height : sourceImg.width;
    const canvasHeight = isRotated ? sourceImg.width : sourceImg.height;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply Filters string
    ctx.filter = `
      brightness(${filters.brightness}%) 
      contrast(${filters.contrast}%) 
      saturate(${filters.saturate}%) 
      grayscale(${filters.grayscale}%) 
      sepia(${filters.sepia}%) 
      blur(${filters.blur}px) 
      hue-rotate(${filters.hue}deg)
    `;

    ctx.save();
    
    // Move to center to rotate
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH, flipV);
    
    ctx.drawImage(sourceImg, -sourceImg.width / 2, -sourceImg.height / 2);
    
    ctx.restore();
    
    // Update labels
    updateLabels();
  }

  function updateLabels() {
    Object.keys(filters).forEach(f => {
      const el = document.getElementById('val' + f.charAt(0).toUpperCase() + f.slice(1));
      if (el) {
        let suffix = '%';
        if (f === 'blur') suffix = 'px';
        if (f === 'hue') suffix = '°';
        el.textContent = filters[f] + suffix;
      }
    });
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      setStatus('Please select an image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      sourceImg = new Image();
      sourceImg.onload = () => {
        currentFileName = file.name;
        filenameEl.textContent = currentFileName;
        metaEl.textContent = `${sourceImg.width}x${sourceImg.height} · ${formatSize(file.size)}`;
        
        dropZone.style.display = 'none';
        contentArea.classList.add('visible');
        btnDownload.disabled = false;
        
        reset();
        setStatus(`Loaded: ${currentFileName}`);
      };
      sourceImg.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function reset() {
    filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0, blur: 0, hue: 0 };
    rotation = 0;
    flipH = 1;
    flipV = 1;
    
    // Reset range inputs
    Object.keys(filters).forEach(f => {
      const input = document.getElementById('filter' + f.charAt(0).toUpperCase() + f.slice(1));
      if (input) input.value = filters[f];
    });

    history = [];
    historyIndex = -1;
    pushHistory();
    applyFilters();
  }

  function download() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'edited_' + currentFileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setStatus('Image saved.');
  }

  function init() {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    fileInput.addEventListener('change', (e) => loadFile(e.target.files[0]));
    
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      loadFile(e.dataTransfer.files[0]);
    });

    // Control listeners
    const rangeInputs = ['Brightness', 'Contrast', 'Saturate', 'Grayscale', 'Sepia', 'Blur', 'Hue'];
    rangeInputs.forEach(f => {
      const input = document.getElementById('filter' + f);
      input.addEventListener('input', (e) => {
        filters[f.toLowerCase()] = e.target.value;
        applyFilters();
      });
      input.addEventListener('change', pushHistory);
    });

    document.getElementById('editRotateL').addEventListener('click', () => { rotation -= 90; applyFilters(); pushHistory(); });
    document.getElementById('editRotateR').addEventListener('click', () => { rotation += 90; applyFilters(); pushHistory(); });
    document.getElementById('editFlipH').addEventListener('click', () => { flipH *= -1; applyFilters(); pushHistory(); });
    document.getElementById('editFlipV').addEventListener('click', () => { flipV *= -1; applyFilters(); pushHistory(); });

    btnDownload.addEventListener('click', download);
    btnReset.addEventListener('click', reset);
    
    btnUndo.addEventListener('click', () => {
      if (historyIndex > 0) {
        historyIndex--;
        const state = JSON.parse(history[historyIndex]);
        filters = state.filters;
        rotation = state.rotation;
        flipH = state.flipH;
        flipV = state.flipV;
        
        // Update inputs
        Object.keys(filters).forEach(f => {
          const input = document.getElementById('filter' + f.charAt(0).toUpperCase() + f.slice(1));
          if (input) input.value = filters[f];
        });
        
        applyFilters();
        updateUndoRedo();
      }
    });

    btnRedo.addEventListener('click', () => {
      if (historyIndex < history.length - 1) {
        historyIndex++;
        const state = JSON.parse(history[historyIndex]);
        filters = state.filters;
        rotation = state.rotation;
        flipH = state.flipH;
        flipV = state.flipV;
        
        Object.keys(filters).forEach(f => {
          const input = document.getElementById('filter' + f.charAt(0).toUpperCase() + f.slice(1));
          if (input) input.value = filters[f];
        });
        
        applyFilters();
        updateUndoRedo();
      }
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', ImageEditor.init);
