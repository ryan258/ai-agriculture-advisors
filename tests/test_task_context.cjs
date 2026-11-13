const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../static/js/task-context.js'), 'utf8');
const draftKey = 'ai-advisors-task-draft-v4';

function field(props = {}) {
    const events = new Map();
    return {
        value: '', textContent: '', dataset: {}, children: [],
        addEventListener(name, callback) { events.set(name, callback); },
        dispatchEvent(event) { events.get(event.type)?.(event); },
        append(...children) { this.children.push(...children); },
        replaceChildren() { this.children = []; },
        querySelectorAll(selector) {
            return this.children.filter(child => selector === '.source-card'
                ? child.className === 'source-card' : Boolean(child.dataset.sourceField));
        },
        querySelector(selector) { return this.querySelectorAll(selector)[0]; },
        focus() { this.focused = true; },
        ...props
    };
}

function setup(entries = []) {
    const stored = new Map(entries);
    const fields = Object.fromEntries([
        'advisorForm', 'query', 'panel', 'rounds', 'advisor-model', 'synthesis-model',
        'source-cards', 'task-input', 'task-background', 'include-task-context',
        'submission-key', 'draft-status', 'dispatch-context-choice', 'dispatch-context', 'dispatch-sources',
        'dispatch-models', 'run-plan', 'advisor-options', 'clear-draft', 'clear-task-context',
        'new-attempt', 'add-source', 'review-task-context'
    ].map(id => [id, field()]));
    const form = fields.advisorForm;
    const question = fields.query;
    const context = fields['task-background'];
    context.dataset.taskField = 'background';
    const include = fields['include-task-context'];
    const panel = fields.panel;
    panel.value = 'agriculture';
    panel.options = ['agriculture', 'software'].map(value => ({value}));
    const rounds = fields.rounds;
    rounds.value = '1';
    rounds.options = ['1', '2'].map(value => ({value}));
    const rolesByPanel = {
        agriculture: [field({value: 'soil', checked: true})],
        software: [field({value: 'architecture', checked: true}), field({value: 'testing', checked: false})]
    };
    form.querySelectorAll = selector => selector === '[data-task-field]' ? [context] : rolesByPanel[panel.value];
    form.dataset = {advisorModel: 'configured-advisor', synthesisModel: ''};
    const body = field();
    let keys = 0;
    const document = {body, getElementById: id => fields[id], createElement: () => field()};
    vm.runInNewContext(source, {
        document,
        window: {
            crypto: {randomUUID: () => `draft-${++keys}`},
            localStorage: {
                getItem: key => stored.get(key) ?? null,
                setItem: (key, value) => stored.set(key, value),
                removeItem: key => stored.delete(key)
            }
        },
        Event: class Event { constructor(type) { this.type = type; } }
    });
    return {
        fields, stored, include, context, question, rolesByPanel,
        edit(element, value) {
            element.value = value;
            form.dispatchEvent({type: 'input', target: element});
        },
        optIn() {
            include.checked = true;
            include.dispatchEvent({type: 'change', target: include});
        },
        request(route = '/query', submittedQuestion = question.value) {
            const parameters = {query: submittedQuestion};
            body.dispatchEvent({type: 'htmx:configRequest', detail: {path: route, parameters}});
            return {
                brief: JSON.parse(parameters.task_brief),
                sources: JSON.parse(parameters.sources),
                key: parameters.submission_key
            };
        },
        clickExample(query) {
            const chip = {dataset: {query}};
            body.dispatchEvent({type: 'click', target: {
                closest: selector => selector === '#suggestions button[data-query]' ? chip : null
            }});
        }
    };
}

test('restored private material is excluded until selected and editing invalidates the selection', () => {
    const env = setup([[draftKey, JSON.stringify({
        query: 'Original task',
        brief: {background: 'Private fictional details'},
        sources: [{label: 'Private field log', passage: 'Fictional source text'}],
        key: 'existing-run-key'
    })]]);
    assert.equal(env.context.value, 'Private fictional details');
    assert.match(env.fields['dispatch-context'].textContent, /excluded.*1 source excerpt/);
    assert.match(env.fields['dispatch-sources'].textContent, /Private field log/);
    const excluded = env.request();
    assert.deepEqual(excluded.brief, {});
    assert.deepEqual(excluded.sources, []);
    assert.equal(excluded.key, 'existing-run-key');
    env.optIn();
    const included = env.request('/roundtable');
    assert.equal(included.brief.background, 'Private fictional details');
    assert.equal(included.sources[0].passage, 'Fictional source text');
    env.edit(env.question, 'Different dictated task');
    assert.equal(env.include.checked, false);
    assert.deepEqual(env.request().brief, {});
    env.optIn();
    // A value changed without an input event, e.g. from another browser control.
    env.question.value = 'A third task';
    assert.deepEqual(env.request().sources, []);
});

test('start new and apply an example without silently inheriting old task context', () => {
    const env = setup([
        ['ai-advisors-draft', 'Prior question'],
        ['ai-advisors-task-draft-v3', JSON.stringify({brief: {background: 'Prior task data'}, sources: []})]
    ]);
    env.optIn();
    env.fields['clear-draft'].dispatchEvent({type: 'click'});
    env.clickExample('Example question');
    assert.equal(env.question.value, 'Example question');
    assert.equal(env.context.value, 'Prior task data');
    assert.deepEqual(env.request().brief, {});
    assert.equal(env.stored.has('ai-advisors-draft'), false);
    assert.equal(env.stored.has('ai-advisors-task-draft-v3'), false);
});

test('the recovered draft keeps exact advisor selection, rounds, model overrides and run key', () => {
    const env = setup([[draftKey, JSON.stringify({
        query: 'Resume this plan',
        panel_id: 'software',
        roles: ['testing'],
        rounds: '2',
        advisor_model: 'advisor-override',
        synthesis_model: 'synthesis-override',
        key: 'resume-key'
    })]]);
    assert.equal(env.fields.panel.value, 'software');
    assert.deepEqual(env.rolesByPanel.software.map(role => role.checked), [false, true]);
    assert.equal(env.fields.rounds.value, '2');
    assert.match(env.fields['dispatch-models'].textContent, /advisor-override.*synthesis-override/);
    assert.equal(env.request().key, 'resume-key');
    env.fields['new-attempt'].dispatchEvent({type: 'click'});
    assert.notEqual(env.request().key, 'resume-key');
});
