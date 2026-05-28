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
const dropzone = document.getElementById('dropzone');

let stream = null;
let selectedBlob = null;

async function openCameraStream() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Votre navigateur ne prend pas en charge la camera.');
      return;
    }

    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream;
    video.classList.remove('hidden');

    const placeholder = document.querySelector('.camera-placeholder');
    if (placeholder) placeholder.classList.add('hidden');
  } catch (error) {
    console.error('Erreur ouverture camera', error);
    alert('Impossible d\'acceder a la camera. Verifiez les permissions.');
  }
}

function captureFromCamera() {
  if (!stream) {
    alert('Veuillez d\'abord ouvrir la camera.');
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  canvas.toBlob((blob) => {
    if (!blob) return;
    selectedBlob = blob;
    previewImage.src = URL.createObjectURL(blob);
    previewImage.alt = 'Image capturee';
    const emptyEl = previewWrapper.querySelector('.preview-empty');
    if (emptyEl) emptyEl.classList.add('hidden');
    previewImage.classList.remove('hidden');
    enableAnalyze();
  }, 'image/jpeg');
}

function openFilePicker() {
  fileInput.click();
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('Veuillez selectionner une image valide.');
    return;
  }
  selectedBlob = file;
  previewImage.src = URL.createObjectURL(file);
  previewImage.alt = 'Image importee';
  const emptyEl = previewWrapper.querySelector('.preview-empty');
  if (emptyEl) emptyEl.classList.add('hidden');
  previewImage.classList.remove('hidden');
  enableAnalyze();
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
}

function hideLoader() {
  loader.classList.add('hidden');
}

function showResult(payload) {
  resultBody.classList.add('active');
  resultBody.innerHTML = `
    <div class="result-item">
      <div><strong>Diagnostic :</strong> ${payload.label}</div>
      <div><strong>Confiance :</strong> ${payload.confidence}%</div>
      <div><strong>Conseil :</strong> ${payload.advice}</div>
      <div><strong>Notes :</strong> Cette application ne remplace pas un expert agricole.</div>
    </div>
  `;
}

function showError(message) {
  resultBody.classList.add('active');
  resultBody.innerHTML = `<p class="hint" style="color: ${message.includes('serveur') ? 'var(--danger)' : 'var(--text-muted)'}">${message}</p>`;
}

async function analyzeImage() {
  if (!selectedBlob) {
    showError('Selectionnez une image avant de lancer l\'analyse.');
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
      showError(result.error || 'Erreur pendant l\'analyse.');
      return;
    }
    showResult(result);
    await refreshDashboard();
  } catch (error) {
    console.error(error);
    showError('Erreur serveur. Veuillez reessayer plus tard.');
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
      historyBody.innerHTML = '<tr><td colspan="4" class="empty-row">Aucun scan effectue pour le moment.</td></tr>';
      return;
    }

    historyBody.innerHTML = data.history
      .map((item) => `
        <tr>
          <td>${item.timestamp}</td>
          <td>${item.label}</td>
          <td>${item.confidence}%</td>
          <td>${item.filename}</td>
        </tr>
      `)
      .join('');
  } catch (error) {
    console.error('Impossible de charger le tableau de bord', error);
  }
}

adminToggle.addEventListener('click', () => {
  dashboardPanel.classList.toggle('hidden');
  adminToggle.querySelector('span').textContent = dashboardPanel.classList.contains('hidden') ? 'Tableau de bord' : 'Masquer';
});

openCamera.addEventListener('click', openCameraStream);
captureButton.addEventListener('click', captureFromCamera);
pickFileButton.addEventListener('click', openFilePicker);
document.getElementById('uploadImage').addEventListener('click', openFilePicker);
fileInput.addEventListener('change', handleFileUpload);
analyzeButton.addEventListener('click', analyzeImage);

if (dropzone) {
  dropzone.addEventListener('click', (e) => {
    if (e.target === pickFileButton || pickFileButton.contains(e.target)) return;
    openFilePicker();
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      selectedBlob = file;
      previewImage.src = URL.createObjectURL(file);
      previewImage.alt = 'Image importee';
      const emptyEl = previewWrapper.querySelector('.preview-empty');
      if (emptyEl) emptyEl.classList.add('hidden');
      previewImage.classList.remove('hidden');
      enableAnalyze();
    }
  });
}

window.addEventListener('load', () => {
  refreshDashboard();
});
