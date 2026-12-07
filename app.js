(() => {
  const STORAGE_KEY = 'quicknotes.notes.v1';
  const THEME_KEY = 'quicknotes.theme.v1';
  const state = {
    notes: [],
    filter: 'all',
    search: '',
    editingId: null,
  };

  const els = {
    form: document.getElementById('noteForm'),
    noteId: document.getElementById('noteId'),
    title: document.getElementById('titleInput'),
    description: document.getElementById('descriptionInput'),
    saveBtn: document.getElementById('saveBtn'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    composerTitle: document.getElementById('composerTitle'),
    composerHint: document.getElementById('composerHint'),
    notesGrid: document.getElementById('notesGrid'),
    emptyState: document.getElementById('emptyState'),
    notesCount: document.getElementById('notesCount'),
    search: document.getElementById('searchInput'),
    filters: Array.from(document.querySelectorAll('.filter-btn')),
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    toast: document.getElementById('toast'),
  };

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function now() {
    return Date.now();
  }

  function sampleNotes() {
    const t = now();
    return [
      {
        id: uid(),
        title: 'Welcome to QuickNotes',
        description: 'Create, edit, search, pin, and filter notes instantly. Everything is saved automatically in your browser.',
        pinned: true,
        createdAt: t - 1000 * 60 * 60 * 26,
        updatedAt: t - 1000 * 60 * 60 * 2,
      },
      {
        id: uid(),
        title: 'Product ideas',
        description: '• Add tags for notes\n• Export notes as JSON\n• Keyboard shortcuts for faster capture',
        pinned: false,
        createdAt: t - 1000 * 60 * 60 * 8,
        updatedAt: t - 1000 * 60 * 60 * 8,
      },
      {
        id: uid(),
        title: 'Today\'s focus',
        description: 'Finish the QuickNotes UI polish, test all actions, and keep the experience fast and clean.',
        pinned: false,
        createdAt: t - 1000 * 60 * 30,
        updatedAt: t - 1000 * 60 * 10,
      },
    ];
  }

  function loadNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.notes = sampleNotes();
        saveNotes();
        return;
      }
      const parsed = JSON.parse(raw);
      state.notes = Array.isArray(parsed) ? parsed.filter(isValidNote) : [];
    } catch {
      state.notes = sampleNotes();
      saveNotes();
    }
  }

  function isValidNote(note) {
    return note && typeof note.id === 'string' && typeof note.title === 'string' && typeof note.description === 'string';
  }

  function saveNotes() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
  }

  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    els.themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
    els.themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.remove('show'), 1800);
  }

  function formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resetComposer() {
    state.editingId = null;
    els.noteId.value = '';
    els.form.reset();
    els.saveBtn.textContent = 'Save Note';
    els.cancelEditBtn.classList.add('hidden');
    els.composerTitle.textContent = 'New Note';
    els.composerHint.textContent = 'Add a title and description to create a note.';
  }

  function startEdit(id) {
    const note = state.notes.find(n => n.id === id);
    if (!note) return;
    state.editingId = id;
    els.noteId.value = id;
    els.title.value = note.title;
    els.description.value = note.description;
    els.saveBtn.textContent = 'Update Note';
    els.cancelEditBtn.classList.remove('hidden');
    els.composerTitle.textContent = 'Edit Note';
    els.composerHint.textContent = 'Update the selected note and save your changes.';
    els.title.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function upsertNote(event) {
    event.preventDefault();
    const title = els.title.value.trim();
    const description = els.description.value.trim();
    if (!title && !description) {
      showToast('Add a title or description.');
      els.title.focus();
      return;
    }
    const finalTitle = title || 'Untitled note';
    if (state.editingId) {
      const idx = state.notes.findIndex(n => n.id === state.editingId);
      if (idx === -1) return;
      state.notes[idx] = { ...state.notes[idx], title: finalTitle, description, updatedAt: now() };
      showToast('Note updated.');
    } else {
      state.notes.unshift({
        id: uid(),
        title: finalTitle,
        description,
        pinned: false,
        createdAt: now(),
        updatedAt: now(),
      });
      showToast('Note created.');
    }
    saveNotes();
    resetComposer();
    render();
  }

  function deleteNote(id) {
    const note = state.notes.find(n => n.id === id);
    if (!note) return;
    const ok = window.confirm(`Delete "${note.title}"? This cannot be undone.`);
    if (!ok) return;
    state.notes = state.notes.filter(n => n.id !== id);
    if (state.editingId === id) resetComposer();
    saveNotes();
    render();
    showToast('Note deleted.');
  }

  function togglePin(id) {
    const note = state.notes.find(n => n.id === id);
    if (!note) return;
    note.pinned = !note.pinned;
    note.updatedAt = now();
    saveNotes();
    render();
    showToast(note.pinned ? 'Note pinned.' : 'Note unpinned.');
  }

  function getVisibleNotes() {
    const q = state.search.trim().toLowerCase();
    let notes = [...state.notes];
    if (state.filter === 'pinned') notes = notes.filter(n => n.pinned);
    if (state.filter === 'recent') notes = notes.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (q) {
      notes = notes.filter(n => (n.title + '\n' + n.description).toLowerCase().includes(q));
    }
    if (state.filter !== 'recent') {
      notes.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
    }
    return notes;
  }

  function renderCount() {
    const total = state.notes.length;
    els.notesCount.textContent = `${total} ${total === 1 ? 'note' : 'notes'}`;
  }

  function renderFilters() {
    els.filters.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === state.filter);
    });
  }

  function render() {
    renderCount();
    renderFilters();
    const notes = getVisibleNotes();
    els.notesGrid.innerHTML = '';
    if (!notes.length) {
      els.emptyState.classList.remove('hidden');
      return;
    }
    els.emptyState.classList.add('hidden');
    const frag = document.createDocumentFragment();
    notes.forEach(note => {
      const card = document.createElement('article');
      card.className = `note-card${note.pinned ? ' pinned' : ''}`;
      card.innerHTML = `
        <div class="note-top">
          <h3 class="note-title">${escapeHtml(note.title)}</h3>
          ${note.pinned ? '<span class="pin-badge">Pinned</span>' : ''}
        </div>
        <div class="note-desc">${escapeHtml(note.description || 'No description')}</div>
        <div class="note-meta">Updated ${escapeHtml(formatDate(note.updatedAt || note.createdAt))}</div>
        <div class="note-actions">
          <button class="mini-btn" data-action="edit" data-id="${note.id}" type="button">Edit</button>
          <button class="mini-btn" data-action="pin" data-id="${note.id}" type="button">${note.pinned ? 'Unpin' : 'Pin'}</button>
          <button class="mini-btn danger" data-action="delete" data-id="${note.id}" type="button">Delete</button>
        </div>
      `;
      frag.appendChild(card);
    });
    els.notesGrid.appendChild(frag);
  }

  function bindEvents() {
    els.form.addEventListener('submit', upsertNote);
    els.cancelEditBtn.addEventListener('click', () => {
      resetComposer();
      showToast('Edit canceled.');
    });
    els.search.addEventListener('input', e => {
      state.search = e.target.value;
      render();
    });
    els.filters.forEach(btn => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        render();
      });
    });
    els.themeToggle.addEventListener('click', toggleTheme);
    els.notesGrid.addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit') startEdit(id);
      if (action === 'pin') togglePin(id);
      if (action === 'delete') deleteNote(id);
    });
  }

  function init() {
    loadTheme();
    loadNotes();
    bindEvents();
    render();
  }

  init();
})();
