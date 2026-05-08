// Fluister - ASMR Video Sanctuary
// Frontend Application

// State
const state = {
    videos: [],
    currentFilter: 'all',
    currentVideo: null,
    selectedFile: null,
    searchQuery: '',
    cinemaMode: false
};

// DOM Elements
const elements = {
    videoGrid: document.getElementById('videoGrid'),
    emptyState: document.getElementById('emptyState'),
    categories: document.getElementById('categories'),
    addBtn: document.getElementById('addBtn'),
    importBtn: document.getElementById('importBtn'),
    addModal: document.getElementById('addModal'),
    importModal: document.getElementById('importModal'),
    videoModal: document.getElementById('videoModal'),
    addVideoForm: document.getElementById('addVideoForm'),
    importVideoForm: document.getElementById('importVideoForm'),
    rainContainer: document.getElementById('rainContainer'),
    fileDropZone: document.getElementById('fileDropZone'),
    importFile: document.getElementById('importFile'),
    searchInput: document.getElementById('searchInput'),
    collectionCount: document.getElementById('collectionCount'),
    focusModeBtn: document.getElementById('focusModeBtn')
};

// Tauri API helpers - use dynamic access to avoid issues
function getInvoke() {
    if (window.__TAURI__ && window.__TAURI__.core) {
        return window.__TAURI__.core.invoke;
    }
    return null;
}

function getShell() {
    if (window.__TAURI__ && window.__TAURI__.shell) {
        return window.__TAURI__.shell;
    }
    return null;
}

function getDialog() {
    if (window.__TAURI__ && window.__TAURI__.dialog) {
        return window.__TAURI__.dialog;
    }
    return null;
}

// Initialize
async function init() {
    console.log('Fluister initializing...');
    createRain();
    setupEventListeners();
    
    const invoke = getInvoke();
    if (!invoke) {
        console.error('Tauri API not available - running in browser mode');
        renderVideos();
        // Still show UI but disable Tauri-specific features
        return;
    }
    
    await loadVideos();
    console.log('Fluister initialized');
}

// Create Rain Effect
function createRain() {
    const dropCount = 50;
    for (let i = 0; i < dropCount; i++) {
        const drop = document.createElement('div');
        drop.className = 'rain-drop';
        drop.style.left = `${Math.random() * 100}%`;
        drop.style.animationDuration = `${2 + Math.random() * 3}s`;
        drop.style.animationDelay = `${Math.random() * 5}s`;
        drop.style.opacity = 0.1 + Math.random() * 0.2;
        elements.rainContainer.appendChild(drop);
    }
}

// API Functions using Tauri invoke
async function loadVideos() {
    const invoke = getInvoke();
    if (!invoke) return;
    
    try {
        if (state.currentFilter === 'all') {
            state.videos = await invoke('get_all_videos');
        } else {
            state.videos = await invoke('get_videos_by_category', { 
                category: state.currentFilter 
            });
        }
        renderVideos();
    } catch (error) {
        console.error('Failed to load videos:', error);
    }
}

async function addYouTubeVideo(data) {
    const invoke = getInvoke();
    if (!invoke) return;
    
    try {
        const video = await invoke('add_youtube_video', data);
        await loadVideos();
        return video;
    } catch (error) {
        console.error('Failed to add video:', error);
        throw error;
    }
}

async function addLocalVideo(data) {
    const invoke = getInvoke();
    if (!invoke) return;
    
    try {
        const video = await invoke('add_local_video', data);
        await loadVideos();
        return video;
    } catch (error) {
        console.error('Failed to add video:', error);
        throw error;
    }
}

async function deleteVideo(id) {
    const invoke = getInvoke();
    if (!invoke) return;
    
    try {
        await invoke('delete_video', { id });
        state.videos = state.videos.filter(v => v.id !== id);
        renderVideos();
    } catch (error) {
        console.error('Failed to delete video:', error);
    }
}

// YouTube URL Parser
function extractVideoId(url) {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
    ];
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    return null;
}

// Get YouTube Thumbnail
function getThumbnail(videoId) {
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
}

