/**
 * Video Downloader Pro - Desktop App Client Logic
 */

// ─── Platform Definitions & Icons ─────────────────────────────────────
const PLATFORMS = {
  youtube: {
    name: 'YouTube',
    color: '#FF0000',
    bgColor: 'rgba(255, 0, 0, 0.15)',
    borderColor: 'rgba(255, 0, 0, 0.35)',
    icon: '▶️',
    patterns: [
      /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|v\/|live\/)|youtu\.be\/|music\.youtube\.com\/watch\?v=)[^\s&]+/i,
    ],
  },
  facebook: {
    name: 'Facebook (Reels / Videos)',
    color: '#1877F2',
    bgColor: 'rgba(24, 119, 242, 0.15)',
    borderColor: 'rgba(24, 119, 242, 0.35)',
    icon: '📘',
    patterns: [
      /facebook\.com\/.+\/(videos|reel|watch)\/.+/i,
      /facebook\.com\/watch\/?\?v=\d+/i,
      /fb\.watch\/[^\s]+/i,
      /facebook\.com\/reel\/\d+/i,
      /facebook\.com\/share\/[^\s]+/i,
    ],
  },
  tiktok: {
    name: 'TikTok',
    color: '#00F2EA',
    bgColor: 'rgba(0, 242, 234, 0.15)',
    borderColor: 'rgba(0, 242, 234, 0.35)',
    icon: '🎵',
    patterns: [
      /tiktok\.com\/@[^\s\/]+\/video\/\d+/i,
      /vm\.tiktok\.com\/[^\s]+/i,
      /tiktok\.com\/t\/[^\s]+/i,
    ],
  },
  instagram: {
    name: 'Instagram',
    color: '#E4405F',
    bgColor: 'rgba(228, 64, 95, 0.15)',
    borderColor: 'rgba(228, 64, 95, 0.35)',
    icon: '📷',
    patterns: [
      /instagram\.com\/(p|reel|reels|tv|stories)\/[^\s\/]+/i,
    ],
  },
  twitter: {
    name: 'Twitter / X',
    color: '#1DA1F2',
    bgColor: 'rgba(29, 161, 242, 0.15)',
    borderColor: 'rgba(29, 161, 242, 0.35)',
    icon: '🐦',
    patterns: [
      /(?:twitter\.com|x\.com)\/[^\s\/]+\/status\/\d+/i,
    ],
  },
};

// ─── State ─────────────────────────────────────────────────────────────
let currentPlatform = null;
let currentQuality = '1080';
let currentMode = 'video';
let isDownloading = false;
let currentEventSource = null;
let downloadedFiles = [];

// ─── DOM Elements ──────────────────────────────────────────────────────
const urlInput = document.getElementById('url-input');
const btnPaste = document.getElementById('btn-paste');
const btnClear = document.getElementById('btn-clear');
const platformBadgeContainer = document.getElementById('platform-badge-container');
const qualitySelector = document.getElementById('quality-selector');
const btnDownload = document.getElementById('btn-download');
const downloadBtnText = document.getElementById('download-btn-text');

const progressBox = document.getElementById('download-progress-box');
const progressTitle = document.getElementById('progress-title');
const progressSub = document.getElementById('progress-sub');
const metricPercent = document.getElementById('metric-percent');
const metricSpeed = document.getElementById('metric-speed');
const progressBarFill = document.getElementById('progress-bar-fill');
const progressEta = document.getElementById('progress-eta');
const progressStatusTag = document.getElementById('progress-status-tag');

const tabSingle = document.getElementById('tab-single');
const tabBatch = document.getElementById('tab-batch');
const singleInputView = document.getElementById('single-input-view');
const batchInputView = document.getElementById('batch-input-view');
const batchUrls = document.getElementById('batch-urls');
const batchInfo = document.getElementById('batch-info');

const libraryList = document.getElementById('library-list');
const libraryCount = document.getElementById('library-count');
const librarySearch = document.getElementById('library-search');

const btnOpenFolder = document.getElementById('btn-open-folder');
const btnRefresh = document.getElementById('btn-refresh');
const toastContainer = document.getElementById('toast-container');

