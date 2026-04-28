const PPTViewer = (() => {
  let slides = [];
  let currentSlide = 0;
  let currentFileName = '';
  let fileBlob = null;
  let zipFile = null;

  let history = [];
  let historyIndex = -1;
  const MAX_HISTORY = 60;
  let autoSaveTimer = null;
  const STORAGE_KEY = 'megaTools_ppt_autosave';

  const dropZone = document.getElementById('pptDropZone');
  const fileInput = document.getElementById('pptFileInput');
  const contentArea = document.getElementById('pptContentArea');
  const slidesPanel = document.getElementById('pptSlidesPanel');
  const slideTitle = document.getElementById('pptSlideTitle');
  const slideBody = document.getElementById('pptSlideBody');
  const slideNumEl = document.getElementById('pptSlideNum');
  const slideCard = document.getElementById('pptSlideCard');
  const filenameEl = document.getElementById('pptFilename');
  const metaEl = document.getElementById('pptMeta');
  const statusEl = document.getElementById('pptStatusText');
  const counter = document.getElementById('pptCounter');
  const counter2 = document.getElementById('pptCounter2');
  const btnPrev = document.getElementById('pptPrev');
  const btnNext = document.getElementById('pptNext');
  const btnPrev2 = document.getElementById('pptPrev2');
  const btnNext2 = document.getElementById('pptNext2');
  const btnDownload = document.getElementById('pptDownload');
  const btnFullscreen = document.getElementById('pptFullscreen');
  const btnUndo = document.getElementById('pptUndo');
  const btnRedo = document.getElementById('pptRedo');

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function cloneState() {
    return { slides: JSON.parse(JSON.stringify(slides)), currentFileName, currentSlide };
  }

  function pushHistory() {
    history = history.slice(0, historyIndex + 1);
    history.push(cloneState());
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    updateUndoRedoBtns();
  }

  function updateUndoRedoBtns() {
    if (btnUndo) btnUndo.disabled = historyIndex <= 0;
    if (btnRedo) btnRedo.disabled = historyIndex >= history.length - 1;
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreFromHistory();
    setStatus('Undo');
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreFromHistory();
    setStatus('Redo');
  }

  function restoreFromHistory() {
    const state = history[historyIndex];
    slides = JSON.parse(JSON.stringify(state.slides));
    currentFileName = state.currentFileName;
    currentSlide = state.currentSlide;
    filenameEl.textContent = currentFileName;
    renderSlidesPanel();
    showSlide(currentSlide);
    updateUndoRedoBtns();
  }

  function scheduleAutoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(autoSave, 1500);
  }

  function autoSave() {
    if (slides.length === 0) return;
    try {
      const payload = { fileName: currentFileName, slides, currentSlide, savedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      setStatus('Auto-save failed (storage limit reached)');
    }
  }

  function restoreAutoSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const payload = JSON.parse(raw);
      if (!payload.slides) return false;
      slides = payload.slides;
      currentFileName = payload.fileName || 'restored.pptx';
      currentSlide = payload.currentSlide || 0;
      filenameEl.textContent = currentFileName;
      
      contentArea.classList.add('visible');
      dropZone.style.display = 'none';
      if (btnDownload) btnDownload.disabled = false;

      history = [];
      historyIndex = -1;
      pushHistory();
      renderSlidesPanel();
      showSlide(currentSlide);
      setStatus('Restored from auto-save');
      return true;
    } catch (e) { return false; }
  }

  function parseSlideXML(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const result = { title: '', bullets: [] };

    doc.querySelectorAll('sp').forEach(sp => {
      const phType = sp.querySelector('ph')?.getAttribute('type') || '';
      const isTitle = ['title', 'ctrTitle', 'subTitle'].includes(phType);

      if (isTitle) {
        const txt = Array.from(sp.querySelectorAll('t')).map(t => t.textContent).join(' ').trim();
        if (txt && !result.title) result.title = txt;
      } else {
        sp.querySelectorAll('p').forEach(p => {
          const txt = Array.from(p.querySelectorAll('t')).map(t => t.textContent).join('').trim();
          if (txt) result.bullets.push(txt);
        });
      }
    });

    if (!result.title && result.bullets.length > 0) {
      result.title = result.bullets.shift();
    }

    return result;
  }

  function renderSlidesPanel() {
    if (!slidesPanel) return;
    slidesPanel.innerHTML = '';
    slides.forEach((slide, i) => {
      const thumb = document.createElement('div');
      thumb.className = 'ppt-thumb' + (i === currentSlide ? ' active' : '');
      thumb.innerHTML = `
        <div class="ppt-thumb-title">${slide.title || `Slide ${i + 1}`}</div>
        <div class="ppt-thumb-body">${slide.bullets.slice(0, 3).join(' · ')}</div>
        <span class="ppt-thumb-num">${i + 1}</span>
      `;
      thumb.addEventListener('click', () => showSlide(i));
      slidesPanel.appendChild(thumb);
    });
  }

  function showSlide(idx) {
    if (idx < 0 || idx >= slides.length) return;
    currentSlide = idx;
    const slide = slides[idx];

    if (slideTitle) slideTitle.textContent = slide.title || `Slide ${idx + 1}`;

    if (slideBody) {
      slideBody.innerHTML = '';
      if (slide.bullets.length > 0) {
        const ul = document.createElement('ul');
        slide.bullets.forEach(b => {
          const li = document.createElement('li');
          li.textContent = b;
          ul.appendChild(li);
        });
        slideBody.appendChild(ul);
      }
    }

    const countTxt = `${idx + 1} / ${slides.length}`;
    if (slideNumEl) slideNumEl.textContent = countTxt;
    if (counter) counter.textContent = countTxt;
    if (counter2) counter2.textContent = countTxt;
    
    if (btnPrev) btnPrev.disabled = idx === 0;
    if (btnNext) btnNext.disabled = idx === slides.length - 1;
    if (btnPrev2) btnPrev2.disabled = idx === 0;
    if (btnNext2) btnNext2.disabled = idx === slides.length - 1;

    document.querySelectorAll('.ppt-thumb').forEach((t, i) => t.classList.toggle('active', i === idx));
    slidesPanel?.children[idx]?.scrollIntoView({ block: 'nearest' });

    if (slideCard) {
      slideCard.style.animation = 'none';
      slideCard.offsetHeight;
      slideCard.style.animation = '';
    }
  }

  async function loadFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pptx')) {
      setStatus('Please open a valid PowerPoint file (.pptx).');
      return;
    }
    fileBlob = file;
    currentFileName = file.name;
    filenameEl.textContent = currentFileName;
    setStatus('Parsing slides...');

    try {
      zipFile = await JSZip.loadAsync(file);
      slides = [];

      const slideKeys = Object.keys(zipFile.files)
        .filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k))
        .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));

      for (const key of slideKeys) {
        const xml = await zipFile.files[key].async('text');
        slides.push(parseSlideXML(xml));
      }

      if (slides.length === 0) { setStatus('No slides found in this file.'); return; }

      metaEl.textContent = `${slides.length} slides · ${formatSize(file.size)}`;
      contentArea.classList.add('visible');
      dropZone.style.display = 'none';
      if (btnDownload) btnDownload.disabled = false;

      currentSlide = 0;
      history = [];
      historyIndex = -1;
      pushHistory();
      renderSlidesPanel();
      showSlide(0);
      setStatus(`Loaded: ${currentFileName}`);
      scheduleAutoSave();
    } catch (err) {
      setStatus('Error reading file: ' + err.message);
    }
  }

  function download() {
    if (!fileBlob) return;
    const url = URL.createObjectURL(fileBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFileName;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('File downloaded.');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      contentArea.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  function handleEdit() {
    const newTitle = slideTitle.textContent;
    const newBullets = Array.from(slideBody.querySelectorAll('li')).map(li => li.textContent);
    
    if (JSON.stringify(slides[currentSlide].title) !== JSON.stringify(newTitle) || 
        JSON.stringify(slides[currentSlide].bullets) !== JSON.stringify(newBullets)) {
      slides[currentSlide].title = newTitle;
      slides[currentSlide].bullets = newBullets;
      renderSlidesPanel();
      pushHistory();
      scheduleAutoSave();
    }
  }

  function init() {
    if (!dropZone) return;

    restoreAutoSave();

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

    if (btnPrev) btnPrev.addEventListener('click', () => showSlide(currentSlide - 1));
    if (btnNext) btnNext.addEventListener('click', () => showSlide(currentSlide + 1));
    if (btnPrev2) btnPrev2.addEventListener('click', () => showSlide(currentSlide - 1));
    if (btnNext2) btnNext2.addEventListener('click', () => showSlide(currentSlide + 1));
    
    if (btnDownload) { 
      btnDownload.disabled = true; 
      btnDownload.addEventListener('click', download); 
    }
    if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);
    if (btnUndo) btnUndo.addEventListener('click', undo);
    if (btnRedo) btnRedo.addEventListener('click', redo);

    if (slideTitle) slideTitle.addEventListener('blur', handleEdit);
    if (slideBody) slideBody.addEventListener('blur', handleEdit);

    document.addEventListener('keydown', e => {
      if (!document.getElementById('page-ppt')?.classList.contains('active')) return;
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { 
        if (document.activeElement.getAttribute('contenteditable') === 'true') return;
        e.preventDefault(); 
        showSlide(currentSlide - 1); 
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { 
        if (document.activeElement.getAttribute('contenteditable') === 'true') return;
        e.preventDefault(); 
        showSlide(currentSlide + 1); 
      }
    });

    updateUndoRedoBtns();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', PPTViewer.init);