// Render Videos
function getVisibleVideos() {
    const query = state.searchQuery.trim().toLowerCase();
    if (!query) return state.videos;

    return state.videos.filter(video => {
        const haystack = [
            video.title,
            video.category,
            video.notes || '',
            video.youtube_url || ''
        ].join(' ').toLowerCase();
        return haystack.includes(query);
    });
}

function updateCollectionCount(visibleCount) {
    if (!elements.collectionCount) return;
    const total = state.videos.length;
    if (total === 0) {
        elements.collectionCount.textContent = 'No saved videos yet';
    } else if (visibleCount !== total) {
        elements.collectionCount.textContent = `${visibleCount} of ${total} shown`;
    } else {
        elements.collectionCount.textContent = `${total} saved ${total === 1 ? 'video' : 'videos'}`;
    }
}

function renderVideos() {
    const visibleVideos = getVisibleVideos();
    updateCollectionCount(visibleVideos.length);

    if (state.videos.length === 0) {
        elements.videoGrid.innerHTML = '';
        elements.emptyState.style.display = 'block';
        return;
    }

    if (visibleVideos.length === 0) {
        elements.emptyState.style.display = 'block';
        elements.emptyState.querySelector('h2').textContent = 'Nothing in this mist';
        elements.emptyState.querySelector('p').textContent = 'Try a gentler search or choose another category.';
        elements.videoGrid.innerHTML = '';
        return;
    }

    elements.emptyState.style.display = 'none';
    const emptyHeading = elements.emptyState.querySelector('h2');
    const emptyCopy = elements.emptyState.querySelector('p');
    if (emptyHeading) emptyHeading.textContent = 'Your sanctuary awaits';
    if (emptyCopy) emptyCopy.textContent = 'Add your first ASMR video to begin your collection. Let the whispers begin...';

    elements.videoGrid.innerHTML = visibleVideos.map((video, index) => `
        <div class="video-card" data-id="${video.id}" style="animation-delay: ${index * 0.05}s">
            <div class="thumbnail-wrapper">
                ${video.source_type === 'youtube' && video.youtube_id ? 
                    `<img class="thumbnail" src="${getThumbnail(video.youtube_id)}" alt="${escapeHtml(video.title)}" loading="lazy" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 320 180%22%3E%3Crect fill=%22%231c2029%22 width=%22320%22 height=%22180%22/%3E%3Ccircle cx=%22160%22 cy=%2290%22 r=%2230%22 fill=%22%232a3142%22/%3E%3C/svg%3E'">` :
                    `<div class="thumbnail" style="background: var(--cloud-primary); display: flex; align-items: center; justify-content: center;">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--mist)" stroke-width="1.5">
                            <polygon points="5 3 19 12 5 21 5 3" fill="var(--mist)"/>
                        </svg>
                    </div>`
                }
                <div class="play-overlay">
                    <div class="play-icon">
                        <svg viewBox="0 0 24 24">
                            <polygon points="5 3 19 12 5 21 5 3"></polygon>
                        </svg>
                    </div>
                </div>
                <div class="source-badge ${video.source_type}">
                    ${video.source_type === 'youtube' ? 
                        `<svg viewBox="0 0 24 24"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>YouTube` :
                        `<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>Local`
                    }
                </div>
            </div>
            <div class="video-info">
                <h3 class="video-title">${escapeHtml(video.title)}</h3>
                <div class="video-meta">
                    <span class="video-category">${capitalizeFirst(video.category)}</span>
                    <div class="video-actions">
                        <button class="action-btn play-btn" data-id="${video.id}" aria-label="Play">
                            <svg viewBox="0 0 24 24">
                                <polygon points="5 3 19 12 5 21 5 3" fill="currentColor"></polygon>
                            </svg>
                        </button>
                        <button class="action-btn external-btn" data-id="${video.id}" aria-label="Open">
                            <svg viewBox="0 0 24 24">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                <polyline points="15 3 21 3 21 9"/>
                                <line x1="10" y1="14" x2="21" y2="3"/>
                            </svg>
                        </button>
                        <button class="action-btn delete" data-id="${video.id}" aria-label="Delete">
                            <svg viewBox="0 0 24 24">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Event Listeners
function setupEventListeners() {
    // Add YouTube button
    if (elements.addBtn) {
        elements.addBtn.addEventListener('click', () => openAddModal());
    }

    // Import local video button
    if (elements.importBtn) {
        elements.importBtn.addEventListener('click', () => openImportModal());
    }

    // Search collection without changing the saved library
    if (elements.searchInput) {
        elements.searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderVideos();
        });
    }

    // Quiet viewing mode inside the player overlay
    if (elements.focusModeBtn) {
        elements.focusModeBtn.addEventListener('click', () => toggleCinemaMode());
    }

    // Close modals
    const closeAddModalBtn = document.getElementById('closeAddModal');
    const closeImportModalBtn = document.getElementById('closeImportModal');
    const closeVideoModalBtn = document.getElementById('closeVideoModal');
    const cancelAddBtn = document.getElementById('cancelAdd');
    const cancelImportBtn = document.getElementById('cancelImport');
    
    if (closeAddModalBtn) closeAddModalBtn.addEventListener('click', closeAddModal);
    if (closeImportModalBtn) closeImportModalBtn.addEventListener('click', closeImportModal);
    if (closeVideoModalBtn) closeVideoModalBtn.addEventListener('click', closeVideoModal);
    if (cancelAddBtn) cancelAddBtn.addEventListener('click', closeAddModal);
    if (cancelImportBtn) cancelImportBtn.addEventListener('click', closeImportModal);

    // Click outside modal to close
    if (elements.addModal) {
        elements.addModal.addEventListener('click', (e) => {
            if (e.target === elements.addModal) closeAddModal();
        });
    }
    if (elements.importModal) {
        elements.importModal.addEventListener('click', (e) => {
            if (e.target === elements.importModal) closeImportModal();
        });
    }
    if (elements.videoModal) {
        elements.videoModal.addEventListener('click', (e) => {
            if (e.target === elements.videoModal) closeVideoModal();
        });
    }

    // ESC key to close
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAddModal();
            closeImportModal();
            closeVideoModal();
        }

        if (e.key.toLowerCase() === 'f' && elements.videoModal?.classList.contains('active')) {
            toggleCinemaMode();
        }
    });

    // Categories
    if (elements.categories) {
        elements.categories.addEventListener('click', (e) => {
            if (e.target.classList.contains('category-pill')) {
                document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
                e.target.classList.add('active');
                state.currentFilter = e.target.dataset.category;
                loadVideos();
            }
        });
    }

    // Video grid actions
    if (elements.videoGrid) {
        elements.videoGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.video-card');
            const playBtn = e.target.closest('.play-btn');
            const externalBtn = e.target.closest('.external-btn');
            const deleteBtn = e.target.closest('.delete');

            if (card && !playBtn && !externalBtn && !deleteBtn) {
                const videoId = card.dataset.id;
                const video = state.videos.find(v => v.id === videoId);
                if (video) openVideoModal(video);
            } else if (playBtn) {
                e.stopPropagation();
                const videoId = playBtn.dataset.id;
                const video = state.videos.find(v => v.id === videoId);
                if (video) openVideoModal(video);
            } else if (externalBtn) {
                e.stopPropagation();
                const videoId = externalBtn.dataset.id;
                const video = state.videos.find(v => v.id === videoId);
                if (video) openExternal(video);
            } else if (deleteBtn) {
                e.stopPropagation();
                const videoId = deleteBtn.dataset.id;
                if (confirm('Delete this video from your collection?')) {
                    deleteVideo(videoId);
                }
            }
        });
    }

    // Add YouTube video form
    if (elements.addVideoForm) {
        elements.addVideoForm.addEventListener('submit', handleAddYouTubeVideo);
    }

    // URL input auto-fill title
    const videoUrlInput = document.getElementById('videoUrl');
    if (videoUrlInput) {
        videoUrlInput.addEventListener('input', (e) => {
            const videoId = extractVideoId(e.target.value);
            const titleInput = document.getElementById('videoTitle');
            const urlError = document.getElementById('urlError');
            if (urlError) urlError.classList.remove('visible');
            if (videoId && titleInput && !titleInput.value.trim()) {
                titleInput.value = `ASMR video ${videoId}`;
                titleInput.select();
            }
        });
    }

    // Import form
    if (elements.importVideoForm) {
        elements.importVideoForm.addEventListener('submit', handleImportVideo);
    }

    // File drop zone
    setupFileDropZone();
}

