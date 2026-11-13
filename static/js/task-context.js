// Keep the draft local. Only send context that was selected for the current input.
(() => {
    const byId = id => document.getElementById(id);
    const form = byId('advisorForm');
    if (!form) return;
    const question = byId('query');
    const panel = byId('panel');
    const rounds = byId('rounds');
    const advisorModel = byId('advisor-model');
    const synthesisModel = byId('synthesis-model');
    const cardHost = byId('source-cards');
    const disclosure = byId('task-input');
    const includeContext = byId('include-task-context');
    const keyField = byId('submission-key');
    const draftKey = 'ai-advisors-task-draft-v4';
    const oldQuestionKey = 'ai-advisors-draft';
    const oldContextKey = 'ai-advisors-task-draft-v3';
    const roleFields = () => Array.from(form.querySelectorAll('input[name="roles"]'));
    const briefFields = Array.from(form.querySelectorAll('[data-task-field]'));
    let approval = '';
    let previousInput = '';
    let storageFailed = false;
    let sourceSequence = 0;

    function setText(id, text) {
        const element = byId(id);
        if (element.textContent !== text) element.textContent = text;
    }

    function newKey() {
        keyField.value = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    function currentTask() {
        const brief = Object.fromEntries(
            briefFields.filter(field => field.value).map(field => [field.dataset.taskField, field.value])
        );
        const sources = Array.from(cardHost.querySelectorAll('.source-card'), card =>
            Object.fromEntries(Array.from(card.querySelectorAll('[data-source-field]'), field =>
                [field.dataset.sourceField, field.value]
            ))
        );
        return {
            query: question.value, panel_id: panel.value, roles: roleFields().filter(field => field.checked).map(field => field.value),
            rounds: rounds.value, advisor_model: advisorModel.value, synthesis_model: synthesisModel.value,
            brief, sources
        };
    }

    function proposedContext(task) {
        return {brief: task.brief, sources: task.sources.filter(source => Object.values(source).some(Boolean))};
    }

    function contextApproved(task) {
        return includeContext.checked && approval === JSON.stringify(task);
    }

    function updatePlan(task = currentTask()) {
        const context = proposedContext(task);
        const fieldCount = Object.keys(context.brief).length;
        const sourceCount = context.sources.length;
        const hasContext = fieldCount + sourceCount > 0;
        if (!hasContext || !contextApproved(task)) {
            includeContext.checked = false;
            approval = '';
        }
        byId('dispatch-context-choice').hidden = !hasContext;
        includeContext.disabled = !task.query.trim();
        const names = context.sources.map(source => source.label || 'Untitled source').join(', ');
        const description = `${fieldCount} context field(s) and ${sourceCount} source excerpt(s)`;
        setText('dispatch-sources', names ? `Source labels: ${names}.` : '');
        setText('dispatch-context', hasContext
            ? includeContext.checked ? `Included in this request: ${description}.` : `Kept locally and excluded from this request: ${description}.`
            : 'No optional task context or source excerpts will be sent.');
        const advisor = task.advisor_model || form.dataset.advisorModel || 'not configured';
        const synthesis = task.synthesis_model || form.dataset.synthesisModel || advisor;
        setText('dispatch-models', `Advisor model: ${advisor}. Roundtable synthesis: ${synthesis}.`);
        const count = task.roles.length;
        setText('run-plan', `Individual answers: ${count} calls. Roundtable: ${count < 2
            ? 'select at least two advisors.'
            : `${count * Number(task.rounds) + 1} planned calls before synthesis fallback.`}`);
    }

    function rememberTask(status = '', {forceNewKey = false, reuseKey = false} = {}) {
        const task = currentTask();
        const serialized = JSON.stringify(task);
        if (forceNewKey || (!reuseKey && serialized !== previousInput)) newKey();
        previousInput = serialized;
        updatePlan(task);
        try {
            window.localStorage.setItem(draftKey, JSON.stringify({...task, key: keyField.value}));
            if (status || storageFailed) setText('draft-status', status || 'Local draft recovery is available again.');
            storageFailed = false;
        } catch (_) {
            setText('draft-status', `${status ? status + ' ' : ''}Browser storage is unavailable. Current edits may be lost on reload.`);
            storageFailed = true;
        }
    }

    function addSource(value = {}) {
        if (cardHost.querySelectorAll('.source-card').length >= 8) {
            setText('draft-status', 'Use at most eight source excerpts.');
            return null;
        }
        const card = document.createElement('fieldset');
        card.className = 'source-card';
        const legend = document.createElement('legend');
        legend.textContent = 'Supplied source excerpt';
        card.append(legend);
        const sequence = ++sourceSequence;
        for (const [key, caption, tag, limit] of [
            ['label', 'Source label', 'input', 200],
            ['date', 'Source date (if known)', 'input', 100],
            ['reference', 'Reference, not opened contents', 'input', 2000],
            ['passage', 'Supplied passage', 'textarea', 12000]
        ]) {
            const label = document.createElement('label');
            label.htmlFor = `source-${sequence}-${key}`;
            label.textContent = caption;
            const field = document.createElement(tag);
            field.id = label.htmlFor;
            field.dataset.sourceField = key;
            field.maxLength = limit;
            if (tag === 'textarea') field.rows = 5;
            field.value = typeof value?.[key] === 'string' ? value[key] : '';
            card.append(label, field);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'outline';
        button.textContent = 'Remove this source';
        button.addEventListener('click', () => {
            const adjacent = card.nextElementSibling || card.previousElementSibling;
            card.remove();
            rememberTask('Source removed.');
            (adjacent?.querySelector('[data-source-field]') || byId('add-source')).focus();
        });
        card.append(button);
        cardHost.append(card);
        return card.querySelector('[data-source-field]');
    }

    function clearApproval() {
        includeContext.checked = false;
        approval = '';
    }

    function reviewContext(field) {
        disclosure.open = true;
        (field || disclosure.querySelector('summary')).focus();
    }

    function chooseAdvisors(panelId, roles) {
        if (!Array.from(panel.options).some(option => option.value === panelId)) return false;
        panel.value = panelId;
        panel.dispatchEvent(new Event('change'));
        if (!Array.isArray(roles)) return true;
        const fields = roleFields();
        for (const field of fields) field.checked = roles.includes(field.value);
        byId('advisor-options').dispatchEvent(new Event('change'));
        return roles.every(role => fields.some(field => field.value === role));
    }

    function readDraft() {
        try {
            const storage = window.localStorage;
            const parseStored = key => {
                try { return JSON.parse(storage.getItem(key)); } catch (_) { return null; }
            };
            const saved = parseStored(draftKey);
            if (saved && typeof saved.query === 'string') return saved;
            const query = storage.getItem(oldQuestionKey);
            const context = parseStored(oldContextKey);
            if (query || context) return {query: query || '', brief: context?.brief, sources: context?.sources};
        } catch (_) {
            // The visible form can still be used when storage is unavailable.
        }
        return null;
    }

    function prepareExample(value, fictional) {
        if (question.value.trim()) {
            setText('draft-status', 'Current question retained. Choose Start a new question first.');
            question.focus();
            return;
        }
        const current = proposedContext(currentTask());
        if (fictional && (Object.keys(current.brief).length || current.sources.length)) {
            setText('draft-status', 'Clear task context and excerpts before preparing this fictional case.');
            reviewContext(byId('clear-task-context'));
            return;
        }
        clearApproval();
        if (value.panel_id) chooseAdvisors(value.panel_id, value.roles);
        question.value = value.query;
        if (fictional) {
            cardHost.replaceChildren();
            value.sources.forEach(addSource);
        }
        rememberTask(fictional
            ? 'Fictional case prepared. Review and include its sources if you want to send them.'
            : 'Question prepared. Any previous context stays excluded.', {forceNewKey: true});
        question.focus();
    }

    byId('clear-draft').addEventListener('click', () => {
        clearApproval();
        question.value = '';
        advisorModel.value = '';
        synthesisModel.value = '';
        rounds.value = rounds.options[0].value;
        rememberTask('New question ready. Any previous context stays excluded.', {forceNewKey: true});
        question.focus();
    });
    byId('clear-task-context').addEventListener('click', () => {
        clearApproval();
        for (const field of briefFields) field.value = '';
        cardHost.replaceChildren();
        rememberTask('Task context and excerpts cleared.');
    });
    byId('new-attempt').addEventListener('click', () => {
        rememberTask('The next submission will start a new run with the visible input.', {forceNewKey: true});
    });
    byId('add-source').addEventListener('click', () => {
        const field = addSource();
        if (field) {
            rememberTask();
            field.focus();
        }
    });
    byId('review-task-context').addEventListener('click', () => reviewContext());
    includeContext.addEventListener('change', () => {
        const task = currentTask();
        approval = includeContext.checked && task.query.trim() ? JSON.stringify(task) : '';
        updatePlan(task);
    });
    const onEdit = event => { if (event.target !== includeContext) rememberTask(); };
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);

    document.body.addEventListener('htmx:configRequest', event => {
        const detail = event.detail;
        if (['/query', '/roundtable'].includes(detail.path)) {
            const task = currentTask();
            const approved = contextApproved(task) && task.query === detail.parameters.query;
            const context = approved ? proposedContext(task) : {brief: {}, sources: []};
            detail.parameters.task_brief = JSON.stringify(context.brief);
            detail.parameters.sources = JSON.stringify(context.sources);
            if (!approved) clearApproval();
            rememberTask();
            detail.parameters.submission_key = keyField.value;
        }
        if (detail.elt?.closest('[data-save-starter]')) {
            detail.parameters.panel_id = panel.value;
            detail.parameters.roles = roleFields().filter(field => field.checked).map(field => field.value);
        }
    });

    document.body.addEventListener('click', event => {
        const chip = event.target.closest('#suggestions button[data-query]');
        const capture = event.target.closest('[data-capture-current-starter]');
        const starter = event.target.closest('[data-use-starter]');
        const qualityCase = event.target.closest('[data-use-case]');
        const context = event.target.closest('[data-use-context]');
        const excerpt = event.target.closest('[data-add-excerpt]');
        if (chip) prepareExample({query: chip.dataset.query}, false);
        else if (starter) prepareExample(JSON.parse(starter.dataset.useStarter), false);
        else if (qualityCase) prepareExample(JSON.parse(qualityCase.dataset.useCase), true);
        else if (capture) {
            byId('starter-content').value = question.value;
            const name = byId('starter-name');
            if (!name.value) name.value = question.value.slice(0, 80);
            name.focus();
        } else if (context) {
            const field = byId('task-background');
            if (field.value.trim()) setText('draft-status', 'Current background retained. Clear that field before choosing another.');
            else {
                field.value = JSON.parse(context.dataset.useContext).background;
                rememberTask('Background prepared. Include it explicitly before sending.');
            }
            reviewContext(field);
        } else if (excerpt) {
            const passage = byId('selected-excerpt').value;
            if (!passage.trim() || passage.length > 12000) {
                setText('draft-status', 'Select a passage between 1 and 12,000 characters.');
                byId('selected-excerpt').focus();
                return;
            }
            const field = addSource({label: excerpt.dataset.addExcerpt.slice(0, 200), passage});
            if (field) {
                rememberTask('Source excerpt prepared. Include it explicitly before sending.');
                reviewContext(field);
            }
        }
    });

    clearApproval();
    const draft = readDraft();
    if (draft) {
        question.value = draft.query;
        const advisorsAvailable = !draft.panel_id || chooseAdvisors(draft.panel_id, draft.roles);
        if (Array.from(rounds.options).some(option => option.value === draft.rounds)) rounds.value = draft.rounds;
        advisorModel.value = typeof draft.advisor_model === 'string' ? draft.advisor_model : '';
        synthesisModel.value = typeof draft.synthesis_model === 'string' ? draft.synthesis_model : '';
        for (const field of briefFields) {
            const value = draft.brief?.[field.dataset.taskField];
            if (typeof value === 'string') field.value = value;
        }
        if (Array.isArray(draft.sources)) draft.sources.slice(0, 8).forEach(addSource);
        if (typeof draft.key === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(draft.key)) keyField.value = draft.key;
        else newKey();
        const hasDraft = question.value || briefFields.some(field => field.value) || cardHost.children.length;
        rememberTask(!advisorsAvailable
            ? 'Draft recovered. Some saved advisors are unavailable. Review the selection before sending.'
            : hasDraft ? 'Draft recovered. Optional context remains excluded until you include it.' : '', {reuseKey: true});
        if (!storageFailed) {
            try {
                window.localStorage.removeItem(oldQuestionKey);
                window.localStorage.removeItem(oldContextKey);
            } catch (_) { /* The new snapshot takes precedence. */ }
        }
    } else {
        newKey();
        previousInput = JSON.stringify(currentTask());
        updatePlan();
    }
})();
