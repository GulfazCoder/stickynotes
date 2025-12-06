'use strict';

const board = document.getElementById('board');
const addNoteBtn = document.getElementById('add-note-btn');
const palette = document.getElementById('color-palette');
const confirmModal = document.getElementById('confirm-modal');
const confirmCancelBtn = document.getElementById('confirm-cancel');
const confirmDeleteBtn = document.getElementById('confirm-delete');

console.log('Sticky Notes script loaded', { board, addNoteBtn, palette });
if (!board) console.error('Board element with id="board" not found');

let activeColor = 'yellow';
let dragState = null;
let pendingDeleteNote = null;

function api(url, payload) {
    return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
    }).then(res => {
        if (!res.ok) throw new Error('Network error');
        return res.json();
    });
}

function createNoteElement(id, title, description, color) {
    // Position new notes beside existing ones
    const note = document.createElement('div');
    note.className = 'note note-new';
    note.dataset.id = id || '';
    note.dataset.color = color || 'yellow';

    // Calculate position based on existing notes
    const existingNotes = document.querySelectorAll('.note:not(.note-new)');
    let xPos = 40;
    let yPos = 140;

    if (existingNotes.length > 0) {
        const lastNote = existingNotes[existingNotes.length - 1];
        const lastX = parseInt(lastNote.style.left, 10) || 40;
        const lastY = parseInt(lastNote.style.top, 10) || 140;
        // Place new note 30px to the right and 20px down from the last note
        xPos = lastX + 30;
        yPos = lastY + 20;
        
        // Keep within reasonable bounds (don't go too far off-screen)
        const boardRect = board.getBoundingClientRect();
        if (xPos > boardRect.width - 200) xPos = 40;
        if (yPos > boardRect.height - 200) yPos = 140;
    }

    note.style.left = xPos + 'px';
    note.style.top = yPos + 'px';
    note.style.zIndex = '1000';

    note.innerHTML = `
        <div class="note-header">
            <span class="drag-handle">⋮⋮</span>
            <div class="note-actions">
                <button class="note-color-toggle" title="Change color"></button>
                <button class="note-delete" title="Delete">✕</button>
            </div>
        </div>
        <div class="note-title" contenteditable="true"></div>
        <div class="note-description" contenteditable="true"></div>
        <div class="note-resize-handle"></div>
    `;

    const titleEl = note.querySelector('.note-title');
    const descEl = note.querySelector('.note-description');
    if (title && title.trim() !== '') {
        titleEl.textContent = title;
    } else {
        titleEl.textContent = 'Note title';
        titleEl.dataset.placeholder = '1';
    }
    if (description && description.trim() !== '') {
        descEl.textContent = description;
    } else {
        descEl.textContent = 'Take a note...';
        descEl.dataset.placeholder = '1';
    }

    board.appendChild(note);
    applyNoteColor(note, note.dataset.color);
    attachNoteEvents(note);

    // Brief highlight animation
    setTimeout(() => note.classList.remove('note-new'), 600);

    console.log('Created new note element (simple)', {
        id: note.dataset.id,
        color: note.dataset.color,
        left: note.style.left,
        top: note.style.top,
        totalNotes: document.querySelectorAll('.note').length
    });

    return note;
}

function applyNoteColor(note, color) {
    note.dataset.color = color;
    note.classList.remove('note-yellow', 'note-pink', 'note-mint', 'note-blue', 'note-purple');
    note.classList.add('note-' + color);
}

function cycleColor(current) {
    const colors = ['yellow', 'pink', 'mint', 'blue', 'purple'];
    const idx = colors.indexOf(current);
    return colors[(idx + 1) % colors.length];
}

function saveNote(note) {
    const id = note.dataset.id ? parseInt(note.dataset.id, 10) : null;
    const titleEl = note.querySelector('.note-title');
    const descEl = note.querySelector('.note-description');
    let title = titleEl ? titleEl.textContent.trim() : '';
    let description = descEl ? descEl.textContent.trim() : '';

    // remove placeholder values
    if (titleEl && titleEl.dataset.placeholder === '1' && title === 'Note title') title = '';
    if (descEl && descEl.dataset.placeholder === '1' && description === 'Take a note...') description = '';

    const color = note.dataset.color || 'yellow';

    api('saveNote.php', { id, title, description, color })
        .then(data => {
            if (data.success) {
                if (!id && data.id) {
                    note.dataset.id = data.id;
                }
            }
        })
        .catch(console.error);
}

function updatePosition(note) {
    const id = note.dataset.id ? parseInt(note.dataset.id, 10) : null;
    if (!id) return;

    const x = parseInt(note.style.left, 10) || 0;
    const y = parseInt(note.style.top, 10) || 0;

    api('updatePosition.php', { id, x, y })
        .then(data => {
            if (data.success && data.z_index) {
                note.style.zIndex = data.z_index;
            }
        })
        .catch(console.error);
}

function showDeleteConfirmation(note) {
    pendingDeleteNote = note;
    confirmModal.classList.add('active');
}

function confirmDeleteNoteAction() {
    if (!pendingDeleteNote) return;
    
    const note = pendingDeleteNote;
    const id = note.dataset.id ? parseInt(note.dataset.id, 10) : null;
    
    confirmModal.classList.remove('active');
    pendingDeleteNote = null;
    
    if (!id) {
        board.removeChild(note);
        return;
    }
    
    api('deleteNote.php', { id })
        .then(data => {
            if (data.success) {
                board.removeChild(note);
            }
        })
        .catch(console.error);
}

function cancelDeleteNoteAction() {
    confirmModal.classList.remove('active');
    pendingDeleteNote = null;
}