// File Drop Zone
function setupFileDropZone() {
    const dropZone = elements.fileDropZone;
    const fileInput = elements.importFile;
    
    if (!dropZone || !fileInput) return;

    dropZone.addEventListener('click', () => fileInput.click());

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
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });
}

function handleFileSelect(file) {
    // Check file type
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-matroska'];
    if (!validTypes.includes(file.type)) {
        alert('Please select a valid video file (MP4, WebM, MOV, MKV)');
        return;
    }

    state.selectedFile = file;
    const fileNameEl = document.getElementById('selectedFileName');
    if (fileNameEl) fileNameEl.textContent = file.name;
    
    // Auto-fill title from filename
    const titleInput = document.getElementById('importTitle');
    if (titleInput && (!titleInput.value || titleInput.value === '')) {
        titleInput.value = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    }
}

// Modal Functions
function openAddModal() {
    if (elements.addModal) {
        elements.addModal.classList.add('active');
        const urlInput = document.getElementById('videoUrl');
        if (urlInput) urlInput.focus();
    }
}

function closeAddModal() {
    if (elements.addModal) {
        elements.addModal.classList.remove('active');
    }
    if (elements.addVideoForm) {
        elements.addVideoForm.reset();
    }
    const urlError = document.getElementById('urlError');
    if (urlError) urlError.classList.remove('visible');
}

