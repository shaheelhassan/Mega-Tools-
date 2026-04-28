const VideoPlayerApp = (() => {
  const video = document.getElementById('mainVideo');
  const container = document.getElementById('videoContainer');
  const dropZone = document.getElementById('videoDropZone');
  const fileInput = document.getElementById('videoFileInput');
  const contentArea = document.getElementById('videoContent');
  
  const btnPlay = document.getElementById('vidPlay');
  const btnVol = document.getElementById('vidVol');
  const volSlider = document.getElementById('vidVolSlider');
  const timeDisplay = document.getElementById('vidTime');
  const progressBar = document.getElementById('vidProgress');
  const progressArea = document.querySelector('.vid-progress-area');
  const btnFullscreen = document.getElementById('vidFullscreen');
  const btnPip = document.getElementById('vidPip');
  const btnSpeed = document.getElementById('vidSpeed');
  const speedText = document.getElementById('vidSpeedText');

  const filenameEl = document.getElementById('videoFilename');
  const statusEl = document.getElementById('videoStatusText');

  let speeds = [0.5, 1.0, 1.5, 2.0];
  let speedIndex = 1;

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const mStr = m < 10 ? '0' + m : m;
    const sStr = s < 10 ? '0' + s : s;
    if (h > 0) return `${h}:${mStr}:${sStr}`;
    return `${mStr}:${sStr}`;
  }

  function loadVideo(file) {
    if (!file || !file.type.startsWith('video/')) return;
    
    const url = URL.createObjectURL(file);
    video.src = url;
    filenameEl.textContent = file.name;
    
    dropZone.style.display = 'none';
    contentArea.classList.add('active');
    
    video.load();
    setStatus(`Loaded: ${file.name}`);
  }

  function togglePlay() {
    if (video.paused) {
      video.play();
      btnPlay.innerHTML = '<i class="fi fi-rr-pause"></i>';
    } else {
      video.pause();
      btnPlay.innerHTML = '<i class="fi fi-rr-play"></i>';
    }
  }

  function updateProgress() {
    const percent = (video.currentTime / video.duration) * 100;
    progressBar.style.width = `${percent}%`;
    timeDisplay.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
  }

  function scrub(e) {
    const scrubTime = (e.offsetX / progressArea.offsetWidth) * video.duration;
    video.currentTime = scrubTime;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        alert(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  }

  async function togglePip() {
    try {
      if (video !== document.pictureInPictureElement) {
        await video.requestPictureInPicture();
      } else {
        await document.exitPictureInPicture();
      }
    } catch (error) {
      console.error(error);
    }
  }

  function init() {
    fileInput.addEventListener('change', e => loadVideo(e.target.files[0]));

    btnPlay.addEventListener('click', togglePlay);
    video.addEventListener('click', togglePlay);

    video.addEventListener('timeupdate', updateProgress);
    
    progressArea.addEventListener('click', scrub);

    volSlider.addEventListener('input', e => {
      video.volume = e.target.value;
      if (video.volume === 0) btnVol.innerHTML = '<i class="fi fi-rr-volume-mute"></i>';
      else if (video.volume < 0.5) btnVol.innerHTML = '<i class="fi fi-rr-volume-low"></i>';
      else btnVol.innerHTML = '<i class="fi fi-rr-volume-high"></i>';
    });

    btnVol.addEventListener('click', () => {
      video.muted = !video.muted;
      btnVol.innerHTML = video.muted ? '<i class="fi fi-rr-volume-mute"></i>' : '<i class="fi fi-rr-volume-high"></i>';
    });

    btnFullscreen.addEventListener('click', toggleFullscreen);
    btnPip.addEventListener('click', togglePip);

    btnSpeed.addEventListener('click', () => {
      speedIndex = (speedIndex + 1) % speeds.length;
      const newSpeed = speeds[speedIndex];
      video.playbackRate = newSpeed;
      speedText.textContent = newSpeed + 'x';
    });

    // Drop zone logic
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      loadVideo(e.dataTransfer.files[0]);
    });

    // Auto-hide cursor and controls on inactivity in fullscreen
    let timeout;
    container.addEventListener('mousemove', () => {
      container.style.cursor = 'default';
      document.getElementById('vidControls').style.opacity = '1';
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (!video.paused) {
          container.style.cursor = 'none';
          document.getElementById('vidControls').style.opacity = '0';
        }
      }, 3000);
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', VideoPlayerApp.init);
