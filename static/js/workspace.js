// Local convenience controls; saved content is never submitted to an advisor here.
(() => {
    const returnKey = 'ai-advisors-last-result';
    const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
    let returnId = '';
    let activeRequest = null;
    let elapsedTimer;
    let startedAt = 0;
    let resumeRefresh;
    let viewVersion = 0;
    let listedRunState = '';
    const savingNotes = new Map();
    const response = document.getElementById('response');
    const unsafeDraft = () => document.querySelector('.personal-notes[data-dirty="true"][data-durable-draft="false"]');
    const visibleRun = () => response && response.querySelector('.run-frame');
    const running = frame => Boolean(frame && ['queued', 'running'].includes(frame.dataset.runState));

    try {
        const savedId = localStorage.getItem(returnKey);
        if (validId(savedId)) returnId = savedId;
        else if (savedId) localStorage.removeItem(returnKey);
    } catch (_) { /* History remains available when browser storage is unavailable. */ }

    function refreshResume() {
        const panel = document.getElementById('resumePanel');
        if (panel && window.htmx) {
            const url = returnId ? `/resume?result_id=${encodeURIComponent(returnId)}` : '/resume';
            window.htmx.ajax('GET', url, {target: panel, source: panel, swap: 'innerHTML'});
        }
    }

    function scheduleResumeRefresh() {
        clearTimeout(resumeRefresh);
        resumeRefresh = setTimeout(refreshResume, 0);
    }

    function lockNotes(detail) {
        const notes = detail.elt && detail.elt.closest('.personal-notes');
        if (!notes || savingNotes.has(detail.xhr)) return;
        const fields = Array.from(notes.querySelectorAll('input:not([type="hidden"]), textarea, select, button[data-discard-note-draft]'), field => ({
            field, readOnly: field.readOnly, disabled: field.disabled
        }));
        fields.forEach(({field}) => {
            if (field.tagName === 'SELECT' || field.tagName === 'BUTTON') field.disabled = true;
            else field.readOnly = true;
        });
        savingNotes.set(detail.xhr, fields);
        const status = notes.querySelector('.note-dirty-status');
        if (status) status.textContent = 'Saving personal notes. Editing will be available when this request finishes.';
    }

    function unlockNotes(detail) {
        const fields = savingNotes.get(detail.xhr);
        if (!fields) return;
        fields.forEach(({field, readOnly, disabled}) => {
            field.readOnly = readOnly;
            field.disabled = disabled;
        });
        savingNotes.delete(detail.xhr);
    }

    function recordSavedResult(target) {
        if (!target || !target.querySelectorAll) return;
        const missing = [];
        if (target.matches && target.matches('[data-forget-result-id]')) missing.push(target);
        missing.push(...target.querySelectorAll('[data-forget-result-id]'));
        missing.forEach(marker => {
            if (marker.dataset.forgetResultId === returnId) {
                returnId = '';
                try { localStorage.removeItem(returnKey); } catch (_) {}
            }
        });
        const markers = [];
        if (target.matches && target.matches('[data-saved-result-id]')) markers.push(target);
        markers.push(...target.querySelectorAll('[data-saved-result-id]'));
        if (markers.length && validId(markers[0].dataset.savedResultId)) {
            returnId = markers[0].dataset.savedResultId;
            try { localStorage.setItem(returnKey, returnId); } catch (_) {}
            scheduleResumeRefresh();
        }
    }

    function requestStatus(message) {
        const status = document.getElementById('request-status');
        if (status && status.textContent !== message) status.textContent = message;
    }

    function elapsedText() {
        const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
        return `Elapsed: ${seconds} second${seconds === 1 ? '' : 's'}.`;
    }

    function syncControls() {
        const frame = visibleRun();
        const runActive = running(frame);
        document.querySelectorAll('#advisorForm button[type="submit"], #advisorForm button[hx-post="/roundtable"]').forEach(button => {
            button.disabled = Boolean(activeRequest || runActive);
        });
        if (!response) return;
        response.setAttribute('aria-live', frame ? 'off' : 'polite');
        response.querySelectorAll('button[data-retry-at]').forEach(button => {
            if (activeRequest) button.dataset.requestPending = 'true';
            else delete button.dataset.requestPending;
            button.disabled = Boolean(activeRequest || button.dataset.waiting);
        });
    }

    function announceRun() {
        const frame = visibleRun();
        if (!frame) return false;
        const {runId, runState, completed, pauseRequested} = frame.dataset;
        requestStatus(pauseRequested === 'true'
            ? 'Pause requested. Waiting for already started provider work.'
            : `Working run ${runState}. ${completed || 0} completed contributions checkpointed locally.`);
        const runStateKey = `${runId}:${runState}`;
        if (listedRunState !== runStateKey) {
            listedRunState = runStateKey;
            window.htmx.trigger(document.body, 'runChanged');
        }
        return true;
    }

    function watchResponse(source, xhr, onLoad) {
        // The response event is dispatched on the original request element, even
        // if it has since been removed and its event can no longer reach body.
        const guard = event => {
            if (event.detail.xhr === xhr) onLoad(event);
        };
        source.addEventListener('htmx:beforeOnLoad', guard);
        xhr.addEventListener('loadend', () => source.removeEventListener('htmx:beforeOnLoad', guard), {once: true});
    }

    function scopeSave(source, xhr) {
        if (!response || !source) return;
        watchResponse(source, xhr, event => {
            if (response.contains(source)) return;
            event.preventDefault();
            // Refresh history independently of whichever answer is visible.
            if (xhr.status >= 200 && xhr.status < 300 && xhr.getResponseHeader('HX-Trigger') === 'resultSaved') {
                window.htmx.trigger(document.body, 'resultSaved');
            }
        });
    }

    function updateRunRegion(frame, incoming, region) {
        const selector = `[data-run-${region}]`;
        const current = frame.querySelector(selector);
        const next = incoming.querySelector(selector);
        if (!current || !next || current.dataset.revision === next.dataset.revision) return;

        const disclosures = new Map(Array.from(current.querySelectorAll('[data-run-disclosure]'), element => [element.dataset.runDisclosure, element.open]));
        next.querySelectorAll('[data-run-disclosure]').forEach(element => {
            if (disclosures.has(element.dataset.runDisclosure)) element.open = disclosures.get(element.dataset.runDisclosure);
        });
        const active = document.activeElement;
        const restoreFocus = Boolean(active && current.contains(active));
        const disclosure = restoreFocus && active.closest('[data-run-disclosure]');
        const disclosureId = disclosure && disclosure.dataset.runDisclosure;
        const control = restoreFocus && active.dataset.runControl;
        const acknowledgement = current.querySelector('input[name="acknowledge"]');
        const nextAcknowledgement = next.querySelector('input[name="acknowledge"]');
        if (acknowledgement && nextAcknowledgement) nextAcknowledgement.checked = acknowledgement.checked;

        current.replaceChildren(...next.childNodes);
        current.dataset.revision = next.dataset.revision;
        window.htmx.process(current);
        window.htmx.trigger(current, 'htmx:afterSwap', {target: current});
        if (restoreFocus) {
            const focusedDisclosure = Array.from(current.querySelectorAll('[data-run-disclosure]')).find(element => element.dataset.runDisclosure === disclosureId);
            const focusedControl = Array.from(current.querySelectorAll('[data-run-control]')).find(element => element.dataset.runControl === control);
            const byId = active.id && document.getElementById(active.id);
            const sameLink = active.tagName === 'A' && Array.from((focusedDisclosure || current).querySelectorAll('a')).find(element => element.href === active.href && element.textContent === active.textContent);
            const replacement = focusedControl || (byId && current.contains(byId) && byId) || sameLink || (focusedDisclosure && focusedDisclosure.querySelector('summary'));
            const focusTarget = replacement && !replacement.disabled ? replacement : frame.querySelector('[data-run-heading]');
            if (focusTarget) focusTarget.focus({preventScroll: true});
        }
    }

    function updateRun(frame, xhr) {
        const fragment = document.createElement('template');
        fragment.innerHTML = xhr.responseText;
        const incoming = fragment.content.querySelector('.run-frame');
        if (!incoming || incoming.dataset.runId !== frame.dataset.runId) return false;

        Object.assign(frame.dataset, incoming.dataset);
        for (const key of ['state-label', 'attempts', 'error']) {
            const current = frame.querySelector(`[data-run-${key}]`);
            const next = incoming.querySelector(`[data-run-${key}]`);
            if (current && next && current.textContent !== next.textContent) current.textContent = next.textContent;
            if (current && next && current.hidden !== next.hidden) current.hidden = next.hidden;
        }
        updateRunRegion(frame, incoming, 'controls');
        updateRunRegion(frame, incoming, 'output');
        const poll = frame.querySelector('[data-run-poll]');
        const nextPoll = incoming.querySelector('[data-run-poll]');
        if (poll && !nextPoll) poll.remove();
        if (!poll && nextPoll) {
            frame.append(nextPoll);
            window.htmx.process(nextPoll);
        }
        syncControls();
        announceRun();
        return true;
    }

    function finishRequest(detail, failed) {
        if (!activeRequest || detail.xhr !== activeRequest) return;
        clearInterval(elapsedTimer);
        activeRequest = null;
        if (response) response.setAttribute('aria-busy', 'false');
        syncControls();
        if (!failed && announceRun()) return;
        requestStatus(failed
            ? `Request could not finish. Your question remains in the form. Review the error or try again. ${elapsedText()}`
            : `Request finished. Review the result and any recovery message below. ${elapsedText()}`);
    }

    document.body.addEventListener('htmx:configRequest', event => {
        if (event.detail.target && event.detail.target.id === 'resumePanel' && returnId) {
            event.detail.parameters.result_id = returnId;
        }
    });

    document.body.addEventListener('htmx:beforeRequest', event => {
        if (!response) return;
        const detail = event.detail;
        const frame = detail.target && detail.target.matches('.run-frame') && detail.target;
        const poll = frame && detail.elt && detail.elt.dataset.runPoll !== undefined;
        if (detail.target !== response && !frame) return;
        if (activeRequest || (frame && frame !== visibleRun())) {
            event.preventDefault();
        } else if (!poll && unsafeDraft()) {
            event.preventDefault();
            requestStatus('Save your personal notes, or copy all notes and discard the draft before leaving.');
        }
    });

    document.body.addEventListener('htmx:beforeSend', event => {
        const detail = event.detail;
        const path = detail.requestConfig && detail.requestConfig.path || '';
        const frame = detail.target && detail.target.matches('.run-frame') && detail.target;
        const poll = frame && detail.elt && detail.elt.dataset.runPoll !== undefined;
        if (response && !poll && (detail.target === response || frame)) {
            // A canceled beforeRequest never reaches beforeSend or afterRequest.
            activeRequest = detail.xhr;
            viewVersion += 1;
            lastMilestone = '';
            startedAt = Date.now();
            response.setAttribute('aria-busy', 'true');
            syncControls();
            const opening = (path.startsWith('/result/') && !path.endsWith('/retry')) || /^\/runs\/[^/]+$/.test(path);
            requestStatus(opening ? 'Opening saved or working results.' : 'Submitting request. Your current question stays in the form.');
            const elapsed = document.getElementById('request-elapsed');
            if (elapsed) elapsed.textContent = elapsedText();
            elapsedTimer = setInterval(() => { if (elapsed) elapsed.textContent = elapsedText(); }, 1000);
        }
        if (path === '/save') scopeSave(detail.elt, detail.xhr);
        if (frame) {
            const version = viewVersion;
            watchResponse(detail.elt, detail.xhr, load => {
                if (version !== viewVersion || frame !== visibleRun()) { load.preventDefault(); return; }
                if (!poll && detail.xhr.status >= 400) return; // Preserve the normal operation error fragment.
                load.preventDefault();
                if (detail.xhr.status >= 400 || !updateRun(frame, detail.xhr)) {
                    if (poll) requestStatus('Working run status could not refresh. Existing progress remains visible.');
                    else detail.failed = true;
                }
            });
        }
        // Values are already serialized. Lock only while this note snapshot is saving.
        lockNotes(detail);
    });

    document.body.addEventListener('htmx:afterRequest', event => {
        const detail = event.detail;
        finishRequest(detail, Boolean(detail.error) || detail.failed === true || detail.successful === false);
        unlockNotes(detail);
    });

    ['htmx:sendError', 'htmx:timeout', 'htmx:sendAbort'].forEach(name => {
        document.body.addEventListener(name, event => {
            finishRequest(event.detail, true);
            unlockNotes(event.detail);
            const notes = event.detail.elt && event.detail.elt.closest('.personal-notes');
            const status = notes && notes.querySelector('.note-dirty-status');
            if (status) status.textContent = 'Could not save. Your entered notes remain here. Try Save personal notes again.';
        });
    });

    document.body.addEventListener('htmx:beforeSwap', event => {
        const target = event.detail.target;
        const xhr = event.detail.xhr;
        if (xhr && xhr.status >= 400 && xhr.responseText.includes('data-operation-error') && target && ['operation-status', 'save-status', 'roundtable-retry-status'].includes(target.id)) {
            event.detail.shouldSwap = true;
            event.detail.isError = true;
        }
        if (target && target.matches('.personal-notes') &&
            [400, 403, 404, 503].includes(xhr.status) &&
            xhr.responseText.includes('personal-notes')) {
            // Only the notes endpoint's own preserved-value fragment opts in.
            event.detail.shouldSwap = true;
            event.detail.isError = false;
        }
        if (target && target.id === 'response' && xhr.status === 404 &&
            xhr.responseText.includes('data-forget-result-id')) {
            event.detail.shouldSwap = true;
        }
    });

    document.body.addEventListener('htmx:afterSwap', event => {
        // outerHTML swaps replace detail.target; the event bubbles from the new node.
        const target = event.target && event.target !== document.body ? event.target : event.detail.target;
        recordSavedResult(target);
        syncControls();
        if (target === response) announceRun();
    });
    document.body.addEventListener('resultSaved', scheduleResumeRefresh);

    window.addEventListener('beforeunload', event => {
        if (unsafeDraft()) { event.preventDefault(); event.returnValue = ''; }
    });

    document.body.addEventListener('input', event => {
        const notes = event.target.closest('.personal-notes');
        if (!notes) return;
        const status = notes.querySelector('.note-dirty-status');
        if (status) status.textContent = 'Unsaved personal notes. Choose Save personal notes to keep this stopping point.';
        const savedStatus = notes.querySelector('.save-status');
        if (savedStatus) savedStatus.remove();
    });

    document.body.addEventListener('click', async event => {
        const button = event.target.closest('button[data-copy-target]');
        if (!button) return;
        const field = document.getElementById(button.dataset.copyTarget);
        const block = button.closest('.copy-block, .personal-notes');
        const status = block && block.querySelector('.copy-status');
        if (!field || !status) return;
        const value = field.value === undefined ? field.textContent : field.value;
        if (!value.trim()) {
            status.textContent = 'Nothing to copy yet.';
            field.focus();
            return;
        }
        try {
            await navigator.clipboard.writeText(value);
            status.textContent = 'Copied.';
        } catch (_) {
            field.focus();
            if (field.select) field.select();
            status.textContent = 'Clipboard access was unavailable. The text is selected and remains available to copy.';
        }
    });

    const clearSearch = document.getElementById('clear-history-search');
    if (clearSearch) clearSearch.addEventListener('click', () => {
        const query = document.getElementById('history-query');
        const form = document.getElementById('historySearch');
        if (form && form.reset) form.reset();
        if (query) {
            query.value = '';
            query.focus();
        }
        if (form) form.requestSubmit();
    });
})();
