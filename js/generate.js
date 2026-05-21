/* ============================================
   AURA AI — GENERATE PAGE JS
   ============================================ */

// ===== STATE =====
let currentTab = 'image';
let isGenerating = false;
let credits = 50;

// ===== EXAMPLE PROMPTS =====
const imagePrompts = [
  "A magical forest with glowing mushrooms at night",
  "Futuristic Tokyo cityscape in rain, neon lights",
  "Portrait of a queen in Renaissance style",
  "Astronaut surfing on Mars waves",
  "Cozy cottage in autumn forest, warm light",
  "Abstract geometric galaxy in purple and gold",
];
const videoPrompts = [
  "A cinematic drone shot over misty mountains",
  "Time-lapse of a blooming flower in morning light",
  "Ocean waves crashing on rocky cliffs at sunset",
  "A futuristic city waking up at dawn",
  "Snow falling over a peaceful Japanese temple",
  "Fire dancer performing under starry night sky",
];

// ===== LOADING MESSAGES =====
const loadingMsgs = [
  "Crafting your masterpiece...",
  "Painting pixels with AI magic...",
  "Channeling creativity...",
  "Blending colors and light...",
  "Almost there — finishing touches...",
];

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initExamples();
  initSettings();
  initPromptArea();
  initNegativePrompt();
  checkUrlParams();
  initModal();
  updateCredits();
});

// ===== CHECK URL PARAMS =====
function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  if (tab === 'video') switchTab('video');
}

