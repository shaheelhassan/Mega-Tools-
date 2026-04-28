const CSVViewer = (() => {
  let data = [];
  let headers = [];
  let selectedRow = -1;
  let isModified = false;
  let currentFileName = 'untitled.csv';

  let history = [];
  let historyIndex = -1;
  const MAX_HISTORY = 60;

  let autoSaveTimer = null;
  const STORAGE_KEY = 'megaTools_csv_autosave';

  const dropZone = document.getElementById('csvDropZone');
  const fileInput = document.getElementById('csvFileInput');
  const tableArea = document.getElementById('csvTableArea');
  const tableHead = document.getElementById('csvThead');
  const tableBody = document.getElementById('csvTbody');
  const filenameEl = document.getElementById('csvFilename');
  const metaEl = document.getElementById('csvMeta');
  const statusEl = document.getElementById('csvStatusText');
  const modifiedBadge = document.getElementById('csvModifiedBadge');
  const autoSaveLabel = document.getElementById('csvAutoSaveLabel');
  const btnDeleteRow = document.getElementById('csvDeleteRow');
  const btnAddRow = document.getElementById('csvAddRow');
  const btnAddCol = document.getElementById('csvAddCol');
  const btnDownload = document.getElementById('csvDownload');
  const btnUndo = document.getElementById('csvUndo');
  const btnRedo = document.getElementById('csvRedo');

  function cloneState() {
    return {
      headers: [...headers.map(h => h)],
      data: data.map(row => [...row]),
      fileName: currentFileName
    };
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
    headers = [...state.headers];
    data = state.data.map(row => [...row]);
    currentFileName = state.fileName;
    filenameEl.textContent = currentFileName;
    markModified(true);
    renderTable();
    updateUndoRedoBtns();
    scheduleAutoSave();
  }

  function scheduleAutoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(autoSave, 1500);
  }

  function autoSave() {
    if (!headers.length) return;
    const payload = {
      fileName: currentFileName,
      headers,
      data,
      savedAt: Date.now()
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      const t = new Date();
      const time = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (autoSaveLabel) {
        autoSaveLabel.textContent = `Auto-saved ${time}`;
        autoSaveLabel.classList.add('show');
      }
      markModified(false);
    } catch (e) {
      setStatus('Auto-save failed (storage full?)');
    }
  }

  function restoreAutoSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const payload = JSON.parse(raw);
      if (!payload.headers || !payload.data) return false;
      currentFileName = payload.fileName || 'restored.csv';
      headers = payload.headers;
      data = payload.data;
      filenameEl.textContent = currentFileName;
      const ago = Math.round((Date.now() - payload.savedAt) / 60000);
      setStatus(`Restored auto-save from ${ago < 1 ? 'just now' : ago + ' min ago'}`);
      pushHistory();
      renderTable();
      markModified(false);
      if (autoSaveLabel) {
        autoSaveLabel.textContent = 'Restored from auto-save';
        autoSaveLabel.classList.add('show');
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let i = 0;

    while (i < text.length) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') { field += '"'; i += 2; continue; }
        else if (ch === '"') { inQuotes = false; }
        else { field += ch; }
      } else {
        if (ch === '"') { inQuotes = true; }
        else if (ch === ',') { row.push(field); field = ''; }
        else if (ch === '\r' && next === '\n') {
          row.push(field); field = '';
          rows.push(row); row = [];
          i += 2; continue;
        } else if (ch === '\n' || ch === '\r') {
          row.push(field); field = '';
          rows.push(row); row = [];
          i++; continue;
        } else { field += ch; }
      }
      i++;
    }

    if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }

    const maxCols = Math.max(...rows.map(r => r.length));
    return rows.map(r => { while (r.length < maxCols) r.push(''); return r; });
  }

  function toCSV() {
    return [headers, ...data].map(row =>
      row.map(cell => {
        const s = String(cell);
        return (s.includes(',') || s.includes('"') || s.includes('\n'))
          ? '"' + s.replace(/"/g, '""') + '"'
          : s;
      }).join(',')
    ).join('\r\n');
  }

  function markModified(state) {
    isModified = state;
    modifiedBadge.classList.toggle('show', state);
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function updateMeta() {
    if (metaEl) metaEl.textContent = `${data.length} rows × ${headers.length} cols`;
    setStatus(`${currentFileName} — ${data.length} rows, ${headers.length} columns`);
  }

  function selectRow(idx) {
    selectedRow = idx;
    document.querySelectorAll('#csvTbody tr').forEach((tr, i) => {
      tr.classList.toggle('selected', i === idx);
    });
    if (btnDeleteRow) btnDeleteRow.disabled = idx === -1;
  }

  function renderTable() {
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
      inner.className = 'csv-th-inner';

      const label = document.createElement('span');
      label.className = 'csv-th-label';
      label.contentEditable = 'true';
      label.spellcheck = false;
      label.textContent = h;

      let headerSnapshot = null;
      label.addEventListener('focus', () => { headerSnapshot = label.textContent; });
      label.addEventListener('blur', () => {
        if (label.textContent !== headerSnapshot) {
          headers[ci] = label.textContent;
          markModified(true);
          pushHistory();
          scheduleAutoSave();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'col-del-btn';
      delBtn.innerHTML = '<i class="fi fi-rr-cross-small"></i>';
      delBtn.title = 'Delete column';
      delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteColumn(ci); });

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
        span.className = 'csv-cell';
        span.contentEditable = 'true';
        span.spellcheck = false;
        span.textContent = cell;

        let cellSnapshot = null;
        span.addEventListener('focus', () => { cellSnapshot = span.textContent; selectRow(ri); });
        span.addEventListener('blur', () => {
          if (span.textContent !== cellSnapshot) {
            data[ri][ci] = span.textContent;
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

  function loadText(text, filename) {
    currentFileName = filename || 'untitled.csv';
    filenameEl.textContent = currentFileName;
    const rows = parseCSV(text);
    if (rows.length === 0) { setStatus('Empty file.'); return; }
    headers = rows[0].map((h, i) => h.trim() || `Column ${i + 1}`);
    data = rows.slice(1).filter(r => r.some(c => c.trim() !== ''));
    history = [];
    historyIndex = -1;
    pushHistory();
    markModified(false);
    renderTable();
    scheduleAutoSave();
  }

  function addRow() {
    data.push(new Array(headers.length).fill(''));
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    selectRow(data.length - 1);
    setStatus('Row added.');
  }

  function deleteColumn(ci) {
    if (headers.length <= 1) { setStatus('Cannot delete the last column.'); return; }
    headers.splice(ci, 1);
    data = data.map(row => { const r = [...row]; r.splice(ci, 1); return r; });
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    setStatus('Column deleted.');
  }

  function deleteRow() {
    if (selectedRow === -1) return;
    data.splice(selectedRow, 1);
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    selectRow(-1);
    setStatus('Row deleted.');
  }

  function addColumn() {
    const name = `Column ${headers.length + 1}`;
    headers.push(name);
    data = data.map(row => [...row, '']);
    markModified(true);
    pushHistory();
    scheduleAutoSave();
    renderTable();
    setStatus('Column added.');
  }

  function download() {
    const csv = toCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFileName;
    a.click();
    URL.revokeObjectURL(url);
    markModified(false);
    setStatus('File downloaded.');
  }

  function init() {
    if (!dropZone) return;

    restoreAutoSave();

    fileInput.addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => loadText(ev.target.result, file.name);
      reader.readAsText(file);
      fileInput.value = '';
    });

    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => loadText(ev.target.result, file.name);
      reader.readAsText(file);
    });

    btnAddRow.addEventListener('click', addRow);
    btnAddCol.addEventListener('click', addColumn);
    btnDeleteRow.addEventListener('click', deleteRow);
    btnDownload.addEventListener('click', download);
    btnUndo.addEventListener('click', undo);
    btnRedo.addEventListener('click', redo);

    document.addEventListener('keydown', e => {
      const active = document.getElementById('page-csv');
      if (!active || !active.classList.contains('active')) return;
      if (e.ctrlKey && !e.shiftKey && e.key === 'z') { e.preventDefault(); undo(); }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      if (e.ctrlKey && e.shiftKey && e.key === 'Z') { e.preventDefault(); redo(); }
    });

    updateUndoRedoBtns();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', CSVViewer.init);
