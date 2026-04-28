const InvoiceMaker = (() => {
  let items = [
    { desc: 'Web Design Service', qty: 1, price: 1200 },
    { desc: 'Logo Design', qty: 1, price: 450 }
  ];

  let currentStyle = 'modern';

  const preview = document.getElementById('invoiceCanvas');
  const itemsListEl = document.getElementById('invItemsList');
  const btnAddItem = document.getElementById('invAddItem');
  const btnPrint = document.getElementById('invPrint');
  const btnReset = document.getElementById('invReset');

  // Input elements
  const fields = {
    from: document.getElementById('invFrom'),
    fromAddr: document.getElementById('invFromAddr'),
    to: document.getElementById('invTo'),
    toAddr: document.getElementById('invToAddr'),
    number: document.getElementById('invNumber'),
    date: document.getElementById('invDate'),
    tax: document.getElementById('invTax'),
    notes: document.getElementById('invNotes')
  };

  function renderItemsInputs() {
    itemsListEl.innerHTML = '';
    items.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'inv-line-item';
      div.innerHTML = `
        <input type="text" value="${item.desc}" data-key="desc" placeholder="Desc">
        <input type="number" value="${item.qty}" data-key="qty" placeholder="Qty">
        <input type="number" value="${item.price}" data-key="price" placeholder="Price">
        <button class="inv-del" title="Delete">&times;</button>
      `;
      
      div.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => {
          const key = e.target.dataset.key;
          let val = e.target.value;
          if (key !== 'desc') val = parseFloat(val) || 0;
          items[index][key] = val;
          renderPreview();
        });
      });

      div.querySelector('.inv-del').addEventListener('click', () => {
        items.splice(index, 1);
        renderItemsInputs();
        renderPreview();
      });

      itemsListEl.appendChild(div);
    });
  }

  function renderPreview() {
    const subtotal = items.reduce((acc, item) => acc + (item.qty * item.price), 0);
    const taxRate = parseFloat(fields.tax.value) || 0;
    const taxAmount = subtotal * (taxRate / 100);
    const total = subtotal + taxAmount;

    preview.className = `invoice-canvas ${currentStyle}`;
    preview.innerHTML = `
      <div class="header-top">
        <div>
          <h1>INVOICE</h1>
          <p style="margin-top:8px; font-weight:700;">${fields.from.value || 'YOUR COMPANY'}</p>
          <pre style="font-family:inherit; color:#64748b; font-size:13px; line-height:1.4;">${fields.fromAddr.value || 'City, Country'}</pre>
        </div>
        <div class="inv-meta-block">
          <p><strong>Number:</strong> ${fields.number.value || 'INV-0001'}</p>
          <p><strong>Date:</strong> ${fields.date.value || new Date().toLocaleDateString()}</p>
        </div>
      </div>

      <div class="billing-info">
        <div class="info-col">
          <h3>Bill To</h3>
          <p><strong>${fields.to.value || 'CLIENT NAME'}</strong></p>
          <pre style="font-family:inherit; color:#64748b; font-size:13px; line-height:1.4;">${fields.toAddr.value || 'Client Address'}</pre>
        </div>
      </div>

      <div class="table-header">
        <span>Description</span>
        <span style="text-align:center;">Qty</span>
        <span style="text-align:right;">Price</span>
        <span style="text-align:right;">Total</span>
      </div>

      <div class="items-rows">
        ${items.map(item => `
          <div class="table-row">
            <span>${item.desc || 'New Item'}</span>
            <span style="text-align:center;">${item.qty}</span>
            <span style="text-align:right;">$${item.price.toLocaleString()}</span>
            <span style="text-align:right;">$${(item.qty * item.price).toLocaleString()}</span>
          </div>
        `).join('')}
      </div>

      <div class="total-section">
        <div class="total-row">
          <span>Subtotal</span>
          <span>$${subtotal.toLocaleString()}</span>
        </div>
        <div class="total-row">
          <span>Tax (${taxRate}%)</span>
          <span>$${taxAmount.toLocaleString()}</span>
        </div>
        <div class="total-row grand-total">
          <span>Total</span>
          <span>$${total.toLocaleString()}</span>
        </div>
      </div>

      <div class="notes-section">
        <p style="font-weight:700; color:#1e293b; margin-bottom:4px;">Notes:</p>
        <p>${fields.notes.value || 'Thank you for your business!'}</p>
      </div>
    `;
  }

  function init() {
    // Add item handler
    btnAddItem.addEventListener('click', () => {
      items.push({ desc: '', qty: 1, price: 0 });
      renderItemsInputs();
      renderPreview();
    });

    // Style toggle
    document.querySelectorAll('.tm-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tm-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentStyle = btn.dataset.style;
        renderPreview();
      });
    });

    // Bulk input listeners
    Object.values(fields).forEach(input => {
      input.addEventListener('input', renderPreview);
    });

    btnPrint.addEventListener('click', () => window.print());
    
    btnReset.addEventListener('click', () => {
      items = [{ desc: '', qty: 1, price: 0 }];
      Object.values(fields).forEach(i => i.value = '');
      renderItemsInputs();
      renderPreview();
    });

    // Initial render
    renderItemsInputs();
    renderPreview();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', InvoiceMaker.init);