// ===== TAB SWITCHING =====
function initTabs() {
  document.querySelectorAll('.app-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.app-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });

  const imageSettings = document.getElementById('image-settings');
  const videoSettings = document.getElementById('video-settings');
  const pageTitle = document.getElementById('page-title');
  const mainPrompt = document.getElementById('main-prompt');

  if (tab === 'image') {
    imageSettings.classList.remove('hidden');
    videoSettings.classList.add('hidden');
    pageTitle.innerHTML = '<i class="fa-solid fa-image"></i><span>Generate Image</span>';
    mainPrompt.placeholder = 'Describe your image... e.g. "A majestic snow leopard on mountain peaks at golden hour, cinematic lighting, ultra detailed, 8K"';
    initExamples();
  } else {
    imageSettings.classList.add('hidden');
    videoSettings.classList.remove('hidden');
    pageTitle.innerHTML = '<i class="fa-solid fa-video"></i><span>Generate Video</span>';
    mainPrompt.placeholder = 'Describe your video... e.g. "A cinematic slow-motion shot of golden wheat fields swaying in gentle wind at sunset"';
    initExamples();
  }

  // Reset results
  showEmpty();
}

// ===== EXAMPLES =====
function initExamples() {
  const container = document.getElementById('examples-list');
  const prompts = currentTab === 'image' ? imagePrompts : videoPrompts;
  container.innerHTML = '';
  prompts.forEach(p => {
    const chip = document.createElement('button');
    chip.className = 'example-chip';
    chip.textContent = p;
    chip.addEventListener('click', () => {
      document.getElementById('main-prompt').value = p;
      updateCharCount();
    });
    container.appendChild(chip);
  });
}

// ===== PROMPT AREA =====
function initPromptArea() {
  const textarea = document.getElementById('main-prompt');
  const charCount = document.getElementById('char-count');

  textarea.addEventListener('input', updateCharCount);

  document.getElementById('surprise-btn').addEventListener('click', () => {
    const prompts = currentTab === 'image' ? imagePrompts : videoPrompts;
    textarea.value = prompts[Math.floor(Math.random() * prompts.length)];
    updateCharCount();
    textarea.focus();
  });

  document.getElementById('clear-btn').addEventListener('click', () => {
    textarea.value = '';
    document.getElementById('neg-prompt').value = '';
    updateCharCount();
  });

  document.getElementById('generate-btn').addEventListener('click', startGeneration);
}

function updateCharCount() {
  const val = document.getElementById('main-prompt').value;
  document.getElementById('char-count').textContent = val.length;
}

// ===== NEGATIVE PROMPT =====
function initNegativePrompt() {
  document.getElementById('neg-toggle').addEventListener('click', () => {
    const box = document.getElementById('neg-prompt-box');
    box.classList.toggle('hidden');
  });
}

// ===== SETTINGS =====
function initSettings() {
  // Style items
  document.querySelectorAll('.style-item').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.style-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Ratio buttons
  document.querySelectorAll('.ratio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.ratio-grid').querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Quality buttons
  document.querySelectorAll('.quality-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Duration buttons
  document.querySelectorAll('.dur-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.dur-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Camera buttons
  document.querySelectorAll('.cam-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Range sliders
  document.getElementById('img-count').addEventListener('input', function() {
    document.getElementById('img-count-val').textContent = this.value;
  });
  document.getElementById('creativity').addEventListener('input', function() {
    document.getElementById('creativity-val').textContent = this.value;
  });
  document.getElementById('motion-intensity').addEventListener('input', function() {
    document.getElementById('motion-val').textContent = this.value;
  });
}


// ===== GENERATION =====
function startGeneration() {
  const prompt = document.getElementById('main-prompt').value.trim();
  if (!prompt) {
    shakeElement(document.getElementById('main-prompt'));
    return;
  }
  if (isGenerating) return;
  if (credits <= 0) {
    showNotification('No credits left! Upgrade your plan.', 'error');
    return;
  }

  isGenerating = true;
  const genBtn = document.getElementById('generate-btn');
  genBtn.querySelector('.btn-text').classList.add('hidden');
  genBtn.querySelector('.btn-loading').classList.remove('hidden');
  genBtn.disabled = true;

  showLoading();
  simulateProgress();
}

function simulateProgress() {
  const bar = document.getElementById('progress-bar');
  const percent = document.getElementById('progress-percent');
  const msgEl = document.getElementById('loading-message');
  let progress = 0;
  const msgs = loadingMsgs;
  let msgIdx = 0;

  const interval = setInterval(() => {
    progress += Math.random() * 8 + 2;
    if (progress > 100) progress = 100;

    bar.style.width = progress + '%';
    percent.textContent = Math.round(progress) + '%';

    const newIdx = Math.floor((progress / 100) * msgs.length);
    if (newIdx !== msgIdx && newIdx < msgs.length) {
      msgIdx = newIdx;
      msgEl.textContent = msgs[msgIdx];
    }

    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(showResults, 400);
    }
  }, 200);
}

function showResults() {
  isGenerating = false;
  const genBtn = document.getElementById('generate-btn');
  genBtn.querySelector('.btn-text').classList.remove('hidden');
  genBtn.querySelector('.btn-loading').classList.add('hidden');
  genBtn.disabled = false;

  const imgCount = parseInt(document.getElementById('img-count')?.value || 4);
  const count = currentTab === 'image' ? imgCount : 3;

  credits -= currentTab === 'image' ? 2 : 5;
  updateCredits();

  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('empty-state').classList.add('hidden');

  const grid = document.getElementById('results-grid');
  grid.classList.remove('hidden');
  grid.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const seed = Math.floor(Math.random() * 9000) + 1000;

    if (currentTab === 'image') {
      const item = createImageResult(seed, i);
      grid.appendChild(item);
    } else {
      const item = createVideoResult(seed, i);
      grid.appendChild(item);
    }
  }

  document.getElementById('download-all').style.display = 'flex';
  showNotification('✨ Generated successfully!', 'success');
}

function createImageResult(seed, index) {
  const ratioBtn = document.querySelector('.ratio-btn.active');
  const ratio = ratioBtn ? ratioBtn.dataset.ratio : '1:1';
  let w = 400, h = 400;
  if (ratio === '16:9') { w = 400; h = 225; }
  else if (ratio === '9:16') { w = 225; h = 400; }
  else if (ratio === '4:3') { w = 400; h = 300; }

  const div = document.createElement('div');
  div.className = 'result-item';
  div.style.animationDelay = (index * 0.1) + 's';
  div.style.aspectRatio = ratio.replace(':', '/');

  div.innerHTML = `
    <img src="https://picsum.photos/seed/${seed}/${w}/${h}" alt="Generated ${index+1}" loading="lazy" />
    <div class="result-overlay">
      <span class="result-num">${index+1}</span>
      <div class="result-actions">
        <button class="result-btn" title="Expand" data-seed="${seed}" data-w="${w}" data-h="${h}">
          <i class="fa-solid fa-expand"></i>
        </button>
        <button class="result-btn" title="Download" data-action="download">
          <i class="fa-solid fa-download"></i>
        </button>
        <button class="result-btn" title="Favorite" data-action="fav">
          <i class="fa-regular fa-heart"></i>
        </button>
      </div>
    </div>`;

  div.querySelector('[data-seed]').addEventListener('click', (e) => {
    e.stopPropagation();
    openModal(`https://picsum.photos/seed/${seed}/${w}/${h}`);
  });
  div.querySelector('[data-action="fav"]').addEventListener('click', (e) => {
    e.stopPropagation();
    const icon = e.currentTarget.querySelector('i');
    icon.className = 'fa-solid fa-heart';
    icon.style.color = '#f472b6';
  });
  div.addEventListener('click', () => openModal(`https://picsum.photos/seed/${seed}/${w}/${h}`));

  return div;
}

function createVideoResult(seed, index) {
  const durBtn = document.querySelector('.dur-btn.active');
  const duration = durBtn ? durBtn.dataset.dur : '10s';

  const div = document.createElement('div');
  div.className = 'video-result-item';
  div.style.animationDelay = (index * 0.1) + 's';

  div.innerHTML = `
    <img class="video-thumb" src="https://picsum.photos/seed/${seed}/800/450" alt="Video ${index+1}" loading="lazy"/>
    <div class="video-play-btn"><i class="fa-solid fa-play"></i></div>
    <span class="video-duration-badge">${duration}</span>
    <div class="result-overlay">
      <div class="result-actions">
        <button class="result-btn" title="Download"><i class="fa-solid fa-download"></i></button>
        <button class="result-btn" title="Share"><i class="fa-solid fa-share-nodes"></i></button>
      </div>
    </div>`;

  return div;
}

// ===== UI HELPERS =====
function showEmpty() {
  document.getElementById('empty-state').classList.remove('hidden');
  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('results-grid').classList.add('hidden');
  document.getElementById('download-all').style.display = 'none';
}

function showLoading() {
  document.getElementById('empty-state').classList.add('hidden');
  document.getElementById('results-grid').classList.add('hidden');
  document.getElementById('loading-state').classList.remove('hidden');
  document.getElementById('progress-bar').style.width = '0%';
  document.getElementById('progress-percent').textContent = '0%';
  document.getElementById('loading-message').textContent = loadingMsgs[0];
}

function updateCredits() {
  const el = document.getElementById('credits');
  if (el) el.textContent = Math.max(0, credits) + ' Credits';
}

function shakeElement(el) {
  el.style.animation = 'none';
  el.offsetHeight;
  el.style.animation = 'shake 0.4s ease';
  el.style.borderColor = '#f87171';
  setTimeout(() => {
    el.style.borderColor = '';
    el.style.animation = '';
  }, 600);
}

// ===== MODAL =====
function initModal() {
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('image-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('modal-download').addEventListener('click', () => {
    const img = document.getElementById('modal-img');
    const a = document.createElement('a');
    a.href = img.src;
    a.download = 'aura-ai-' + Date.now() + '.jpg';
    a.target = '_blank';
    a.click();
  });
  document.getElementById('modal-regenerate').addEventListener('click', () => {
    closeModal();
    startGeneration();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

function openModal(src) {
  const modal = document.getElementById('image-modal');
  document.getElementById('modal-img').src = src;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('image-modal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ===== NOTIFICATION =====
function showNotification(msg, type = 'success') {
  const existing = document.querySelector('.aura-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'aura-toast';
  toast.style.cssText = `
    position: fixed;
    bottom: 28px;
    right: 28px;
    padding: 14px 22px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #7c6fe0, #4f8ef7)' : 'linear-gradient(135deg, #ef4444, #f97316)'};
    color: #fff;
    border-radius: 100px;
    font-weight: 600;
    font-size: 14px;
    font-family: var(--font);
    box-shadow: 0 8px 32px rgba(0,0,0,0.15);
    z-index: 9999;
    animation: slideInRight 0.3s ease;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

// Add shake keyframes dynamically
const style = document.createElement('style');
style.textContent = `
  @keyframes shake {
    0%,100%{transform:translateX(0)}
    20%{transform:translateX(-6px)}
    40%{transform:translateX(6px)}
    60%{transform:translateX(-4px)}
    80%{transform:translateX(4px)}
  }
  @keyframes slideInRight {
    from{transform:translateX(30px);opacity:0}
    to{transform:translateX(0);opacity:1}
  }
`;
document.head.appendChild(style);