const previewModal = document.getElementById('preview-modal');
const modalVideoPlayer = document.getElementById('modal-video-player');
const modalVideoTitle = document.getElementById('modal-video-title');
const modalClose = document.getElementById('modal-close');

// ─── Helper Functions ──────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4000) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function detectPlatform(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  for (const [key, plat] of Object.entries(PLATFORMS)) {
    for (const pattern of plat.patterns) {
      if (pattern.test(trimmed)) {
        return { key, ...plat };
      }
    }
  }
  return null;
}

function updatePlatformBadge() {
  const url = urlInput.value.trim();
  btnClear.classList.toggle('hidden', url.length === 0);

  if (!url) {
    currentPlatform = null;
    platformBadgeContainer.innerHTML = '<span class="badge-placeholder">Introduce un enlace para detectar la plataforma</span>';
    return;
  }

  const detected = detectPlatform(url);
  currentPlatform = detected;

  if (detected) {
    platformBadgeContainer.innerHTML = `
      <div class="platform-badge" style="background: ${detected.bgColor}; border: 1px solid ${detected.borderColor}; color: ${detected.color};">
        <span>${detected.icon}</span>
        <span>${detected.name} detectado</span>
      </div>
    `;
  } else {
    platformBadgeContainer.innerHTML = `
      <div class="platform-badge" style="background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15); color: #cbd5e1;">
        <span>🌐</span>
        <span>Enlace genérico (compatible con yt-dlp)</span>
      </div>
    `;
  }
}

// ─── Event Listeners ───────────────────────────────────────────────────
urlInput.addEventListener('input', updatePlatformBadge);
urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !isDownloading) {
    startDownload();
  }
});

btnClear.addEventListener('click', () => {
  urlInput.value = '';
  updatePlatformBadge();
  urlInput.focus();
});

btnPaste.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      urlInput.value = text.trim();
      updatePlatformBadge();
      showToast('Enlace pegado del portapapeles', 'info', 2000);
    }
  } catch (err) {
    showToast('No se pudo acceder al portapapeles. Usa Ctrl+V', 'error');
  }
});

// Quality Selector
qualitySelector.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentQuality = btn.dataset.quality;
  currentMode = btn.dataset.mode;
});

// Mode Toggle (Single vs Batch)
tabSingle.addEventListener('click', () => {
  tabSingle.classList.add('active');
  tabBatch.classList.remove('active');
  singleInputView.classList.remove('hidden');
  batchInputView.classList.add('hidden');
});

tabBatch.addEventListener('click', () => {
  tabBatch.classList.add('active');
  tabSingle.classList.remove('active');
  batchInputView.classList.remove('hidden');
  singleInputView.classList.add('hidden');
});

batchUrls.addEventListener('input', () => {
  const lines = batchUrls.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  batchInfo.textContent = `${lines.length} enlace(s) detectado(s)`;
});

// Download Button
btnDownload.addEventListener('click', () => {
  if (isDownloading) return;

  if (tabBatch.classList.contains('active')) {
    startBatchDownload();
  } else {
    startDownload();
  }
});

// Titlebar buttons
btnOpenFolder.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/open-folder', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      showToast('Carpeta de descargas abierta en el Explorador', 'success', 2500);
    }
  } catch (err) {
    showToast('Error al abrir la carpeta de descargas', 'error');
  }
});

btnRefresh.addEventListener('click', () => {
  loadDownloads();
  showToast('Lista de descargas actualizada', 'info', 1500);
});