function openImportModal() {
    if (elements.importModal) {
        elements.importModal.classList.add('active');
    }
    state.selectedFile = null;
    const fileNameEl = document.getElementById('selectedFileName');
    if (fileNameEl) fileNameEl.textContent = '';
}

function closeImportModal() {
    if (elements.importModal) {
        elements.importModal.classList.remove('active');
    }
    if (elements.importVideoForm) {
        elements.importVideoForm.reset();
    }
    state.selectedFile = null;
    const fileNameEl = document.getElementById('selectedFileName');
    if (fileNameEl) fileNameEl.textContent = '';
}

function convertLocalVideoPath(path) {
    if (window.__TAURI__?.core?.convertFileSrc) {
        return window.__TAURI__.core.convertFileSrc(path);
    }
    return path;
}

function setCinemaMode(enabled) {
    state.cinemaMode = enabled;
    if (elements.videoModal) {
        elements.videoModal.classList.toggle('cinema-mode', enabled);
    }
    if (elements.focusModeBtn) {
        elements.focusModeBtn.textContent = enabled ? 'Show details' : 'Quiet view';
        elements.focusModeBtn.setAttribute('aria-pressed', String(enabled));
    }
}

function toggleCinemaMode() {
    setCinemaMode(!state.cinemaMode);
}

async function openVideoModal(video) {
    state.currentVideo = video;
    
    const embedContainer = document.getElementById('videoEmbed');
    if (!embedContainer) return;
    
    if (video.source_type === 'youtube' && video.youtube_id) {
        // YouTube embed
        embedContainer.innerHTML = `
            <iframe
                src="https://www.youtube.com/embed/${video.youtube_id}?autoplay=1&rel=0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen>
            </iframe>
        `;
        const sourceLabel = document.getElementById('sourceLabel');
        const sourceIcon = document.getElementById('sourceIcon');
        const sourceType = document.getElementById('modalSourceType');
        if (sourceLabel) sourceLabel.textContent = 'YouTube';
        if (sourceIcon) sourceIcon.innerHTML = '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>';
        if (sourceType) sourceType.className = 'video-modal-badge youtube';
    } else if (video.source_type === 'local' && video.local_path) {
        // Local video player - use native video tag
        const videoSrc = convertLocalVideoPath(video.local_path);
        embedContainer.innerHTML = `
            <video controls autoplay style="width: 100%; height: 100%;">
                <source src="${videoSrc}" type="video/mp4">
                Your browser does not support the video tag.
            </video>
        `;
        const sourceLabel = document.getElementById('sourceLabel');
        const sourceIcon = document.getElementById('sourceIcon');
        const sourceType = document.getElementById('modalSourceType');
        if (sourceLabel) sourceLabel.textContent = 'Local File';
        if (sourceIcon) sourceIcon.innerHTML = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>';
        if (sourceType) sourceType.className = 'video-modal-badge local';
    }

    const modalTitle = document.getElementById('modalVideoTitle');
    const modalCategory = document.getElementById('modalVideoCategory');
    const modalDate = document.getElementById('modalVideoDate');
    const modalNotes = document.getElementById('modalVideoNotes');
    if (modalTitle) modalTitle.textContent = video.title;
    if (modalCategory) modalCategory.textContent = capitalizeFirst(video.category);
    if (modalDate) modalDate.textContent = formatDate(video.added_at);
    if (modalNotes) modalNotes.textContent = video.notes || 'No notes';
    
    setCinemaMode(false);

    if (elements.videoModal) {
        elements.videoModal.classList.add('active');
    }
}

