// Headless behavior coverage using Node's standard library. No browser or packages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../static/js/workspace.js'), 'utf8');

class Element {
    constructor(tag = 'div', props = {}) {
        this.tagName = tag.toUpperCase();
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.listeners = new Map();
        this.value = '';
        this.textContent = '';
        this.disabled = false;
        this.readOnly = false;
        Object.assign(this, props);
    }
    get childNodes() { return [...this.children]; }
    append(child) {
        if (child.parentElement) child.remove();
        this.children.push(child);
        child.parentElement = this;
        return child;
    }
    replaceChildren(...children) {
        this.children.slice().forEach(child => child.remove());
        children.forEach(child => this.append(child));
    }
    contains(node) { return this === node || this.children.some(child => child.contains(node)); }
    matches(selector) {
        return selector.split(',').some(part => {
            const token = part.trim();
            if (token.startsWith('.')) return (this.className || '').split(' ').includes(token.slice(1));
            if (token === '[data-saved-result-id]') return 'savedResultId' in this.dataset;
            if (token === '[data-forget-result-id]') return 'forgetResultId' in this.dataset;
            if (token === 'button[data-copy-target]') return this.tagName === 'BUTTON' && 'copyTarget' in this.dataset;
            if (token === 'button[data-retry-at]') return this.tagName === 'BUTTON' && 'retryAt' in this.dataset;
            if (token === 'input[name="acknowledge"]') return this.tagName === 'INPUT' && this.name === 'acknowledge';
            if (token.startsWith('[data-run-')) {
                const key = token.slice(6, -1).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
                return key in this.dataset;
            }
            if (token === 'input:not([type="hidden"])') return this.tagName === 'INPUT' && this.type !== 'hidden';
            return this.tagName === token.toUpperCase();
        });
    }
    closest(selector) { return this.matches(selector) ? this : this.parentElement && this.parentElement.closest(selector); }
    querySelectorAll(selector) {
        return this.children.flatMap(child => [
            ...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)
        ]);
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    addEventListener(name, callback) {
        if (!this.listeners.has(name)) this.listeners.set(name, []);
        this.listeners.get(name).push(callback);
    }
    removeEventListener(name, callback) {
        this.listeners.set(name, (this.listeners.get(name) || []).filter(value => value !== callback));
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    focus() { this.focused = true; }
    select() { this.selected = true; }
    requestSubmit() { this.submitted = true; }
    remove() {
        this.parentElement.children = this.parentElement.children.filter(child => child !== this);
        this.parentElement = null;
    }
}

function setup({storage = {}, unavailableStorage = false, copyFails = false} = {}) {
    const body = new Element('body');
    const response = body.append(new Element('section', {id: 'response'}));
    const resume = body.append(new Element('section', {id: 'resumePanel'}));
    const status = body.append(new Element('p', {id: 'request-status'}));
    const elapsed = body.append(new Element('p', {id: 'request-elapsed'}));
    const form = body.append(new Element('form', {id: 'advisorForm'}));
    const query = form.append(new Element('textarea', {id: 'query', value: 'My dictated question'}));
    const roles = form.append(new Element('input', {type: 'checkbox'}));
    const submit = form.append(new Element('button', {type: 'submit'}));
    const roundtable = form.append(new Element('button'));
    const retry = response.append(new Element('button', {disabled: true, dataset: {waiting: 'true', retryAt: '100'}}));
    const historyForm = body.append(new Element('form', {id: 'historySearch'}));
    const search = historyForm.append(new Element('input', {id: 'history-query', value: 'old phrase'}));
    const clearSearch = historyForm.append(new Element('button', {id: 'clear-history-search'}));
    const calls = [];
    const triggered = [];
    const fragments = new Map();
    const clipboard = [];
    const stored = new Map(Object.entries(storage));
    const timeouts = new Map();
    const intervals = new Map();
    let timerId = 0;
    let now = 1000;
    const document = {
        body,
        activeElement: null,
        createElement: tag => {
            assert.equal(tag, 'template');
            return {set innerHTML(html) { this.content = fragments.get(html); }};
        },
        querySelector: selector => body.querySelector(selector),
        getElementById: id => [body, ...body.querySelectorAll('*')].find(el => el.id === id) || findId(body, id),
        querySelectorAll: selector => selector.startsWith('#advisorForm button') ? [submit, roundtable] : body.querySelectorAll(selector)
    };
    function findId(parent, id) {
        for (const child of parent.children) {
            if (child.id === id) return child;
            const nested = findId(child, id);
            if (nested) return nested;
        }
        return null;
    }
    vm.runInNewContext(source, {
        document,
        window: {
            addEventListener() {},
            htmx: {
                ajax: (...args) => calls.push(args),
                process() {},
                trigger: (target, name, detail = {}) => {
                    triggered.push(name);
                    for (const callback of body.listeners.get(name) || []) callback({target, detail});
                }
            }
        },
        navigator: {clipboard: {writeText: async value => { if (copyFails) throw Error('denied'); clipboard.push(value); }}},
        localStorage: {
            getItem: key => { if (unavailableStorage) throw Error('blocked'); return stored.get(key) || null; },
            setItem: (key, value) => { if (unavailableStorage) throw Error('blocked'); stored.set(key, value); },
            removeItem: key => { if (unavailableStorage) throw Error('blocked'); stored.delete(key); }
        },
        Date: {now: () => now},
        encodeURIComponent,
        setTimeout: callback => { const id = ++timerId; timeouts.set(id, callback); return id; },
        clearTimeout: id => timeouts.delete(id),
        setInterval: callback => { const id = ++timerId; intervals.set(id, callback); return id; },
        clearInterval: id => intervals.delete(id)
    });
    async function fire(name, detail = {}, target = body) {
        const event = {detail, target, prevented: false, preventDefault() { this.prevented = true; }};
        for (const callback of body.listeners.get(name) || []) await callback(event);
        return event;
    }
    async function send(detail) {
        const before = await fire('htmx:beforeRequest', detail);
        if (!before.prevented) await fire('htmx:beforeSend', detail);
        return before;
    }
    async function receive(source, xhr) {
        // HTMX dispatches beforeOnLoad on its original source before reading
        // HX-Retarget, including when that source was detached by a newer swap.
        const event = {detail: {xhr}, prevented: false, preventDefault() { this.prevented = true; }};
        for (const callback of source.listeners.get('htmx:beforeOnLoad') || []) await callback(event);
        for (const callback of xhr.listeners.get('loadend') || []) callback();
        return event;
    }
    function network({status = 200, trigger = '', frame} = {}) {
        const responseText = frame ? `run-fixture-${fragments.size}` : '';
        if (frame) {
            const fragment = new Element('div');
            fragment.append(frame);
            fragments.set(responseText, fragment);
        }
        return new Element('xhr', {status, responseText, getResponseHeader: name => name === 'HX-Trigger' ? trigger : null});
    }
    return {
        document, body, response, resume, status, elapsed, query, roles, submit, roundtable, retry, historyForm, search, clearSearch,
        calls, clipboard, stored, fire, send, receive, network, triggered,
        tick: seconds => { now += seconds * 1000; for (const callback of intervals.values()) callback(); },
        flush: () => { const callbacks = [...timeouts.values()]; timeouts.clear(); callbacks.forEach(callback => callback()); }
    };
}

function addNotes(env) {
    const notes = env.response.append(new Element('section', {className: 'personal-notes'}));
    const form = notes.append(new Element('form'));
    const title = form.append(new Element('input', {value: 'My title'}));
    const next = form.append(new Element('textarea', {id: 'next', value: 'Take one step'}));
    const status = form.append(new Element('select', {value: 'waiting'}));
    const dirty = form.append(new Element('p', {className: 'note-dirty-status'}));
    return {notes, form, title, next, status, dirty};
}

test('history and notes requests never mark the result busy; generation locks only buttons', async () => {
    const env = setup();
    await env.fire('htmx:beforeRequest', {target: env.resume, xhr: {}});
    assert.equal(env.response.attributes['aria-busy'], undefined);
    const xhr = {};
    await env.send({target: env.response, xhr, requestConfig: {path: '/roundtable'}});
    assert.equal(env.response.attributes['aria-busy'], 'true');
    assert.equal(env.submit.disabled, true);
    assert.equal(env.roundtable.disabled, true);
    assert.equal(env.query.disabled, false);
    assert.equal(env.roles.disabled, false);
    assert.equal(env.query.value, 'My dictated question');
    const duplicate = await env.fire('htmx:beforeRequest', {target: env.response, xhr: {}});
    assert.equal(duplicate.prevented, true);
    await env.fire('htmx:afterRequest', {target: env.resume, xhr: {}});
    assert.equal(env.submit.disabled, true);
    env.tick(2);
    assert.match(env.elapsed.textContent, /Elapsed: 2 seconds/);
    assert.doesNotMatch(env.status.textContent, /Elapsed: 2 seconds/, "elapsed time does not repeatedly update the live region");
    await env.fire('htmx:afterRequest', {xhr, successful: true});
    assert.equal(env.submit.disabled, false);
    assert.equal(env.retry.disabled, true, 'the existing retry countdown remains locked');
    assert.equal(env.response.attributes['aria-busy'], 'false');
    assert.match(env.status.textContent, /Request finished/);
});

test('request transport failure releases buttons without clearing the dictated question', async () => {
    const env = setup();
    const xhr = {};
    await env.send({target: env.response, xhr});
    await env.fire('htmx:afterRequest', {xhr, error: 'htmx:afterRequest'});
    await env.fire('htmx:timeout', {xhr, error: 'htmx:timeout'});
    assert.equal(env.submit.disabled, false);
    assert.equal(env.query.value, 'My dictated question');
    assert.match(env.status.textContent, /could not finish/);
});

test('a retry countdown that expires during another request stays ready afterward', async () => {
    const env = setup();
    const xhr = {};
    await env.send({target: env.response, xhr});
    delete env.retry.dataset.waiting;
    await env.fire('htmx:afterRequest', {xhr, successful: false});
    assert.equal(env.retry.disabled, false);
});

test('last-opened result restores only a resume lookup, with no advisor submission', async () => {
    const env = setup({storage: {'ai-advisors-last-result': 'abcdef12'}});
    const detail = {target: env.resume, parameters: {}};
    await env.fire('htmx:configRequest', detail);
    assert.equal(detail.parameters.result_id, 'abcdef12');
    assert.equal(env.calls.length, 0);
    const marker = env.response.append(new Element('div', {dataset: {savedResultId: '1234abcd'}}));
    await env.fire('resultSaved');
    await env.fire('htmx:afterSwap', {target: new Element('div')}, marker);
    env.flush();
    assert.equal(env.stored.get('ai-advisors-last-result'), '1234abcd');
    assert.equal(env.calls.length, 1, 'save and swap notifications coalesce into one refresh');
    assert.equal(env.calls[0][0], 'GET');
    assert.equal(env.calls[0][1], '/resume?result_id=1234abcd');
});

test('missing or invalid saved IDs fall back to ordinary history', async () => {
    const env = setup({storage: {'ai-advisors-last-result': 'abcdef12'}});
    const marker = env.resume.append(new Element('div', {dataset: {forgetResultId: 'abcdef12'}}));
    await env.fire('htmx:afterSwap', {target: marker});
    assert.equal(env.stored.has('ai-advisors-last-result'), false);
    const detail = {target: env.resume, parameters: {}};
    await env.fire('htmx:configRequest', detail);
    assert.equal(detail.parameters.result_id, undefined);
    const malformed = setup({storage: {'ai-advisors-last-result': '../query'}});
    assert.equal(malformed.stored.has('ai-advisors-last-result'), false);
});

test('unavailable browser storage still permits an in-session return point', async () => {
    const env = setup({unavailableStorage: true});
    const marker = env.response.append(new Element('div', {dataset: {savedResultId: '1234abcd'}}));
    await env.fire('htmx:afterSwap', {target: marker});
    env.flush();
    assert.equal(env.calls[0][1], '/resume?result_id=1234abcd');
});

test('copy succeeds without altering reusable text', async () => {
    const env = setup();
    const block = env.response.append(new Element('div', {className: 'copy-block'}));
    const field = block.append(new Element('textarea', {id: 'copy-text', value: 'Reusable\nDictated text'}));
    const button = block.append(new Element('button', {dataset: {copyTarget: 'copy-text'}}));
    const status = block.append(new Element('p', {className: 'copy-status'}));
    await env.fire('click', {}, button);
    assert.deepEqual(env.clipboard, ['Reusable\nDictated text']);
    assert.equal(status.textContent, 'Copied.');
    assert.equal(field.value, 'Reusable\nDictated text');
});

test('clipboard denial preserves and selects readable text for manual copy', async () => {
    const env = setup({copyFails: true});
    const block = env.response.append(new Element('div', {className: 'copy-block'}));
    const field = block.append(new Element('textarea', {id: 'copy-text', value: 'Next step'}));
    const button = block.append(new Element('button', {dataset: {copyTarget: 'copy-text'}}));
    const status = block.append(new Element('p', {className: 'copy-status'}));
    await env.fire('click', {}, button);
    assert.equal(field.focused, true);
    assert.equal(field.selected, true);
    assert.equal(field.value, 'Next step');
    assert.match(status.textContent, /unavailable/);
});

test('only preserved-value personal-note errors opt in to HTTP error swapping', async () => {
    const env = setup();
    const {notes} = addNotes(env);
    const detail = {target: notes, xhr: {status: 503, responseText: '<section class="personal-notes">preserved</section>'}};
    await env.fire('htmx:beforeSwap', detail);
    assert.equal(detail.shouldSwap, true);
    assert.equal(detail.isError, false);
    const unrelated = {target: env.response, xhr: {status: 503, responseText: 'failed'}};
    await env.fire('htmx:beforeSwap', unrelated);
    assert.equal(unrelated.shouldSwap, undefined);
});

test('notes lock after serialization and unlock on failure, retaining dictated text', async () => {
    const env = setup();
    const note = addNotes(env);
    const xhr = {};
    await env.fire('htmx:beforeRequest', {target: note.notes, elt: note.form, xhr});
    assert.equal(note.next.readOnly, false, 'fields remain serializable through beforeRequest');
    assert.equal(note.status.disabled, false);
    await env.fire('htmx:beforeSend', {elt: note.form, xhr});
    assert.equal(note.next.readOnly, true, 'dictation cannot change the submitted snapshot while saving');
    assert.equal(note.title.readOnly, true);
    assert.equal(note.status.disabled, true);
    assert.match(note.dirty.textContent, /Saving personal notes/);
    await env.fire('htmx:sendError', {elt: note.form, xhr});
    assert.equal(note.next.readOnly, false);
    assert.equal(note.status.disabled, false);
    assert.equal(note.next.value, 'Take one step');
    assert.match(note.dirty.textContent, /entered notes remain/);
});

test('successful notes request unlocks controls and edits announce unsaved state', async () => {
    const env = setup();
    const note = addNotes(env);
    const xhr = {};
    await env.fire('htmx:beforeSend', {elt: note.form, xhr});
    await env.fire('htmx:afterRequest', {elt: note.form, xhr, successful: true});
    assert.equal(note.next.readOnly, false);
    assert.equal(note.status.disabled, false);
    await env.fire('input', {}, note.next);
    assert.match(note.dirty.textContent, /Unsaved personal notes/);
});

test('clear search resets the visible form and requests ordinary history', () => {
    const env = setup();
    env.clearSearch.listeners.get('click')[0]();
    assert.equal(env.search.value, '');
    assert.equal(env.search.focused, true);
    assert.equal(env.historyForm.submitted, true);
});

// HTMX returns immediately after a canceled beforeRequest without afterRequest.
test('a protected note draft cannot leave request controls busy after cancellation', async () => {
    const env = setup();
    const guardedSelector = '.personal-notes[data-dirty="true"][data-durable-draft="false"]';
    env.document.querySelector = selector => {
        assert.equal(selector, guardedSelector);
        return {};
    };
    const blocked = await env.send({target: env.response, xhr: {}, requestConfig: {path: '/result/fictional'}});
    assert.equal(blocked.prevented, true);
    assert.equal(env.response.attributes['aria-busy'], undefined);
    assert.equal(env.submit.disabled, false);
    assert.equal(env.roundtable.disabled, false);
    assert.match(env.status.textContent, /Save your personal notes.*discard the draft/);
    // A later Save/Discard clears the guard; a new request must still be allowed.
    env.document.querySelector = () => null;
    const xhr = {};
    const next = await env.send({target: env.response, xhr, requestConfig: {path: '/result/fictional'}});
    assert.equal(next.prevented, false);
    assert.equal(env.response.attributes['aria-busy'], 'true');
    await env.fire('htmx:afterRequest', {xhr, successful: true});
    assert.equal(env.submit.disabled, false);
});

function runView({state = 'running', completed = 1, pause = false, revision = 'first', open = false} = {}) {
    const frame = new Element('div', {className: 'run-frame', dataset: {
        runId: 'fictional-run', runState: state, completed: String(completed), pauseRequested: String(pause)
    }});
    const heading = frame.append(new Element('h2', {dataset: {runHeading: ''}}));
    const label = heading.append(new Element('span', {textContent: pause ? 'pause requested' : state, dataset: {runStateLabel: ''}}));
    const controls = frame.append(new Element('div', {dataset: {runControls: '', revision: `${state}:${pause}`}}));
    const action = controls.append(new Element('form'));
    action.append(new Element('button', {dataset: {runControl: 'pause'}}));
    const output = frame.append(new Element('div', {dataset: {runOutput: '', revision}}));
    const transcript = output.append(new Element('details', {open, dataset: {runDisclosure: 'transcript'}}));
    const summary = transcript.append(new Element('summary'));
    const poll = state === 'running' ? frame.append(new Element('div', {dataset: {runPoll: ''}})) : null;
    return {frame, heading, label, controls, action, output, transcript, summary, poll};
}

test('a Save that finishes after another result opens refreshes history without swapping', async () => {
    const env = setup();
    const first = env.response.append(new Element('div', {className: 'responses-header'}));
    const save = first.append(new Element('button'));
    const saveStatus = env.response.append(new Element('div', {id: 'save-status'}));
    const xhr = env.network({trigger: 'resultSaved'});
    await env.send({target: saveStatus, elt: save, xhr, requestConfig: {path: '/save'}});

    const navigation = {};
    const open = await env.send({target: env.response, elt: env.resume, xhr: navigation, requestConfig: {path: '/result/result-b'}});
    assert.equal(open.prevented, false, 'saving does not lock result navigation');
    const second = new Element('div', {className: 'responses-header', dataset: {savedResultId: 'result-b'}});
    env.response.replaceChildren(second);
    await env.fire('htmx:afterSwap', {target: env.response});
    await env.fire('htmx:afterRequest', {xhr: navigation, successful: true});

    assert.equal((await env.receive(save, xhr)).prevented, true, 'cancel before HTMX resolves response headers');
    assert.equal(env.response.children[0], second);
    assert.equal(env.stored.get('ai-advisors-last-result'), 'result-b');
    assert.deepEqual(env.triggered, ['resultSaved']);
});

test('a late run poll cannot replace saved work, even if it returns during navigation', async () => {
    const env = setup();
    const run = runView();
    env.response.replaceChildren(run.frame);
    await env.fire('htmx:afterSwap', {target: env.response});
    assert.equal(env.submit.disabled, true, 'the visible running frame locks generation');

    const poll = env.network({frame: runView({completed: 2}).frame});
    await env.send({target: run.frame, elt: run.poll, xhr: poll, requestConfig: {path: '/runs/fictional-run'}});
    assert.notEqual(env.response.attributes['aria-busy'], 'true', 'polling does not lock navigation');
    const navigation = {};
    await env.send({target: env.response, elt: env.resume, xhr: navigation, requestConfig: {path: '/result/saved'}});
    assert.equal((await env.receive(run.poll, poll)).prevented, true);
    assert.equal(run.frame.dataset.completed, '1', 'old poll is ignored even before the newer swap arrives');
    const saved = new Element('div', {dataset: {savedResultId: 'saved'}});
    env.response.replaceChildren(saved);
    await env.fire('htmx:afterSwap', {target: env.response});
    assert.equal(env.submit.disabled, true, 'navigation remains pending until afterRequest');
    await env.fire('htmx:afterRequest', {xhr: navigation, successful: true});
    assert.equal(env.submit.disabled, false, 'the previous running view does not keep controls disabled');
    assert.equal(env.roundtable.disabled, false);
    assert.equal(env.response.children[0], saved);
});

test('Pause wins over an older poll and progress preserves an open, focused transcript', async () => {
    const env = setup();
    const run = runView({open: true});
    env.response.replaceChildren(run.frame);
    env.document.activeElement = run.summary;
    const oldPoll = env.network({frame: runView().frame});
    await env.send({target: run.frame, elt: run.poll, xhr: oldPoll, requestConfig: {path: '/runs/fictional-run'}});
    const pause = env.network({frame: runView({pause: true}).frame});
    await env.send({target: run.frame, elt: run.action, xhr: pause, requestConfig: {path: '/runs/fictional-run/pause'}});
    assert.equal((await env.receive(run.action, pause)).prevented, true, 'the response is merged without replacing the frame');
    await env.fire('htmx:afterRequest', {xhr: pause});
    assert.equal(run.frame.dataset.pauseRequested, 'true');
    assert.equal(run.label.textContent, 'pause requested');
    assert.match(env.status.textContent, /Pause requested/);
    assert.equal(run.output.children[0], run.transcript, 'an unchanged output retains its exact nodes');

    assert.equal((await env.receive(run.poll, oldPoll)).prevented, true);
    assert.equal(run.frame.dataset.pauseRequested, 'true', 'late poll cannot undo the pause');
    const next = runView({state: 'paused', revision: 'new answer', completed: 2});
    const poll = env.network({frame: next.frame});
    await env.send({target: run.frame, elt: run.poll, xhr: poll, requestConfig: {path: '/runs/fictional-run'}});
    await env.receive(run.poll, poll);
    assert.equal(env.response.children[0], run.frame);
    assert.equal(run.frame.querySelector('[data-run-poll]'), null);
    assert.equal(run.output.children[0], next.transcript);
    assert.equal(next.transcript.open, true);
    assert.equal(next.summary.focused, true);
    assert.equal(env.submit.disabled, false);
});
