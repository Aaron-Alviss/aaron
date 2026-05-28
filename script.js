const video = document.getElementById('video');
const openCamera = document.getElementById('openCamera');
const captureButton = document.getElementById('captureButton');
const pickFileButton = document.getElementById('pickFileButton');
const fileInput = document.getElementById('fileInput');
const previewImage = document.getElementById('previewImage');
const previewWrapper = document.getElementById('previewWrapper');
const analyzeButton = document.getElementById('analyzeButton');
const resultBody = document.getElementById('resultBody');
const loader = document.getElementById('loader');
const adminToggle = document.getElementById('adminToggle');
const dashboardPanel = document.getElementById('dashboardPanel');
const totalScans = document.getElementById('totalScans');
const diseasesDetected = document.getElementById('diseasesDetected');
const recentImages = document.getElementById('recentImages');
const historyBody = document.getElementById('historyBody');
const dropArea = document.getElementById('dropArea');
const cameraPlaceholder = document.querySelector('.camera-placeholder');

let stream = null;
let selectedBlob = null;

async function openCameraStream() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Votre navigateur ne prend pas en charge la caméra.');
      return;
    }

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
    video.srcObject = stream;
    video.classList.add('active');
    if (cameraPlaceholder) cameraPlaceholder.classList.add('hidden');

    document.querySelector('.scan-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    console.error('Erreur ouverture caméra', error);
    alert("Impossible d\u2019acc\u00e9der \u00e0 la cam\u00e9ra. V\u00e9rifiez les permissions.");
  }
}

function captureFromCamera() {
  if (!stream) {
    alert("Veuillez d\u2019abord ouvrir la cam\u00e9ra.");
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  canvas.toBlob((blob) => {
    if (!blob) return;
    setPreview(blob, 'Image capturée');
  }, 'image/jpeg');
}

function openFilePicker() {
  fileInput.click();
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('Veuillez sélectionner une image valide.');
    return;
  }
  setPreview(file, 'Image importée');
}

function setPreview(blob, altText) {
  selectedBlob = blob;
  const url = URL.createObjectURL(blob);
  previewImage.src = url;
  previewImage.alt = altText;
  previewWrapper.classList.add('has-preview');
  const placeholder = previewWrapper.querySelector('.preview-placeholder');
  if (placeholder) placeholder.classList.add('hidden');
  previewImage.classList.remove('hidden');
  enableAnalyze();

  previewImage.style.opacity = '0';
  previewImage.style.transform = 'scale(0.9)';
  requestAnimationFrame(() => {
    previewImage.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    previewImage.style.opacity = '1';
    previewImage.style.transform = 'scale(1)';
  });
}

function enableAnalyze() {
  analyzeButton.disabled = false;
  analyzeButton.classList.remove('disabled');
}

function disableAnalyze() {
  analyzeButton.disabled = true;
  analyzeButton.classList.add('disabled');
}

function showLoader() {
  loader.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function hideLoader() {
  loader.classList.add('hidden');
  document.body.style.overflow = '';
}

function showResult(payload) {
  resultBody.classList.add('active');
  resultBody.innerHTML = `
    <div class="result-item">
      <div class="result-field">
        <div class="result-field-icon diag">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <div class="result-field-content">
          <strong>Diagnostic</strong>
          <span>${payload.label}</span>
        </div>
      </div>
      <div class="result-field">
        <div class="result-field-icon conf">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
        </div>
        <div class="result-field-content">
          <strong>Confiance</strong>
          <span>${payload.confidence}%</span>
        </div>
      </div>
      <div class="result-field">
        <div class="result-field-icon advice">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        </div>
        <div class="result-field-content">
          <strong>Conseil</strong>
          <span>${payload.advice}</span>
        </div>
      </div>
      <div class="result-field">
        <div class="result-field-icon note">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </div>
        <div class="result-field-content">
          <strong>Note</strong>
          <span>Cette application ne remplace pas un expert agricole.</span>
        </div>
      </div>
    </div>
  `;

  document.querySelector('.result-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showError(message) {
  resultBody.classList.add('active');
  const isServerError = message.includes('serveur');
  resultBody.innerHTML = `
    <div class="result-empty" style="color: ${isServerError ? 'var(--danger)' : 'var(--text-muted)'}">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p>${message}</p>
    </div>
  `;
}

async function analyzeImage() {
  if (!selectedBlob) {
    showError("S\u00e9lectionnez une image avant de lancer l\u2019analyse.");
    return;
  }

  const formData = new FormData();
  formData.append('image', selectedBlob, 'scan.jpg');

  try {
    showLoader();
    const response = await fetch('/api/scan', {
      method: 'POST',
      body: formData,
    });
    const result = await response.json();
    if (!response.ok) {
      showError(result.error || "Erreur pendant l\u2019analyse.");
      return;
    }
    showResult(result);
    await refreshDashboard();
  } catch (error) {
    console.error(error);
    showError('Erreur serveur. Veuillez réessayer plus tard.');
  } finally {
    hideLoader();
  }
}

async function refreshDashboard() {
  try {
    const response = await fetch('/api/admin-stats');
    const data = await response.json();
    totalScans.textContent = data.totalScans;
    diseasesDetected.textContent = data.totalScans;
    recentImages.textContent = data.recentImages.length;

    if (data.history.length === 0) {
      historyBody.innerHTML = '<tr><td colspan="4" class="empty-row">Aucun scan effectué pour le moment.</td></tr>';
      return;
    }

    historyBody.innerHTML = data.history
      .map(
        (item) => `
        <tr>
          <td>${item.timestamp}</td>
          <td>${item.label}</td>
          <td>${item.confidence}%</td>
          <td>${item.filename}</td>
        </tr>
      `
      )
      .join('');
  } catch (error) {
    console.error('Impossible de charger le tableau de bord', error);
  }
}

/* Drag & Drop */
function setupDragDrop() {
  if (!dropArea) return;

  ['dragenter', 'dragover'].forEach((event) => {
    dropArea.addEventListener(event, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropArea.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((event) => {
    dropArea.addEventListener(event, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropArea.classList.remove('drag-over');
    });
  });

  dropArea.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Veuillez déposer une image valide (JPG, PNG, JPEG).');
      return;
    }
    setPreview(file, 'Image déposée');
  });
}

/* Event Listeners */
adminToggle.addEventListener('click', () => {
  const isHidden = dashboardPanel.classList.toggle('hidden');
  const toggleSpan = adminToggle.querySelector('span');
  if (toggleSpan) {
    toggleSpan.textContent = isHidden ? 'Tableau de bord' : 'Masquer';
  }

  if (!isHidden) {
    dashboardPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    refreshDashboard();
  }
});

openCamera.addEventListener('click', openCameraStream);
captureButton.addEventListener('click', captureFromCamera);
pickFileButton.addEventListener('click', openFilePicker);
document.getElementById('uploadImage').addEventListener('click', openFilePicker);
fileInput.addEventListener('change', handleFileUpload);
analyzeButton.addEventListener('click', analyzeImage);

window.addEventListener('load', () => {
  setupDragDrop();
  refreshDashboard();
});
