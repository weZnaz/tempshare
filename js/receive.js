let currentCode = null;
let contentData = null;
let deleteTimer = null;

// DOM Elements
const receiveForm = document.getElementById('receiveForm');
const codeInput = document.getElementById('codeInput');
const fetchBtn = document.getElementById('fetchBtn');
const contentContainer = document.getElementById('contentContainer');
const errorContainer = document.getElementById('errorContainer');
const receivedImage = document.getElementById('receivedImage');
const receivedText = document.getElementById('receivedText');
const downloadBtn = document.getElementById('downloadBtn');
const copyTextBtn = document.getElementById('copyTextBtn');
const retryBtn = document.getElementById('retryBtn');
const debugInfo = document.getElementById('debugInfo');

// Auto-uppercase code
codeInput.addEventListener('input', () => {
    codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
});

// Fetch on Enter key
codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        fetchShare();
    }
});

// Fetch share
fetchBtn.addEventListener('click', fetchShare);

async function fetchShare() {
    const code = codeInput.value.trim();
    if (!code || code.length !== 6) {
        showToast('❌ Please enter a valid 6-digit code', 'error');
        return;
    }

    currentCode = code;
    fetchBtn.disabled = true;
    fetchBtn.textContent = '⏳ Fetching...';
    hideAllContainers();

    try {
        const response = await fetch(`${API_URL}/api/get/${code}`);

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Code not found or expired');
            } else if (response.status === 410) {
                throw new Error('This code has already been used');
            } else {
                throw new Error('Server error');
            }
        }

        const data = await response.json();
        contentData = data;

        // Display content
        displayContent(data);

        // Start auto-delete timer (60 seconds)
        startDeleteTimer();

        // Notify sender (optional - via WebSocket or polling)

    } catch (error) {
        console.error('Error:', error);
        showError(error.message);
    } finally {
        fetchBtn.disabled = false;
        fetchBtn.textContent = '🔍 Fetch Share';
    }
}

function displayContent(data) {
    hideAllContainers();

    // Show image if exists
    if (data.imageUrl) {
        const imageUrl = `${API_URL}${data.imageUrl}`;
        receivedImage.src = imageUrl;
        document.getElementById('imageContainer').style.display = 'block';
    } else {
        document.getElementById('imageContainer').style.display = 'none';
    }

    // Show text if exists
    if (data.text && data.text.trim()) {
        receivedText.textContent = data.text;
        document.getElementById('textContainer').style.display = 'block';
    } else {
        document.getElementById('textContainer').style.display = 'none';
    }

    contentContainer.style.display = 'block';
    receiveForm.style.display = 'none';

    // Debug info
    if (data._debug) {
        debugInfo.style.display = 'block';
        debugInfo.innerHTML = `<pre>${JSON.stringify(data._debug, null, 2)}</pre>`;
    }

    showToast('📨 Content received!', 'success');

    // Auto-download? No, let user decide.
}

function hideAllContainers() {
    contentContainer.style.display = 'none';
    errorContainer.style.display = 'none';
}

function showError(message) {
    hideAllContainers();
    errorContainer.style.display = 'block';
    document.querySelector('.error-box p').textContent = message;
}

// Auto-delete after viewing (countdown)
function startDeleteTimer() {
    if (deleteTimer) clearInterval(deleteTimer);

    let seconds = 60;
    const warningEl = document.querySelector('.expiry-warning');
    warningEl.textContent = `⚠️ This will self-destruct in ${seconds} seconds`;

    deleteTimer = setInterval(() => {
        seconds--;
        warningEl.textContent = `⚠️ This will self-destruct in ${seconds} seconds`;

        if (seconds <= 0) {
            clearInterval(deleteTimer);
            // Force delete on server (optional - they'll get 404 if they try again)
            showToast('💨 Content self-destructed!', 'info');
            // Reset UI after 2 seconds
            setTimeout(() => {
                resetReceive();
            }, 2000);
        }
    }, 1000);
}

// Download image
downloadBtn.addEventListener('click', () => {
    if (!contentData || !contentData.imageUrl) {
        showToast('❌ No image to download', 'error');
        return;
    }

    const link = document.createElement('a');
    link.href = `${API_URL}${contentData.imageUrl}`;
    link.download = `shared-image-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('💾 Image downloaded!', 'success');
});

// Copy text
copyTextBtn.addEventListener('click', () => {
    if (!contentData || !contentData.text) {
        showToast('❌ No text to copy', 'error');
        return;
    }

    navigator.clipboard.writeText(contentData.text).then(() => {
        showToast('📋 Text copied to clipboard!', 'success');
    }).catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = contentData.text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
        showToast('📋 Text copied!', 'success');
    });
});

// Retry
retryBtn.addEventListener('click', resetReceive);

function resetReceive() {
    if (deleteTimer) clearInterval(deleteTimer);
    hideAllContainers();
    receiveForm.style.display = 'block';
    codeInput.value = '';
    codeInput.focus();
    contentData = null;
    currentCode = null;
    document.querySelector('.expiry-warning').textContent = '⚠️ This will self-destruct when you close this tab';
    showToast('🔄 Ready for new code', 'info');
}

// Tab close detection (send cleanup signal)
window.addEventListener('beforeunload', async function (e) {
    if (currentCode && contentData) {
        // Tell server this session is ending
        try {
            await fetch(`${API_URL}/api/cleanup/${currentCode}`, {
                method: 'POST',
                keepalive: true
            });
        } catch (error) {
            // Silent fail
        }
    }
});