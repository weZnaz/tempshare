// Configuration
const API_URL = 'https://your-backend-url.onrender.com'; // CHANGE THIS!
// For local testing: const API_URL = 'http://localhost:3000';

// Generate random 6-digit alphanumeric code
function generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Show toast notification
function showToast(message, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Check server health
async function checkServerHealth() {
    const statusEl = document.getElementById('serverStatus');
    if (!statusEl) return;

    try {
        const response = await fetch(`${API_URL}/health`);
        if (response.ok) {
            statusEl.textContent = '✅ Server online';
            statusEl.style.color = '#00b894';
        } else {
            statusEl.textContent = '⚠️ Server issue';
            statusEl.style.color = '#fdcb6e';
        }
    } catch (error) {
        statusEl.textContent = '❌ Server offline';
        statusEl.style.color = '#e17055';
    }
}

// Format file size
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

// Validate image file
function validateImage(file) {
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!validTypes.includes(file.type)) {
        showToast('Please upload a valid image (JPEG, PNG, GIF, WebP)', 'error');
        return false;
    }

    if (file.size > maxSize) {
        showToast('Image size must be less than 10MB', 'error');
        return false;
    }

    return true;
}