const GlobalSearch = (() => {
  const input = document.getElementById('globalSearch');
  const results = document.getElementById('searchResults');
  
  const tools = [
    { id: 'csv', title: 'CSV Viewer', desc: 'View and edit CSV files inline', icon: 'fi-rr-table' },
    { id: 'excel', title: 'Excel Viewer', desc: 'Open .xlsx spreadsheets', icon: 'fi-rr-grid' },
    { id: 'pdf', title: 'PDF Viewer', desc: 'View PDF documents', icon: 'fi-rr-file-pdf' },
    { id: 'ppt', title: 'PPT Viewer', desc: 'Open .pptx presentations', icon: 'fi-rr-presentation' },
    { id: 'calc', title: 'Scientific Calculator', desc: 'Advanced math solver', icon: 'fi-rr-calculator' },
    { id: 'editor', title: 'Image Editor', desc: 'Filters and enhancements', icon: 'fi-rr-picture' },
    { id: 'audio', title: 'Audio Player', desc: 'Music and visualizer', icon: 'fi-rr-music' },
    { id: 'video', title: 'Video Player', desc: 'Secure video suite', icon: 'fi-rr-play-alt' },
    { id: 'invoice', title: 'Invoice Maker', desc: 'Professional billing tool', icon: 'fi-rr-file-invoice' },
    { id: 'xml', title: 'XML Viewer', desc: 'Parse and edit XML files', icon: 'fi-rr-brackets-curly' },
    { id: 'json', title: 'JSON Editor', desc: 'Build and fix JSON data', icon: 'fi-rr-square-code' },
    { id: 'qr', title: 'QR Generator', desc: 'Create custom QR codes', icon: 'fi-rr-qrcode' }
  ];

  function renderResults(query) {
    const filtered = tools.filter(t => 
      t.title.toLowerCase().includes(query.toLowerCase()) || 
      t.desc.toLowerCase().includes(query.toLowerCase())
    );

    if (filtered.length === 0) {
      results.innerHTML = '<div class="p-3 text-center text-muted">No tools found for "' + query + '"</div>';
    } else {
      results.innerHTML = filtered.map(t => `
        <div class="search-item" data-id="${t.id}" data-label="${t.title}">
          <i class="fi ${t.icon}"></i>
          <div class="search-item-info">
            <span class="search-item-title">${t.title}</span>
            <span class="search-item-desc">${t.desc}</span>
          </div>
        </div>
      `).join('');
    }

    results.classList.add('active');

    // Add click events
    results.querySelectorAll('.search-item').forEach(item => {
      item.addEventListener('click', () => {
        App.navigateTo(item.dataset.id, item.dataset.label);
        closeSearch();
      });
    });
  }

  function closeSearch() {
    input.value = '';
    results.classList.remove('active');
  }

  function init() {
    if (!input) return;

    input.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      if (query.length > 0) {
        renderResults(query);
      } else {
        results.classList.remove('active');
      }
    });

    // Close on click outside
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !results.contains(e.target)) {
        results.classList.remove('active');
      }
    });

    // Keyboard shortcut (Cmd/Ctrl + K)
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        input.focus();
      }
      if (e.key === 'Escape') {
        closeSearch();
        input.blur();
      }
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', GlobalSearch.init);