function attachNoteEvents(note) {
    const header = note.querySelector('.note-header');
    const handle = note.querySelector('.drag-handle');
    const body = note.querySelector('.note-body');
    const deleteBtn = note.querySelector('.note-delete');
    const colorBtn = note.querySelector('.note-color-toggle');
    const resizeHandle = note.querySelector('.note-resize-handle');

    let isDragging = false;
    let isResizing = false;
    let offsetX = 0;
    let offsetY = 0;
    let resizeStartX = 0;
    let resizeStartY = 0;
    let resizeStartWidth = 0;
    let resizeStartHeight = 0;

    // Dragging functionality
    function onMouseDown(e) {
        if (e.target !== handle) return;
        isDragging = true;
        const rect = note.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
        note.classList.add('dragging');
        dragState = { note };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    function onMouseMove(e) {
        if (!isDragging) return;
        const boardRect = board.getBoundingClientRect();
        let x = e.clientX - boardRect.left - offsetX;
        let y = e.clientY - boardRect.top - offsetY;
        x = Math.max(10, Math.min(boardRect.width - 160, x));
        y = Math.max(60, Math.min(boardRect.height - 160, y));
        note.style.left = x + 'px';
        note.style.top = y + 'px';
    }

    function onMouseUp() {
        if (!isDragging) return;
        isDragging = false;
        note.classList.remove('dragging');
        dragState = null;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        updatePosition(note);
    }

    // Resizing functionality
    function onResizeMouseDown(e) {
        isResizing = true;
        resizeStartX = e.clientX;
        resizeStartY = e.clientY;
        resizeStartWidth = note.offsetWidth;
        resizeStartHeight = note.offsetHeight;
        note.classList.add('resizing');
        document.addEventListener('mousemove', onResizeMouseMove);
        document.addEventListener('mouseup', onResizeMouseUp);
        e.preventDefault();
    }

    function onResizeMouseMove(e) {
        if (!isResizing) return;
        const deltaX = e.clientX - resizeStartX;
        const deltaY = e.clientY - resizeStartY;
        const newWidth = Math.max(250, resizeStartWidth + deltaX);
        const newHeight = Math.max(200, resizeStartHeight + deltaY);
        note.style.width = newWidth + 'px';
        note.style.height = newHeight + 'px';
    }

    function onResizeMouseUp() {
        if (!isResizing) return;
        isResizing = false;
        note.classList.remove('resizing');
        document.removeEventListener('mousemove', onResizeMouseMove);
        document.removeEventListener('mouseup', onResizeMouseUp);
        saveNoteSize(note);
    }

    // Focus and input handling
    // Focus and input handling
    const handleFocus = (el) => {
        if (el && el.dataset.placeholder === '1') {
            el.textContent = '';
            delete el.dataset.placeholder;
        }
    };

    const titleEl2 = note.querySelector('.note-title');
    const descEl2 = note.querySelector('.note-description');

    titleEl2 && titleEl2.addEventListener('focus', () => handleFocus(titleEl2));
    descEl2 && descEl2.addEventListener('focus', () => handleFocus(descEl2));

    let saveTimeout = null;
    const handleInput = () => {
        if (saveTimeout) clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => saveNote(note), 500);
    };
    titleEl2 && titleEl2.addEventListener('input', handleInput);
    descEl2 && descEl2.addEventListener('input', handleInput);

    // Event listeners
    header.addEventListener('mousedown', onMouseDown);
    resizeHandle.addEventListener('mousedown', onResizeMouseDown);
    
    deleteBtn.addEventListener('click', () => {
        showDeleteConfirmation(note);
    });

    colorBtn.addEventListener('click', () => {
        const newColor = cycleColor(note.dataset.color || 'yellow');
        applyNoteColor(note, newColor);
        saveNote(note);
    });
}

if (addNoteBtn && board) {
    addNoteBtn.addEventListener('click', () => {
        console.log('Add Note button clicked (simple handler), activeColor =', activeColor);
        const note = createNoteElement(null, '', '', activeColor);
        const titleEl = note.querySelector('.note-title');
        if (titleEl) titleEl.focus();
        saveNote(note);
    });
} else {
    console.warn('Add Note button or board element not found');
}

if (palette) {
    const swatches = palette.querySelectorAll('.color-swatch');
    swatches.forEach(btn => {
        btn.addEventListener('click', () => {
            swatches.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeColor = btn.dataset.color || 'yellow';
        });
    });

    const first = swatches[0];
    if (first) first.classList.add('active');
}

function saveNoteSize(note) {
    const id = note.dataset.id ? parseInt(note.dataset.id, 10) : null;
    if (!id) return;

    const width = note.offsetWidth;
    const height = note.offsetHeight;

    // Store size in data attributes for potential future use
    // Could be extended to save to database if needed
    note.dataset.width = width;
    note.dataset.height = height;
}

// Delete confirmation modal handlers
if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', cancelDeleteNoteAction);
}

if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', confirmDeleteNoteAction);
}

// Close modal when clicking outside
if (confirmModal) {
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) {
            cancelDeleteNoteAction();
        }
    });
}

window.addEventListener('load', () => {
    document.querySelectorAll('.note').forEach(note => {
        applyNoteColor(note, note.dataset.color || 'yellow');
        attachNoteEvents(note);
        const t = note.querySelector('.note-title');
        const d = note.querySelector('.note-description');
        if (t && !t.textContent.trim()) { t.textContent = 'Note title'; t.dataset.placeholder = '1'; }
        if (d && !d.textContent.trim()) { d.textContent = 'Take a note...'; d.dataset.placeholder = '1'; }
    });
});
