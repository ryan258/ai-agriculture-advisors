// Personal note drafts and keyboard shortcuts. No provider calls here.
(() => {
    const form = document.getElementById('advisorForm');
    if (!form) return;
    const notePrefix = 'ai-advisors-note-draft-';
    const submittedNotes = new Map();
    const savedNoteBaselines = new Map();

    let browserStorage;
    try { browserStorage = window.localStorage; } catch (_) { browserStorage = null; }
    const {read, write, remove} = AdvisorNoteDrafts.storage(browserStorage);

    function noteValues(notes) {
        const values = {};
        notes.querySelectorAll('input[name]:not([type="hidden"]), textarea[name], select[name]').forEach(field => { values[field.name] = field.value; });
        return values;
    }

    async function copyNoteDraft(notes) {
        const labels = {
            title: 'Title', status: 'Decision status', next_step: 'Next step',
            last_step: 'Last completed step', blocker: 'Blocker', outcome: 'Outcome',
            outcome_rating: 'Outcome assessment'
        };
        const values = noteValues(notes);
        const text = Object.entries(labels)
            .filter(([field]) => values[field]?.trim())
            .map(([field, label]) => `${label}\n${values[field]}`)
            .join('\n\n');
        const status = notes.querySelector('[data-note-copy-status]');
        const fallback = notes.querySelector('[data-note-copy-fallback]');
        const field = fallback.querySelector('textarea');
        fallback.hidden = true;
        field.value = '';
        if (!text) {
            status.textContent = 'There are no personal notes to copy.';
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            status.textContent = 'Personal notes copied.';
        } catch (_) {
            fallback.hidden = false;
            field.value = text;
            field.focus();
            field.select();
            status.textContent = 'Clipboard access was unavailable. The full note text is selected and ready to copy.';
        }
    }

    function restoreNotes() {
        document.querySelectorAll('.personal-notes[data-result-id]').forEach(notes => {
            if (notes.dataset.initialized) return;
            notes.dataset.initialized = 'true';
            if (notes.dataset.error !== 'true') savedNoteBaselines.set(notes.dataset.resultId, noteValues(notes));
            notes._savedValues = savedNoteBaselines.get(notes.dataset.resultId) || noteValues(notes);
            const key = notePrefix + notes.dataset.resultId;
            const saved = submittedNotes.get(notes.dataset.resultId);
            const draft = read(key);
            const recovery = AdvisorNoteDrafts.reconciled(draft, saved, notes.dataset.saved === 'true');
            if (recovery === 'clear') {
                remove(key); notes.dataset.dirty = 'false';
            } else if (recovery === 'restore') {
                notes.querySelectorAll('[name]').forEach(field => { if (typeof draft.values[field.name] === 'string') field.value = draft.values[field.name]; });
                notes.dataset.dirty = 'true';
                notes.dataset.durableDraft = draft.durable === false ? 'false' : 'true';
                const details = notes.querySelector('.additional-notes');
                if (details && (draft.values.last_step || draft.values.blocker || draft.values.outcome)) details.open = true;
                const status = notes.querySelector('.note-dirty-status');
                if (status) status.textContent = 'Recovered a local note draft. It is not saved personal notes until you choose Save personal notes.';
            }
            if (notes.dataset.saved === 'true') {
                const submit = notes.querySelector('button[type="submit"]'); if (submit) submit.focus();
            }
        });
    }

    document.body.addEventListener('htmx:beforeSend', event => {
        const notes = event.detail.elt && event.detail.elt.closest('.personal-notes');
        if (notes) submittedNotes.set(notes.dataset.resultId, noteValues(notes));
    });
    document.body.addEventListener('input', event => {
        const notes = event.target.closest('.personal-notes[data-result-id]');
        if (!notes) return;
        notes.dataset.dirty = 'true';
        const key = notePrefix + notes.dataset.resultId;
        const draft = {values: noteValues(notes), durable: true};
        const durable = write(key, draft);
        notes.dataset.durableDraft = durable ? 'true' : 'false';
        if (!durable) draft.durable = false;
    });
    document.body.addEventListener('htmx:afterSwap', restoreNotes);
    document.body.addEventListener('click', event => {
        const copy = event.target.closest('[data-copy-note-draft]');
        if (copy) {
            void copyNoteDraft(copy.closest('.personal-notes'));
            return;
        }
        const discard = event.target.closest('[data-discard-note-draft]');
        if (discard) {
            const notes = discard.closest('.personal-notes');
            const discardedDurably = remove(notePrefix + notes.dataset.resultId);
            notes.querySelectorAll('[name]').forEach(field => { if (notes._savedValues && field.name in notes._savedValues) field.value = notes._savedValues[field.name]; });
            const fallback = notes.querySelector('[data-note-copy-fallback]');
            fallback.hidden = true;
            fallback.querySelector('textarea').value = '';
            notes.querySelector('[data-note-copy-status]').textContent = '';
            notes.dataset.dirty = 'false'; notes.querySelector('.note-dirty-status').textContent = discardedDurably ? 'Local note draft discarded. Showing the saved values.' : 'Showing saved values for this page. Browser storage prevented removing an older draft; it may reappear after reload.';
        }
    });
    document.addEventListener('keydown', event => {
        if (!event.altKey || event.ctrlKey || event.metaKey) return;
        const key = event.key.toLowerCase();
        const target = key === 'q' ? document.getElementById('query') : key === 'f' ? document.getElementById('history-query') : key === 's' ? document.querySelector('.personal-notes button[type="submit"], .save-btn') : key === 'r' ? document.querySelector('#resumePanel button[hx-get^="/result/"]') : null;
        if (!target) return;
        event.preventDefault(); target.focus(); if (['s', 'r'].includes(key) && !target.disabled) target.click();
    });
    restoreNotes();
})();