// ─── Download Process ──────────────────────────────────────────────────
function startDownload() {
  const url = urlInput.value.trim();
  if (!url) {
    showToast('Por favor pega un enlace de video primero', 'error');
    urlInput.focus();
    return;
  }

  isDownloading = true;
  btnDownload.disabled = true;
  downloadBtnText.textContent = 'Descargando...';

  // Show progress box
  progressBox.classList.remove('hidden');
  progressBarFill.style.width = '0%';
  metricPercent.textContent = '0%';
  metricSpeed.textContent = 'Iniciando...';
  progressTitle.textContent = 'Conectando con el servidor...';
  progressSub.textContent = 'Analizando enlace...';
  progressEta.textContent = 'Calculando...';
  progressStatusTag.textContent = 'Conectando';

  const params = new URLSearchParams({
    url,
    quality: currentQuality,
    mode: currentMode,
  });

  const eventSource = new EventSource(`/api/download-stream?${params.toString()}`);
  currentEventSource = eventSource;

  eventSource.addEventListener('status', (e) => {
    try {
      const data = JSON.parse(e.data);
      progressSub.textContent = data.message || '';
      progressStatusTag.textContent = 'Procesando';
    } catch {}
  });

  eventSource.addEventListener('progress', (e) => {
    try {
      const data = JSON.parse(e.data);
      if (data.title) {
        progressTitle.textContent = data.title;
      }
      if (typeof data.percent === 'number') {
        const p = Math.min(100, Math.max(0, data.percent));
        progressBarFill.style.width = `${p}%`;
        metricPercent.textContent = `${p.toFixed(0)}%`;
      }
      if (data.speed) {
        metricSpeed.textContent = data.speed;
      }
      if (data.eta) {
        progressEta.textContent = `ETA: ${data.eta}`;
      }
      progressStatusTag.textContent = 'Descargando';
    } catch {}
  });

  eventSource.addEventListener('complete', (e) => {
    eventSource.close();
    isDownloading = false;
    btnDownload.disabled = false;
    downloadBtnText.textContent = 'Descargar Video';

    progressBarFill.style.width = '100%';
    metricPercent.textContent = '100%';
    progressStatusTag.textContent = 'Completado';
    progressStatusTag.style.background = 'rgba(16, 185, 129, 0.2)';
    progressStatusTag.style.color = '#6ee7b7';

    try {
      const data = JSON.parse(e.data);
      progressTitle.textContent = `¡Listo! ${data.filename || ''}`;
      progressSub.textContent = `Guardado: ${data.sizeMb || ''}`;
      showToast(`Video descargado con éxito (${data.sizeMb})`, 'success', 5000);
    } catch {
      showToast('Descarga completada con éxito', 'success');
    }

    loadDownloads();

    setTimeout(() => {
      if (!isDownloading) {
        progressBox.classList.add('hidden');
      }
    }, 4500);
  });

  eventSource.addEventListener('error', (e) => {
    eventSource.close();
    isDownloading = false;
    btnDownload.disabled = false;
    downloadBtnText.textContent = 'Descargar Video';

    let errorMsg = 'Error en la descarga';
    try {
      if (e.data) {
        const data = JSON.parse(e.data);
        errorMsg = data.message || errorMsg;
      }
    } catch {}

    progressStatusTag.textContent = 'Error';
    progressStatusTag.style.background = 'rgba(239, 68, 68, 0.2)';
    progressStatusTag.style.color = '#f87171';
    progressSub.textContent = errorMsg;

    showToast(errorMsg, 'error', 6000);
  });
}

// Batch download executor (sequential)
async function startBatchDownload() {
  const lines = batchUrls.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) {
    showToast('Pega al menos un enlace para la descarga por lotes', 'error');
    batchUrls.focus();
    return;
  }

  isDownloading = true;
  btnDownload.disabled = true;
  progressBox.classList.remove('hidden');

  for (let i = 0; i < lines.length; i++) {
    const url = lines[i];
    downloadBtnText.textContent = `Lote (${i + 1}/${lines.length})...`;
    progressTitle.textContent = `Descargando [${i + 1}/${lines.length}]`;
    progressSub.textContent = url;

    await new Promise((resolve) => {
      const params = new URLSearchParams({
        url,
        quality: currentQuality,
        mode: currentMode,
      });

      const es = new EventSource(`/api/download-stream?${params.toString()}`);
      es.addEventListener('progress', (e) => {
        try {
          const d = JSON.parse(e.data);
          if (typeof d.percent === 'number') {
            progressBarFill.style.width = `${d.percent}%`;
            metricPercent.textContent = `${d.percent.toFixed(0)}%`;
          }
          if (d.speed) metricSpeed.textContent = d.speed;
        } catch {}
      });

      es.addEventListener('complete', () => {
        es.close();
        loadDownloads();
        resolve();
      });

      es.addEventListener('error', () => {
        es.close();
        resolve();
      });
    });
  }

  isDownloading = false;
  btnDownload.disabled = false;
  downloadBtnText.textContent = 'Descargar Video';
  showToast(`¡Descarga de lote finalizada! (${lines.length} procesados)`, 'success', 5000);
  loadDownloads();
}

