const AudioPlayerApp = (() => {
  let audioContext = null;
  let audioSource = null;
  let analyser = null;
  let gainNode = null;
  let biquadFilters = [];
  
  const audio = new Audio();
  let isPlaying = false;
  let animationId = null;

  const dropZone = document.getElementById('audioDropZone');
  const fileInput = document.getElementById('audioFileInput');
  const contentArea = document.getElementById('audioContent');
  const canvas = document.getElementById('audioVisualizer');
  const canvasCtx = canvas.getContext('2d');

  const btnPlay = document.getElementById('audioPlay');
  const btnPrev = document.getElementById('audioPrev');
  const btnNext = document.getElementById('audioNext');
  const btnLoop = document.getElementById('audioLoop');
  
  const seekBar = document.getElementById('audioSeekBar');
  const volBar = document.getElementById('audioVolume');
  const currentTimeDisplay = document.getElementById('audioCurrentTime');
  const durationDisplay = document.getElementById('audioDuration');
  const trackTitle = document.getElementById('audioTitle');
  const statusTab = document.getElementById('audioStatusText');

  function initAudioContext() {
    if (audioContext) return;
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    gainNode = audioContext.createGain();
    
    audioSource = audioContext.createMediaElementSource(audio);

    // Setup EQ Filters (Fixed bands)
    const frequencies = [60, 170, 310, 1000, 3000, 6000, 12000];
    let lastFilter = audioSource;

    frequencies.forEach(freq => {
      const filter = audioContext.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1;
      filter.gain.value = 0;
      
      lastFilter.connect(filter);
      lastFilter = filter;
      biquadFilters.push(filter);
    });

    lastFilter.connect(gainNode);
    gainNode.connect(analyser);
    analyser.connect(audioContext.destination);

    analyser.fftSize = 256;
  }

  function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  function drawVisualizer() {
    animationId = requestAnimationFrame(drawVisualizer);
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      barHeight = dataArray[i] / 2;
      canvasCtx.fillStyle = `rgba(79, 70, 229, ${barHeight / 100 + 0.3})`;
      canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
      x += barWidth + 1;
    }
  }

  function loadAudio(file) {
    if (!file || !file.type.startsWith('audio/')) return;
    
    const url = URL.createObjectURL(file);
    audio.src = url;
    trackTitle.textContent = file.name;
    document.getElementById('audioFilename').textContent = file.name;
    
    dropZone.style.display = 'none';
    contentArea.classList.add('active');
    
    initAudioContext();
    statusTab.textContent = `Loaded: ${file.name}`;
  }

  function togglePlay() {
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }

    if (isPlaying) {
      audio.pause();
      btnPlay.innerHTML = '<i class="fi fi-rr-play"></i>';
      cancelAnimationFrame(animationId);
    } else {
      audio.play();
      btnPlay.innerHTML = '<i class="fi fi-rr-pause"></i>';
      drawVisualizer();
    }
    isPlaying = !isPlaying;
  }

  function init() {
    fileInput.addEventListener('change', e => loadAudio(e.target.files[0]));
    
    btnPlay.addEventListener('click', togglePlay);
    
    audio.addEventListener('timeupdate', () => {
      const progress = (audio.currentTime / audio.duration) * 100;
      seekBar.value = progress || 0;
      currentTimeDisplay.textContent = formatTime(audio.currentTime);
    });

    audio.addEventListener('loadedmetadata', () => {
      durationDisplay.textContent = formatTime(audio.duration);
      seekBar.max = 100;
    });

    seekBar.addEventListener('input', () => {
      const time = (seekBar.value / 100) * audio.duration;
      audio.currentTime = time;
    });

    volBar.addEventListener('input', () => {
      if (gainNode) gainNode.gain.value = volBar.value / 100;
      const icon = document.getElementById('volIcon');
      if (volBar.value == 0) icon.className = 'fi fi-rr-volume-mute';
      else if (volBar.value < 50) icon.className = 'fi fi-rr-volume-low';
      else icon.className = 'fi fi-rr-volume-high';
    });

    // EQ Sliders
    document.querySelectorAll('.eq-slider').forEach((slider, index) => {
      slider.addEventListener('input', (e) => {
        if (biquadFilters[index]) {
          biquadFilters[index].gain.value = e.target.value;
        }
      });
    });

    btnLoop.addEventListener('click', () => {
      audio.loop = !audio.loop;
      btnLoop.classList.toggle('active', audio.loop);
      btnLoop.style.color = audio.loop ? 'var(--accent)' : '';
    });

    // Resize canvas
    function resize() {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    }
    window.addEventListener('resize', resize);
    resize();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', AudioPlayerApp.init);
