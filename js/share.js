let selectedFile = null;
let shareCode = null;
let timerInterval = null;
let remainingSeconds = 300; // 5 minutes

// DOM Elements
const dropZone = document.getElementById('dropZone');
const imageInput = document.getElementById('imageInput');
const previewContainer = document.getElementById('previewContainer');
const imagePreview = document.getElementById('imagePreview');
const removeImageBtn = document.getElementById('removeImageBtn');
const textInput = document.getElementById('textInput');
const charCount = document.getElementById('charCount');
const generateBtn = document.getElementById('generateBtn');
const codeResult = document.getElementById('codeResult');
const codeDisplay = document.getElementById('codeDisplay');
const copyCodeBtn = document.getElementById('copyCodeBtn');
const timerDisplay = document.getElementById('timerDisplay');
const newShareBtn = document.getElementById('newShareBtn');

// Character counter
textInput.addEventListener('input', () => {
    const len = textInput.value.length;
    charCount.textContent = `${len} / 1000`;
    updateGenerateButton();
});

// File handling
imageInput.addEventListener('change', handleFileSelect);

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

function handleFileSelect(e) {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
}

function handleFile(file) {
    if (!validateImage(file)) return;
    selectedFile = file;

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        previewContainer.style.display = 'block';
        dropZone.style.display = 'none';
    };
    reader.readAsDataURL(file);

    updateGenerateButton();
}

// Remove image
removeImageBtn.addEventListener('click', () => {
    selectedFile = null;
    previewContainer.style.display = 'none';
    dropZone.style.display = 'block';
    imageInput.value = '';
    updateGenerateButton();
});

// Update generate button state
function updateGenerateButton() {
    const hasText = textInput.value.trim().length > 0;
    const hasImage = selectedFile !== null;
    generateBtn.disabled = !(hasText || hasImage);
}

// Generate share
generateBtn.addEventListener('click', async () => {
    const text = textInput.value.trim();
    if (!text && !selectedFile) {
        showToast('Please add text or an image', 'error');
        return;
    }

    if (text.length > 1000) {
        showToast('Text must be 1000 characters or less', 'error');
        return;
    }

    generateBtn.disabled = true;
    generateBtn.textContent = '⏳ Generating...';

    try {
        const code = generateCode();
        const formData = new FormData();
        formData.append('code', code);
        formData.append('text', text);
        if (selectedFile) {
            formData.append('image', selectedFile);
        }

        const response = await fetch(`${API_URL}/api/create`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create share');
        }

        const data = await response.json();
        shareCode = data.code;

        // Show code
        codeDisplay.textContent = shareCode;
        codeResult.style.display = 'block';
        generateBtn.style.display = 'none';
        previewContainer.style.display = 'none';
        dropZone.style.display = 'none';
        textInput.style.display = 'none';
        charCount.style.display = 'none';
        document.querySelector('.form-group label').style.display = 'none';

        // Start timer
        startTimer();

        showToast('✅ Share created successfully!', 'success');

    } catch (error) {
        console.error('Error:', error);
        showToast('❌ Failed to create share: ' + error.message, 'error');
        generateBtn.disabled = false;
        generateBtn.textContent = '🔒 Generate Share Code';
    }
});

// Timer
function startTimer() {
    remainingSeconds = 300;
    updateTimerDisplay();

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateTimerDisplay();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            showToast('⏰ Share expired!', 'error');
            // Reset UI
            resetShare();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Copy code
copyCodeBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(shareCode).then(() => {
        showToast('📋 Code copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = shareCode;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
        showToast('📋 Code copied!', 'success');
    });
});

// New share
newShareBtn.addEventListener('click', resetShare);

function resetShare() {
    if (timerInterval) clearInterval(timerInterval);
    selectedFile = null;
    shareCode = null;
    codeResult.style.display = 'none';
    generateBtn.style.display = 'block';
    generateBtn.disabled = true;
    generateBtn.textContent = '🔒 Generate Share Code';
    textInput.style.display = 'block';
    textInput.value = '';
    charCount.style.display = 'block';
    document.querySelector('.form-group label').style.display = 'block';
    dropZone.style.display = 'block';
    previewContainer.style.display = 'none';
    imageInput.value = '';
    remainingSeconds = 300;
    timerDisplay.textContent = '5:00';
    showToast('🔄 Ready for new share', 'info');
}