// ─── Downloads Library ─────────────────────────────────────────────────
async function loadDownloads() {
  try {
    const res = await fetch('/api/downloads');
    const data = await res.json();
    if (data.success && Array.isArray(data.files)) {
      downloadedFiles = data.files;
      renderDownloadsList();
    }
  } catch (err) {
    console.error('Error al cargar descargas:', err);
  }
}

function renderDownloadsList() {
  const query = librarySearch.value.trim().toLowerCase();
  const filtered = downloadedFiles.filter(f => f.filename.toLowerCase().includes(query));

  libraryCount.textContent = downloadedFiles.length;

  if (filtered.length === 0) {
    libraryList.innerHTML = `
      <div class="library-empty">
        <div class="empty-icon">${query ? '🔍' : '🎬'}</div>
        <p>${query ? 'No se encontraron resultados para tu búsqueda' : 'No hay descargas registradas todavía'}</p>
      </div>
    `;
    return;
  }

  libraryList.innerHTML = filtered.map(file => {
    const extClass = file.ext === 'webm' ? 'webm' : file.ext === 'mp3' ? 'mp3' : 'mp4';
    const dateFormatted = new Date(file.mtime).toLocaleString();

    return `
      <div class="video-item" data-filename="${escapeHtml(file.filename)}">
        <div class="video-item-left">
          <span class="format-badge ${extClass}">${file.ext}</span>
          <div class="video-details">
            <h4 class="video-name" title="${escapeHtml(file.filename)}">${escapeHtml(file.filename)}</h4>
            <div class="video-meta">
              <span>💾 ${file.sizeMb}</span>
              <span>📅 ${dateFormatted}</span>
            </div>
          </div>
        </div>
        <div class="video-actions">
          <button class="btn-action play-btn" data-action="play" title="Reproducir en Windows">
            <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
            <span>Reproducir</span>
          </button>
          <button class="btn-action locate-btn" data-action="locate" title="Ver en carpeta del Explorador">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>Carpeta</span>
          </button>
          <button class="btn-action delete-btn" data-action="delete" title="Eliminar archivo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

librarySearch.addEventListener('input', renderDownloadsList);

// Action buttons delegation in library list
libraryList.addEventListener('click', async (e) => {
  const btn = e.target.closest('.btn-action');
  if (!btn) return;

  const item = btn.closest('.video-item');
  const filename = item.dataset.filename;
  const action = btn.dataset.action;

  if (action === 'play') {
    // Open in Windows default player
    try {
      await fetch('/api/open-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, locate: false }),
      });
      showToast('Abriendo video en reproductor...', 'info', 2000);
    } catch {
      showToast('Error al reproducir archivo', 'error');
    }
  } else if (action === 'locate') {
    // Locate in Windows Explorer
    try {
      await fetch('/api/open-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, locate: true }),
      });
      showToast('Archivo seleccionado en el Explorador', 'success', 2000);
    } catch {
      showToast('Error al ubicar archivo', 'error');
    }
  } else if (action === 'delete') {
    if (confirm(`¿Estás seguro de eliminar permanentemente:\n"${filename}"?`)) {
      try {
        const res = await fetch(`/api/downloads/${encodeURIComponent(filename)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (data.success) {
          showToast('Archivo eliminado', 'info', 2000);
          loadDownloads();
        }
      } catch {
        showToast('Error al eliminar archivo', 'error');
      }
    }
  }
});

// Modal close
modalClose.addEventListener('click', () => {
  previewModal.classList.add('hidden');
  modalVideoPlayer.pause();
  modalVideoPlayer.src = '';
});

function escapeHtml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
  loadDownloads();
  urlInput.focus();
});
