const QRGeneratorApp = (() => {
  let qr;

  const inputs = {
    value: document.getElementById('qrText'),
    size: document.getElementById('qrSize'),
    foreground: document.getElementById('qrColor'),
    background: document.getElementById('qrBg'),
    level: document.getElementById('qrLevel')
  };

  const btnDownload = document.getElementById('qrDownload');
  const btnReset = document.getElementById('qrReset');
  const canvas = document.getElementById('qrCanvas');

  function generate() {
    qr.set({
      value: inputs.value.value || ' ',
      size: parseInt(inputs.size.value) || 300,
      foreground: inputs.foreground.value,
      background: inputs.background.value,
      level: inputs.level.value
    });
  }

  function init() {
    // Initialize QRious
    qr = new QRious({
      element: canvas,
      size: 300,
      value: 'https://google.com'
    });

    // Listen to all inputs
    Object.values(inputs).forEach(input => {
      input.addEventListener('input', generate);
    });

    btnReset.addEventListener('click', () => {
      inputs.value.value = 'https://google.com';
      inputs.size.value = 300;
      inputs.foreground.value = '#000000';
      inputs.background.value = '#ffffff';
      inputs.level.value = 'M';
      generate();
    });

    btnDownload.addEventListener('click', () => {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qrcode.png';
      a.click();
    });

    // Initial generation
    generate();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', QRGeneratorApp.init);
