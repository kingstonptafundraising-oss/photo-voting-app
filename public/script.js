class PhotoVotingApp {
    constructor() {
        this.socket = io();
        this.photos = [];
        this.userVotes = new Map(); // Track user's votes to prevent double voting
        this.authenticated = false;
        this.adminAuthenticated = false;
        this.categories = [];
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupSocketListeners();
        this.checkAuthStatus();
        this.loadCategories();
    }

    initializeElements() {
        this.loginSection = document.getElementById('loginSection');
        this.uploadSection = document.getElementById('uploadSection');
        this.loginForm = document.getElementById('loginForm');
        this.passwordInput = document.getElementById('passwordInput');
        this.loginMessage = document.getElementById('loginMessage');
        this.logoutBtn = document.getElementById('logoutBtn');
        
        this.adminLoginSection = document.getElementById('adminLoginSection');
        this.adminLoginForm = document.getElementById('adminLoginForm');
        this.adminPasswordInput = document.getElementById('adminPasswordInput');
        this.adminLoginMessage = document.getElementById('adminLoginMessage');
        this.adminLoginBtn = document.getElementById('adminLoginBtn');
        
        this.uploadArea = document.getElementById('uploadArea');
        this.photoInput = document.getElementById('photoInput');
        this.uploadProgress = document.getElementById('uploadProgress');
        this.progressFill = document.getElementById('progressFill');
        this.photosGrid = document.getElementById('photosGrid');
        this.votingCategories = document.getElementById('votingCategories');
    }

    setupEventListeners() {
        // Login form
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });

        // Admin login form
        this.adminLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.adminLogin();
        });

        // Logout button
        this.logoutBtn.addEventListener('click', () => {
            this.logout();
        });

        // Upload area click
        this.uploadArea.addEventListener('click', () => {
            if (this.authenticated) {
                this.photoInput.click();
            }
        });

        // File input change
        this.photoInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0 && this.authenticated) {
                this.uploadPhoto(e.target.files[0]);
            }
        });

        // Drag and drop functionality
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.style.borderColor = '#764ba2';
            this.uploadArea.style.backgroundColor = '#f8f9ff';
        });

        this.uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.uploadArea.style.borderColor = '#667eea';
            this.uploadArea.style.backgroundColor = 'transparent';
        });

        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.style.borderColor = '#667eea';
            this.uploadArea.style.backgroundColor = 'transparent';
            
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('image/') && this.authenticated) {
                this.uploadPhoto(files[0]);
            }
        });
    }

    async checkAuthStatus() {
        try {
            const response = await fetch('/api/auth-status');
            const data = await response.json();
            this.authenticated = data.authenticated;
            this.adminAuthenticated = data.adminAuthenticated;
            this.updateUI();
        } catch (error) {
            console.error('Error checking auth status:', error);
        }
    }

    async login() {
        const password = this.passwordInput.value;
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ password })
            });

            const data = await response.json();

            if (data.success) {
                this.authenticated = true;
                this.updateUI();
                this.showLoginMessage('Login successful!', 'success');
                this.passwordInput.value = '';
            } else {
                this.showLoginMessage(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            this.showLoginMessage('Login failed: ' + error.message, 'error');
        }
    }

    async logout() {
        try {
            const response = await fetch('/api/logout', {
                method: 'POST'
            });

            if (response.ok) {
                this.authenticated = false;
                this.updateUI();
                this.showLoginMessage('Logged out successfully', 'success');
            }
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    updateUI() {
        if (this.authenticated) {
            this.loginSection.style.display = 'none';
            this.uploadSection.style.display = 'block';
        } else {
            this.loginSection.style.display = 'block';
            this.uploadSection.style.display = 'none';
        }

        // Show admin login button if not already admin
        if (!this.adminAuthenticated) {
            this.adminLoginBtn.style.display = 'block';
        } else {
            this.adminLoginBtn.style.display = 'none';
        }
    }

    showLoginMessage(message, type) {
        this.loginMessage.textContent = message;
        this.loginMessage.className = `login-message ${type}`;
        
        setTimeout(() => {
            this.loginMessage.textContent = '';
            this.loginMessage.className = 'login-message';
        }, 3000);
    }

    async adminLogin() {
        const password = this.adminPasswordInput.value;
        
        try {
            const response = await fetch('/api/admin-login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ password })
            });

            const data = await response.json();

            if (data.success) {
                this.adminAuthenticated = true;
                this.updateUI();
                this.showAdminLoginMessage('Admin login successful!', 'success');
                this.adminPasswordInput.value = '';
                this.hideAdminLogin();
                this.loadPhotos(); // Reload photos to show vote counts
            } else {
                this.showAdminLoginMessage(data.error || 'Admin login failed', 'error');
            }
        } catch (error) {
            this.showAdminLoginMessage('Admin login failed: ' + error.message, 'error');
        }
    }

    async adminLogout() {
        try {
            const response = await fetch('/api/admin-logout', {
                method: 'POST'
            });

            if (response.ok) {
                this.adminAuthenticated = false;
                this.updateUI();
                this.loadPhotos(); // Reload photos to hide vote counts
            }
        } catch (error) {
            console.error('Admin logout error:', error);
        }
    }

    showAdminLogin() {
        this.adminLoginSection.style.display = 'block';
    }

    hideAdminLogin() {
        this.adminLoginSection.style.display = 'none';
    }

    showAdminLoginMessage(message, type) {
        this.adminLoginMessage.textContent = message;
        this.adminLoginMessage.className = `login-message ${type}`;
        
        setTimeout(() => {
            this.adminLoginMessage.textContent = '';
            this.adminLoginMessage.className = 'login-message';
        }, 3000);
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            this.categories = await response.json();
            this.renderCategories();
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }

    renderCategories() {
        this.votingCategories.innerHTML = '';
        
        this.categories.forEach(category => {
            const badge = document.createElement('div');
            badge.className = 'category-badge';
            badge.textContent = category;
            
            // Add specific styling based on category
            if (category.includes('Spookiest')) {
                badge.classList.add('spooky');
            } else if (category.includes('Cutest')) {
                badge.classList.add('cute');
            } else if (category.includes('Creative')) {
                badge.classList.add('creative');
            } else if (category.includes('Scariest')) {
                badge.classList.add('scary');
            } else if (category.includes('Funniest')) {
                badge.classList.add('funny');
            } else if (category.includes('Overall')) {
                badge.classList.add('halloween');
            }
            
            this.votingCategories.appendChild(badge);
        });
    }

    async loadPhotos() {
        try {
            const response = await fetch('/api/photos');
            this.photos = await response.json();
            this.renderPhotos();
        } catch (error) {
            console.error('Error loading photos:', error);
        }
    }

    setupSocketListeners() {
        // Listen for new photos
        this.socket.on('newPhoto', (photo) => {
            this.addPhotoToGrid(photo);
            this.showMessage('New photo uploaded!', 'success');
        });

        // Listen for admin vote updates (only admins see these)
        this.socket.on('adminVoteUpdate', (data) => {
            if (this.adminAuthenticated) {
                this.updatePhotoVoteButton(data.photoId, data.category, data.votes);
                
                // Update the photo in our local array
                const photo = this.photos.find(p => p.id === data.photoId);
                if (photo) {
                    photo.categoryVotes[data.category] = data.votes;
                }
            }
        });

        // Listen for initial photos
        this.socket.on('initialPhotos', (photos) => {
            this.photos = photos;
            this.renderPhotos();
        });
    }

    async uploadPhoto(file) {
        if (!file.type.startsWith('image/')) {
            this.showMessage('Please select an image file', 'error');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            this.showMessage('File size must be less than 10MB', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('photo', file);

        try {
            this.showUploadProgress(true);
            
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                this.showMessage('Photo uploaded successfully!', 'success');
            } else {
                this.showMessage('Upload failed: ' + result.error, 'error');
            }
        } catch (error) {
            this.showMessage('Upload failed: ' + error.message, 'error');
        } finally {
            this.showUploadProgress(false);
            this.photoInput.value = ''; // Reset input
        }
    }

    showUploadProgress(show) {
        if (show) {
            this.uploadArea.style.display = 'none';
            this.uploadProgress.style.display = 'block';
            
            // Simulate progress
            let progress = 0;
            const interval = setInterval(() => {
                progress += Math.random() * 30;
                if (progress > 90) progress = 90;
                this.progressFill.style.width = progress + '%';
            }, 200);

            // Clear interval after 3 seconds
            setTimeout(() => {
                clearInterval(interval);
                this.progressFill.style.width = '100%';
            }, 3000);
        } else {
            this.uploadArea.style.display = 'block';
            this.uploadProgress.style.display = 'none';
            this.progressFill.style.width = '0%';
        }
    }

    renderPhotos() {
        this.photosGrid.innerHTML = '';
        
        if (this.photos.length === 0) {
            this.photosGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-images"></i>
                    <p>No photos yet. Be the first to upload one!</p>
                </div>
            `;
            return;
        }

        // Sort photos by total vote count across all categories (highest first)
        const sortedPhotos = [...this.photos].sort((a, b) => {
            const totalVotesA = Object.values(a.categoryVotes || {}).reduce((sum, votes) => sum + votes, 0);
            const totalVotesB = Object.values(b.categoryVotes || {}).reduce((sum, votes) => sum + votes, 0);
            return totalVotesB - totalVotesA;
        });

        sortedPhotos.forEach(photo => {
            this.addPhotoToGrid(photo);
        });
    }

    addPhotoToGrid(photo) {
        const photoCard = document.createElement('div');
        photoCard.className = 'photo-card';
        photoCard.id = `photo-${photo.id}`;

        const uploadTime = new Date(photo.uploadTime).toLocaleString();
        const userVotes = this.userVotes.get(photo.id) || {};

        // Create voting buttons for each category
        const voteButtons = this.categories.map(category => {
            const isVoted = userVotes[category] === 1;
            const voteCount = photo.categoryVotes[category] || 0;
            const categoryClass = this.getCategoryClass(category);
            
            // Only show vote counts to admin users
            const voteCountDisplay = this.adminAuthenticated ? `<div class="vote-count">${voteCount}</div>` : '';
            
            return `
                <button class="vote-btn ${isVoted ? 'voted' : ''} ${categoryClass}" 
                        onclick="app.vote('${photo.id}', '${category}')"
                        data-category="${category}">
                    ${category}
                    ${isVoted ? '<i class="fas fa-check"></i>' : ''}
                </button>
                ${voteCountDisplay}
            `;
        }).join('');

        photoCard.innerHTML = `
            <img src="${photo.path}" alt="${photo.originalName}" class="photo-image" loading="lazy">
            <div class="photo-info">
                <div class="photo-meta">
                    <i class="fas fa-clock"></i> ${uploadTime}
                </div>
                <div class="voting-section">
                    <div class="vote-buttons">
                        ${voteButtons}
                    </div>
                </div>
            </div>
        `;

        this.photosGrid.appendChild(photoCard);
    }

    getCategoryClass(category) {
        if (category.includes('Spookiest')) return 'spooky';
        if (category.includes('Cutest')) return 'cute';
        if (category.includes('Creative')) return 'creative';
        if (category.includes('Scariest')) return 'scary';
        if (category.includes('Funniest')) return 'funny';
        if (category.includes('Overall')) return 'halloween';
        return '';
    }

    async vote(photoId, category) {
        const currentVotes = this.userVotes.get(photoId) || {};
        const currentVote = currentVotes[category] || 0;

        // Check if user has already voted for this category
        if (currentVote === 1) {
            this.showMessage('You have already voted for this category on this photo', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/vote/${photoId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ category })
            });

            const result = await response.json();

            if (result.success) {
                // Update local vote tracking
                if (!this.userVotes.has(photoId)) {
                    this.userVotes.set(photoId, {});
                }
                this.userVotes.get(photoId)[category] = 1; // Mark as voted

                // Update the photo in our local array
                const photo = this.photos.find(p => p.id === photoId);
                if (photo) {
                    photo.categoryVotes[category] = result.votes;
                }

                // Update the specific button and vote count
                this.updatePhotoVoteButton(photoId, category, result.votes);
                this.showMessage('Vote recorded successfully!', 'success');
            } else {
                this.showMessage('Vote failed: ' + result.error, 'error');
            }
        } catch (error) {
            this.showMessage('Vote failed: ' + error.message, 'error');
        }
    }

    updatePhotoVoteButton(photoId, category, voteCount) {
        const photoCard = document.getElementById(`photo-${photoId}`);
        if (!photoCard) return;

        const button = photoCard.querySelector(`[data-category="${category}"]`);
        const voteCountElement = button.nextElementSibling;

        if (button) {
            // Update button state
            if (voteCount === 1) {
                button.classList.add('voted');
                button.innerHTML = `${category} <i class="fas fa-check"></i>`;
            } else {
                button.classList.remove('voted');
                button.innerHTML = category;
            }

            // Update vote count (only if admin and element exists)
            if (this.adminAuthenticated && voteCountElement) {
                voteCountElement.textContent = voteCount;
            }
        }
    }


    showMessage(message, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());

        // Create new message
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;

        // Insert after header
        const header = document.querySelector('header');
        header.insertAdjacentElement('afterend', messageDiv);

        // Remove message after 3 seconds
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new PhotoVotingApp();
});
