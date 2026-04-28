const ExcelViewer = (() => {
  let sheetData = {};
  let activeSheet = '';
  let selectedRow = -1;
  let isModified = false;
  let currentFileName = 'untitled.xlsx';

  let history = [];
  let historyIndex = -1;
  const MAX_HISTORY = 60;
  let autoSaveTimer = null;
  const STORAGE_KEY = 'megaTools_excel_autosave';

  const dropZone = document.getElementById('excelDropZone');
  const fileInput = document.getElementById('excelFileInput');
  const tableArea = document.getElementById('excelTableArea');
  const sheetsBar = document.getElementById('excelSheetsBar');
  const tableHead = document.getElementById('excelThead');
  const tableBody = document.getElementById('excelTbody');
  const filenameEl = document.getElementById('excelFilename');
  const metaEl = document.getElementById('excelMeta');
  const statusEl = document.getElementById('excelStatusText');
  const modifiedBadge = document.getElementById('excelModifiedBadge');
  const autoSaveLabel = document.getElementById('excelAutoSaveLabel');
  const btnDeleteRow = document.getElementById('excelDeleteRow');
  const btnAddRow = document.getElementById('excelAddRow');
  const btnAddCol = document.getElementById('excelAddCol');
  const btnDownload = document.getElementById('excelDownload');
  const btnUndo = document.getElementById('excelUndo');
  const btnRedo = document.getElementById('excelRedo');

  function getActive() {
    return sheetData[activeSheet] || { headers: [], data: [] };
  }

  function cloneState() {
    return { activeSheet, sheetData: JSON.parse(JSON.stringify(sheetData)), fileName: currentFileName };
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
    sheetData = JSON.parse(JSON.stringify(state.sheetData));
    activeSheet = state.activeSheet;
    currentFileName = state.fileName;
    filenameEl.textContent = currentFileName;
    markModified(true);
    renderSheetTabs();
    renderTable();
    updateUndoRedoBtns();
    scheduleAutoSave();
  }

  function scheduleAutoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(autoSave, 1500);
  }

  function autoSave() {
    if (!Object.keys(sheetData).length) return;
    try {
      const payload = { fileName: currentFileName, activeSheet, sheetData, savedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (autoSaveLabel) { autoSaveLabel.textContent = `Auto-saved ${time}`; autoSaveLabel.classList.add('show'); }
      markModified(false);
    } catch (e) {
      setStatus('Auto-save failed (storage limit reached)');
    }
  }

  function restoreAutoSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const payload = JSON.parse(raw);
      if (!payload.sheetData) return false;
      sheetData = payload.sheetData;
      activeSheet = payload.activeSheet;
      currentFileName = payload.fileName || 'restored.xlsx';
      filenameEl.textContent = currentFileName;
      history = [];
      historyIndex = -1;
      pushHistory();
      renderSheetTabs();
      renderTable();
      markModified(false);
      const ago = Math.round((Date.now() - payload.savedAt) / 60000);
      setStatus(`Restored from auto-save (${ago < 1 ? 'just now' : ago + ' min ago'})`);
      if (autoSaveLabel) { autoSaveLabel.textContent = 'Restored from auto-save'; autoSaveLabel.classList.add('show'); }
      return true;
    } catch (e) { return false; }
  }

  function markModified(state) {
    isModified = state;
    if (modifiedBadge) modifiedBadge.classList.toggle('show', state);
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function updateMeta() {
    const { headers, data } = getActive();
    if (metaEl) metaEl.textContent = `${data.length} rows × ${headers.length} cols`;
    setStatus(`${currentFileName} — Sheet: ${activeSheet}`);
  }

  function selectRow(idx) {
    selectedRow = idx;
    document.querySelectorAll('#excelTbody tr').forEach((tr, i) => tr.classList.toggle('selected', i === idx));
    if (btnDeleteRow) btnDeleteRow.disabled = idx === -1;
  }

  function renderSheetTabs() {
    if (!sheetsBar) return;
    sheetsBar.innerHTML = '';
    Object.keys(sheetData).forEach(name => {
      const tab = document.createElement('button');
      tab.className = 'excel-tab' + (name === activeSheet ? ' active' : '');
      tab.innerHTML = `<i class="fi fi-rr-table"></i>${name}`;
      tab.addEventListener('click', () => { activeSheet = name; renderSheetTabs(); renderTable(); selectRow(-1); });
      sheetsBar.appendChild(tab);
    });
  }

  function renderTable() {
    if (!tableHead || !tableBody) return;
    const { headers, data } = getActive();
    tableHead.innerHTML = '';
    tableBody.innerHTML = '';

    const headTr = document.createElement('tr');
    const numTh = document.createElement('th');
    numTh.className = 'row-num-header';
    numTh.textContent = '#';
    headTr.appendChild(numTh);

    headers.forEach((h, ci) => {
      const th = document.createElement('th');
      const inner = document.createElement('div');
      inner.className = 'excel-th-inner';

      const label = document.createElement('span');
      label.className = 'excel-th-label';
      label.contentEditable = 'true';
      label.spellcheck = false;
      label.textContent = h;

      let snap = null;
      label.addEventListener('focus', () => { snap = label.textContent; });
      label.addEventListener('blur', () => {
        if (label.textContent !== snap) {
          sheetData[activeSheet].headers[ci] = label.textContent;
          markModified(true);
          pushHistory();
          scheduleAutoSave();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'excel-col-del-btn';
      delBtn.innerHTML = '<i class="fi fi-rr-cross-small"></i>';
      delBtn.title = 'Delete column';
      delBtn.addEventListener('click', e => { e.stopPropagation(); deleteColumn(ci); });

      inner.appendChild(label);
      inner.appendChild(delBtn);
      th.appendChild(inner);
      headTr.appendChild(th);
    });

    tableHead.appendChild(headTr);

    data.forEach((row, ri) => {
      const tr = document.createElement('tr');
      const numTd = document.createElement('td');
      numTd.className = 'row-num';
      numTd.textContent = ri + 1;
      numTd.addEventListener('click', () => selectRow(ri === selectedRow ? -1 : ri));
      tr.appendChild(numTd);

      row.forEach((cell, ci) => {
        const td = document.createElement('td');
        const span = document.createElement('span');
        span.className = 'excel-cell';
        span.contentEditable = 'true';
        span.spellcheck = false;
        span.textContent = cell != null ? String(cell) : '';

        let snap = null;
        span.addEventListener('focus', () => { snap = span.textContent; selectRow(ri); });
        span.addEventListener('blur', () => {
          if (span.textContent !== snap) {
            sheetData[activeSheet].data[ri][ci] = span.textContent;
            markModified(true);
            pushHistory();
            scheduleAutoSave();
          }
        });

        td.appendChild(span);
        tr.appendChild(td);
      });

      tableBody.appendChild(tr);
    });

    tableArea.classList.add('visible');
    dropZone.style.display = 'none';
    updateMeta();
    selectRow(-1);
  }

  function loadFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setStatus('Please open a valid Excel file (.xlsx, .xls) or .csv');
      return;
    }
    currentFileName = file.name;
    filenameEl.textContent = currentFileName;
    setStatus('Loading...');

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        sheetData = {};
        wb.SheetNames.forEach(name => {
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
          if (rows.length === 0) {
            sheetData[name] = { headers: ['Column 1'], data: [] };
          } else {
            sheetData[name] = {
              headers: rows[0].map((h, i) => String(h).trim() || `Column ${i + 1}`),
              data: rows.slice(1).map(r => { while (r.length < rows[0].length) r.push(''); return r.map(c => c != null ? String(c) : ''); })
            };
          }
        });
        activeSheet = wb.SheetNames[0];
        history = [];
        historyIndex = -1;
        pushHistory();
        markModified(false);
        renderSheetTabs();
        renderTable();
        setStatus(`Loaded: ${currentFileName} — ${wb.SheetNames.length} sheet(s)`);
        scheduleAutoSave();
      } catch (err) {
        setStatus('Error reading file: ' + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function addRow() {
    sheetData[activeSheet].data.push(new Array(getActive().headers.length).fill(''));
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    selectRow(getActive().data.length - 1);
    setStatus('Row added.');
  }

  function deleteColumn(ci) {
    const { headers, data } = getActive();
    if (headers.length <= 1) { setStatus('Cannot delete the last column.'); return; }
    headers.splice(ci, 1);
    data.forEach(row => row.splice(ci, 1));
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    setStatus('Column deleted.');
  }

  function deleteRow() {
    if (selectedRow === -1) return;
    sheetData[activeSheet].data.splice(selectedRow, 1);
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    selectRow(-1);
    setStatus('Row deleted.');
  }

  function addColumn() {
    const { headers, data } = getActive();
    headers.push(`Column ${headers.length + 1}`);
    data.forEach(row => row.push(''));
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    setStatus('Column added.');
  }

  function download() {
    try {
      const wb = XLSX.utils.book_new();
      Object.entries(sheetData).forEach(([name, { headers, data }]) => {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([headers, ...data]), name);
      });
      const fname = currentFileName.match(/\.(xlsx|xls|csv)$/i) ? currentFileName : currentFileName.replace(/\.[^.]+$/, '') + '.xlsx';
      XLSX.writeFile(wb, fname);
      markModified(false);
      setStatus('File downloaded.');
    } catch (err) {
      setStatus('Download error: ' + err.message);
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

    if (btnAddRow) btnAddRow.addEventListener('click', addRow);
    if (btnAddCol) btnAddCol.addEventListener('click', addColumn);
    if (btnDeleteRow) btnDeleteRow.addEventListener('click', deleteRow);
    if (btnDownload) btnDownload.addEventListener('click', download);
    if (btnUndo) btnUndo.addEventListener('click', undo);
    if (btnRedo) btnRedo.addEventListener('click', redo);

    document.addEventListener('keydown', e => {
      if (!document.getElementById('page-excel')?.classList.contains('active')) return;
      if (e.ctrlKey && !e.shiftKey && e.key === 'z') { e.preventDefault(); undo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      if (e.ctrlKey && e.shiftKey && e.key === 'Z') { e.preventDefault(); redo(); }
    });

    updateUndoRedoBtns();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', ExcelViewer.init);
