const DonateModule = (() => {
  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <div class="toast-icon"><i class="fi fi-rr-check"></i></div>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function init() {
    const modal = document.getElementById('donateModal');
    const openBtn = document.getElementById('donateToggle');
    const closeBtn = document.getElementById('closeDonate');
    const copyBtns = document.querySelectorAll('.copy-btn');

    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    }

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    }

    copyBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.copy;
        if (!text) return;

        // Modern clipboard API
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            handleCopySuccess(btn);
          }).catch(err => {
            console.error('Copy failed', err);
            fallbackCopy(text, btn);
          });
        } else {
          fallbackCopy(text, btn);
        }
      });
    });
  }

  function handleCopySuccess(btn) {
    showToast('Address copied to clipboard!');
    const icon = btn.querySelector('i');
    if (icon) {
      const originalClass = icon.className;
      icon.className = 'fi fi-rr-check';
      setTimeout(() => {
        icon.className = originalClass;
      }, 2000);
    }
  }

  function fallbackCopy(text, btn) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      handleCopySuccess(btn);
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
  }

  return { init, showToast };
})();

document.addEventListener('DOMContentLoaded', DonateModule.init);
