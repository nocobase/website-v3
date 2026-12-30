import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkCjkFriendly from 'remark-cjk-friendly';
import { answerRequest, readAnswer, sessionId, citationPath, verifiedCitations } from '../lib/ask.mjs';
import { askUi, progressMessage } from '../lib/ask-ui.mjs';

import { setupSelectionAsk } from './selection-ask.mjs';

let currentDialog;
let destroyDialog;
let bindPage;
let cleanupPage;

function initDialog(root, dialog) {
  const dialogController = new AbortController();
  const { signal: dialogSignal } = dialogController;
  const ui = askUi[root.dataset.lang] || askUi.en;
  const articles = JSON.parse(root.dataset.articles);
  const paths = new Set(Object.keys(articles));
  const messages = dialog.querySelector('.doc-chat-messages');
  const input = dialog.querySelector('textarea');
  const viewport = dialog.querySelector('.doc-chat-scroll');
  const welcome = dialog.querySelector('[data-chat-welcome]');
  const composer = dialog.querySelector('[data-ask-form]');
  const send = dialog.querySelector('[data-chat-send]');
  const quoteCard = dialog.querySelector('[data-chat-quote]');
  const quoteText = dialog.querySelector('[data-quote-text]');
  const quoteError = dialog.querySelector('[data-quote-error]');
  let quote = '';
  const withQuote = question => quote ? `${ui.quote}:\n${quote}\n\n${question.trim()}` : question;
  const validateQuote = question => {
    const valid = [...withQuote(question).trim()].length <= 500;
    quoteError.hidden = valid;
    return valid;
  };
  const setQuote = text => {
    quote = text;
    quoteText.textContent = text;
    quoteCard.hidden = !text;
    quoteText.title = text;
    input.placeholder = text ? ui.quotePlaceholder : ui.placeholder;
    validateQuote(input.value);
  };
  let active;
  let continuationId;
  let latestBody;
  let selectionAsk;
  let launcher;
  let externalForms = [];
  let opener;
  const isInsideDialog = el => el === composer || Boolean(dialog.contains?.(el));
  const element = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const busy = value => {
    selectionAsk?.setBusy(value);
    externalForms.forEach(form => {
      form.querySelector('button[type="submit"]').disabled = value;
    });
    send.type = value ? 'button' : 'submit';
    send.setAttribute('aria-label', value ? ui.cancel : ui.send);
    send.title = value ? `${ui.cancel} (Esc)` : ui.send;
    send.querySelector('[data-send-icon]').hidden = value;
    send.querySelector('[data-stop-icon]').hidden = !value;
  };
  const open = () => {
    if (!dialog.open) { opener = document.activeElement; dialog.show(); }
    if (launcher) { launcher.setAttribute('aria-expanded', 'true'); }
    document.getElementById('docSearch')?.close();
    document.getElementById('nav')?.classList.remove('open');
    document.getElementById('menuBtn')?.setAttribute('aria-expanded', 'false');
    input.focus();
  };
  // Construct DOM from Markdown, dropping raw HTML, images and unverified links.
  const markdown = (text, parent, citations) => {
    const allowed = new Map(citations.map(c => [c.url, c]));
    const isSource = node => node.type === 'link' && node.children.length === 1 &&
      node.children[0].type === 'text' && node.children[0].value === 'source';
    const render = (node, into) => {
      if (node.type === 'html' || node.type === 'image') return;
      if (node.type === 'text') { into.append(document.createTextNode(node.value)); return; }
      if (node.type === 'code') {
        const block = element('div', '', 'doc-chat-code');
        const tools = element('div', '', 'doc-chat-code-tools');
        const copy = element('button', ui.copy);
        copy.type = 'button';
        copy.setAttribute('aria-live', 'polite');
        const pre = element('pre');
        pre.append(element('code', node.value));
        copy.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(node.value);
            copy.textContent = ui.copied;
          } catch {
            const range = document.createRange();
            range.selectNodeContents(pre);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            copy.textContent = ui.copyManually;
          }
        });
        tools.append(element('span', node.lang), copy);
        block.append(tools, pre);
        into.append(block);
        return;
      }
      if (node.type === 'table') {
        const wrapper = element('div', '', 'doc-chat-table');
        const table = element('table');
        const head = element('thead');
        const body = element('tbody');
        node.children.forEach((row, index) => {
          const tr = element('tr');
          for (let column = 0; column < node.children[0].children.length; column++) {
            const cell = element(index === 0 ? 'th' : 'td');
            if (index === 0) cell.scope = 'col';
            for (const child of row.children[column]?.children || []) render(child, cell);
            tr.append(cell);
          }
          (index === 0 ? head : body).append(tr);
        });
        table.append(head, body);
        wrapper.append(table);
        into.append(wrapper);
        return;
      }
      if (node.type === 'inlineCode') { into.append(element('code', node.value)); return; }
      if (node.type === 'break') { into.append(element('br')); return; }
      let tag = { paragraph: 'p', strong: 'strong', emphasis: 'em', delete: 'del', blockquote: 'blockquote', listItem: 'li', thematicBreak: 'hr' }[node.type];
      if (node.type === 'heading') tag = node.depth <= 3 ? 'h3' : 'h4';
      if (node.type === 'list') tag = node.ordered ? 'ol' : 'ul';
      if (isSource(node)) {
        const citation = allowed.get(node.url);
        if (!citation) return;
        const href = citationPath(citation.url, paths);
        const link = element('a', '', 'doc-chat-inline-source');
        link.href = href;
        link.title = `${ui.sources} · ${articles[href.split('#')[0]] || citation.title}`;
        link.setAttribute('aria-label', link.title);
        into.append(link);
        return;
      }
      if (node.type === 'link' && allowed.has(node.url)) tag = 'a';
      const target = tag ? element(tag) : into;
      if (tag === 'a') target.href = citationPath(node.url, paths);
      if (tag === 'ol' && Number.isInteger(node.start)) target.start = node.start;
      if (node.type === 'paragraph') {
        const primary = node.children.find(child => isSource(child) && allowed.has(child.url));
        for (const child of node.children) if (!isSource(child)) render(child, target);
        if (primary) render(primary, target);
      } else {
        for (const child of node.children || []) render(child, target);
      }
      if (tag) into.append(target);
    };
    render(unified().use(remarkParse).use(remarkGfm).use(remarkCjkFriendly).parse(text), parent);
  };
  const appendMessage = (turnNode, text, user = false) => {
    const wrapper = element('section', '', user ? 'doc-chat-message is-user' : 'doc-chat-message');
    wrapper.setAttribute('aria-label', user ? ui.you : ui.assistant);
    const body = element('div', text, user ? 'doc-chat-user' : 'doc-chat-answer');
    wrapper.append(body);
    turnNode.append(wrapper);
    return body;
  };
  const renderAnswer = (data, body) => {
    body.replaceChildren();
    const citations = verifiedCitations(data.citations, paths);
    if (data.status !== 'answered') body.append(element('p', ui[data.status], 'doc-chat-notice'));
    if ((data.degraded && data.status !== 'insufficient_evidence') || (data.status === 'answered' && !citations.length)) body.append(element('p', ui.degraded, 'doc-chat-notice'));
    // Do not present an ungrounded or legacy-corpus answer as a summary of this site's docs.
    if (data.status === 'answered' && !citations.length) return;
    if (data.answer && (data.status !== 'insufficient_evidence' || (citations.length > 0 && citations.length === data.citations.length))) {
      markdown(data.answer, body, citations);
    }
    for (const [key, title, tag] of [['steps', ui.steps, 'ol'], ['appliesWhen', ui.applies, 'ul'], ['missingInformation', ui.missing, 'ul']]) {
      const values = Array.isArray(data[key]) ? data[key].filter(v => typeof v === 'string') : [];
      if (!values.length) continue;
      body.append(element('h3', title));
      const list = element(tag);
      for (const value of values) { const li = element('li'); markdown(value, li, citations); list.append(li); }
      body.append(list);
    }
    if (typeof data.followUpQuestion === 'string') body.append(element('p', data.followUpQuestion));
    if (citations.length) {
      const sources = element('details', '', 'doc-chat-sources');
      sources.append(element('summary', `${ui.sources} (${citations.length})`));
      for (const citation of citations) {
        const href = citationPath(citation.url, paths);
        const a = element('a', articles[href.split('#')[0]] || citation.title);
        a.href = href;
        sources.append(a);
      }
      body.append(sources);
    }
  };
  const submit = async (question, turn = { parentId: continuationId }) => {
    if (active || !question.trim()) return;
    question = question.trim();
    open();
    if (!turn.body) {
      globalThis.nbTrack?.('doc_ask_submit', {
        is_followup: Boolean(turn.parentId),
        has_quote: Boolean(quote),
        question_len: question.length,
      });
      welcome.hidden = true;
      turn.node = element('div', '', 'doc-chat-turn');
      messages.append(turn.node);
      appendMessage(turn.node, question, true);
      turn.body = appendMessage(turn.node, '');
      latestBody = turn.body;
    }
    const body = turn.body;
    body.replaceChildren();
    const card = element('details', '', 'docs-retrieval');
    card.open = true;
    const summary = element('summary');
    const elapsed = element('span');
    const count = element('span', '', 'docs-retrieval-count');
    const source = element('div', '', 'docs-retrieval-row docs-retrieval-source');
    source.hidden = true;
    const status = element('div', ui.submitting, 'docs-retrieval-row docs-retrieval-active');
    status.setAttribute('role', 'status');
    summary.setAttribute('aria-live', 'off');
    summary.append(elapsed, count);
    card.append(summary, source, status);
    body.append(card);
    const startedAt = Date.now();
    const updateElapsed = () => {
      elapsed.textContent = ui.elapsed.replace('{s}', String(Math.floor((Date.now() - startedAt) / 1000)));
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    const revealQuestion = () => turn.node.scrollIntoView({ block: 'start', behavior: 'instant' });
    revealQuestion();
    const startPosition = viewport.scrollTop;
    body.setAttribute('aria-busy', 'true');
    const controller = new AbortController();
    active = controller;
    busy(true);
    const timeout = setTimeout(() => controller.abort('timeout'), 310_000);
    try {
      if (!root.dataset.endpoint) throw new Error('unconfigured');
      const response = await fetch(`${root.dataset.endpoint.replace(/\/$/, '')}/v3/answers/stream${root.dataset.endpoint.startsWith('/') ? '/' : ''}`, {
        method: 'POST', mode: 'cors', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', 'X-Docs-AI-Session': sessionId() },
        body: JSON.stringify(answerRequest(question, root.dataset.lang, `https://docs.nocobase.com${location.pathname}`, root.dataset.siteId, turn.parentId)),
        signal: controller.signal,
      });
      const answer = await readAnswer(response, event => {
        status.textContent = progressMessage(event, ui);
        if (Number.isInteger(event.source_count)) count.textContent = `${ui.sources} (${event.source_count})`;
        if (event.source_title) {
          source.textContent = event.source_title;
          source.hidden = false;
        }
      });
      if (!controller.signal.aborted) {
        const readingCurrentTurn = viewport.scrollTop === startPosition;
        renderAnswer(answer, body);
        if (answer.continuationId && body === latestBody) continuationId = answer.continuationId;
        if (readingCurrentTurn) revealQuestion();
      }
    } catch (error) {
      if (error.status === 409) {
        if (continuationId === turn.parentId) continuationId = undefined;
        turn.parentId = undefined;
      }
      const cancelled = controller.signal.aborted && controller.signal.reason !== 'timeout';
      body.replaceChildren(element('p', cancelled ? ui.cancelled : error.message === 'unconfigured' ? ui.unavailable : error.status === 403 ? ui.forbidden : error.status === 429 ? ui.rate : error.status === 409 ? ui.contextExpired : ui.error, 'doc-chat-status'));
      if (error.requestId) body.append(element('p', `${ui.request}: ${error.requestId}`, 'doc-chat-status'));
      const actions = element('div', '', 'doc-chat-actions');
      const retry = element('button', ui.retry);
      retry.type = 'button';
      retry.addEventListener('click', () => submit(question, turn));
      const search = element('button', ui.search);
      search.type = 'button';
      search.setAttribute('data-search-open', '');
      actions.append(retry, search);
      body.append(actions);
    } finally {
      body.removeAttribute('aria-busy');
      clearTimeout(timeout);
      clearInterval(timer);
      if (active === controller) { active = undefined; busy(false); }
    }
  };
  const bindForm = (form, isComposer, signal) => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const textarea = form.querySelector('textarea');
      let question = textarea.value;
      if (active || !question.trim()) return;
      if (isComposer) {
        if (!validateQuote(question)) return;
        question = withQuote(question);
      }
      textarea.value = '';
      if (isComposer) setQuote('');
      submit(question);
    }, { signal });
    form.querySelector('textarea').addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); }
    }, { signal });
  };
  dialog.querySelector('[data-quote-remove]').addEventListener('click', () => {
    setQuote('');
    input.focus();
  }, { signal: dialogSignal });
  input.addEventListener('input', () => validateQuote(input.value), { signal: dialogSignal });
  bindForm(composer, true, dialogSignal);
  for (const button of dialog.querySelectorAll?.('[data-ask-question]') || []) {
    button.addEventListener('click', () => submit(button.dataset.askQuestion), { signal: dialogSignal });
  }
  send.addEventListener('click', event => {
    if (active) { event.preventDefault(); active.abort(); }
  }, { signal: dialogSignal });
  // Non-modal dialogs need explicit Escape handling, scoped to the sidebar.
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    if (active) active.abort();
    else dialog.close();
  }, { signal: dialogSignal });
  dialog.querySelector('[data-chat-close]').addEventListener('click', () => dialog.close(), { signal: dialogSignal });
  // On narrow viewports where the dialog covers the full screen, clicking a cited link collapses the overlay so the navigated page is visible while keeping the conversation intact.
  dialog.addEventListener('click', event => {
    const link = event.target?.closest?.('a[href]');
    if (!link) return;
    globalThis.nbTrack?.('doc_ask_citation_click', { citation_href: (link.getAttribute('href') || '').slice(0, 200) });
    if (link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    if (typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches) dialog.close();
  }, { signal: dialogSignal });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      dialog.open ? dialog.close() : open();
    }
  }, { signal: dialogSignal });
  dialog.addEventListener('close', () => {
    // Closing hides the conversation; Stop or Escape during generation stops a request.
    if (launcher) { launcher.setAttribute('aria-expanded', 'false'); }
    if (!document.querySelector('dialog[open]')) {
      const target = opener && opener.isConnected !== false ? opener : launcher;
      target?.focus();
    }
  }, { signal: dialogSignal });

  return {
    destroy() {
      active?.abort();
      dialogController.abort();
    },
    bindPage() {
      const pageController = new AbortController();
      const { signal } = pageController;
      launcher = document.querySelector('[data-chat-open]');
      if (launcher) {
        launcher.setAttribute('aria-expanded', String(Boolean(dialog.open)));
        launcher.addEventListener('click', open, { signal });
      }
      externalForms = [...document.querySelectorAll('[data-ask-form]')].filter(f => !isInsideDialog(f));
      for (const form of externalForms) {
        form.querySelector('button[type="submit"]').disabled = Boolean(active);
        bindForm(form, false, signal);
      }
      for (const button of [...document.querySelectorAll('[data-ask-question]')].filter(b => !isInsideDialog(b))) {
        button.addEventListener('click', () => submit(button.dataset.askQuestion), { signal });
      }
      selectionAsk = setupSelectionAsk(document, ui, text => {
        setQuote(text);
        open();
      });
      selectionAsk?.setBusy(Boolean(active));
      return () => {
        selectionAsk?.destroy?.();
        selectionAsk = undefined;
        externalForms = [];
        pageController.abort();
      };
    },
  };
}

function mount() {
  cleanupPage?.();
  cleanupPage = undefined;
  const root = document.querySelector('[data-ask-root]');
  const dialog = document.getElementById('docChat');
  if (!root || !dialog) {
    destroyDialog?.();
    destroyDialog = undefined;
    currentDialog = undefined;
    bindPage = undefined;
    return;
  }
  if (dialog !== currentDialog) {
    destroyDialog?.();
    currentDialog = dialog;
    const instance = initDialog(root, dialog);
    destroyDialog = instance.destroy;
    bindPage = instance.bindPage;
  }
  cleanupPage = bindPage?.();
}

mount();
document.addEventListener('astro:page-load', mount);