function closeVideoModal() {
    if (elements.videoModal) {
        elements.videoModal.classList.remove('active');
    }
    setCinemaMode(false);
    const embedContainer = document.getElementById('videoEmbed');
    if (embedContainer) embedContainer.innerHTML = '';
    state.currentVideo = null;
}

async function openExternal(video) {
    if (video.source_type === 'youtube' && video.youtube_url) {
        const shell = getShell();
        if (shell && shell.open) {
            await shell.open(video.youtube_url);
        }
    }
}

// Form Handlers
async function handleAddYouTubeVideo(e) {
    e.preventDefault();
    
    const urlInput = document.getElementById('videoUrl');
    const titleInput = document.getElementById('videoTitle');
    const categorySelect = document.getElementById('videoCategory');
    const notesInput = document.getElementById('videoNotes');
    
    if (!urlInput || !titleInput || !categorySelect) return;
    
    const url = urlInput.value.trim();
    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const notes = notesInput ? notesInput.value.trim() || null : null;

    const videoId = extractVideoId(url);
    if (!videoId) {
        const urlError = document.getElementById('urlError');
        if (urlError) urlError.classList.add('visible');
        return;
    }

    try {
        const existingVideos = await getAllVideosForDuplicateCheck();
        const duplicate = existingVideos.find(video => video.youtube_id === videoId);
        if (duplicate && !confirm('This YouTube video is already in your sanctuary. Add it again anyway?')) {
            return;
        }

        await addYouTubeVideo({
            title,
            youtubeUrl: url,
            youtubeId: videoId,
            category,
            notes
        });
        closeAddModal();
        showToast('Saved to your sanctuary');
    } catch (error) {
        console.error('Failed to add video:', error);
        alert('Failed to add video: ' + error);
    }
}

async function handleImportVideo(e) {
    e.preventDefault();
    
    if (!state.selectedFile) {
        alert('Please select a video file');
        return;
    }

    const titleInput = document.getElementById('importTitle');
    const categorySelect = document.getElementById('importCategory');
    const notesInput = document.getElementById('importNotes');
    
    if (!titleInput || !categorySelect) return;
    
    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const notes = notesInput ? notesInput.value.trim() || null : null;

    try {
        const dialog = getDialog();
        if (dialog && dialog.open) {
            const selected = await dialog.open({
                multiple: false,
                filters: [{
                    name: 'Video',
                    extensions: ['mp4', 'mkv', 'webm', 'mov']
                }]
            });

            if (selected) {
                await addLocalVideo({
                    title,
                    localPath: selected,
                    category,
                    notes
                });
                closeImportModal();
                showToast('Local video saved');
            }
        } else {
            // Fallback without Tauri dialog
            await addLocalVideo({
                title,
                localPath: state.selectedFile.name,
                category,
                notes
            });
            closeImportModal();
            showToast('Local video saved');
        }
    } catch (error) {
        console.error('Failed to import video:', error);
        alert('Failed to import video: ' + error);
    }
}

async function getAllVideosForDuplicateCheck() {
    const invoke = getInvoke();
    if (!invoke) return state.videos;

    try {
        return await invoke('get_all_videos');
    } catch (error) {
        console.warn('Could not check the full collection for duplicates:', error);
        return state.videos;
    }
}

function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => {
        toast.classList.remove('visible');
    }, 2400);
}

// Utilities
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Start the app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
