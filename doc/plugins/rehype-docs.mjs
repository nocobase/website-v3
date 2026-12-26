// Markup of the docs prose: code blocks get a toolbar (language label and copy button), the special blocks (tree, prompt, plain text) get their own look, tables scroll inside a wrapper, images become figures, and absolute links open in a new tab.
import { bundledLanguagesInfo } from 'shiki';
import { visit } from 'unist-util-visit';
import { getSite } from '../src/lib/site.mjs';
import { fileInfo } from './file-info.mjs';

// Languages Shiki must leave alone: the plugin renders them itself
export const PLAIN_LANGS = ['', 'text', 'plaintext', 'txt'];
export const SPECIAL_LANGS = ['tree', 'prompt', ...PLAIN_LANGS.filter(Boolean)];

const el = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children });
const text = value => ({ type: 'text', value });
const textOf = node => (node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join(''));
const classes = node => [node.properties?.className ?? [], String(node.properties?.class ?? '').split(/\s+/)].flat().map(String).filter(Boolean);

const NAMES = new Map();
for (const info of bundledLanguagesInfo) for (const id of [info.id, ...(info.aliases ?? [])]) NAMES.set(id, info.name);
for (const id of ['bash', 'sh', 'shell', 'zsh']) NAMES.set(id, 'Bash');
export const languageLabel = lang => (lang === 'tsx' ? 'TSX' : NAMES.get(lang) ?? lang);

const codeTitle = meta => /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/.exec(String(meta ?? ''))?.slice(1).find(value => value !== undefined)?.trim();

// Shiki replaces the original code node, so carry its fence title onto the highlighted pre.
export const codeTitleTransformer = {
  name: 'docs-code-title',
  pre(node) {
    const title = codeTitle(this.options.meta?.__raw);
    if (title) node.properties.dataCodeTitle = title;
  },
};

/** Directory-tree highlighting: only annotates the connectors, directories, files and `#` comments; every source character is kept so alignment and copying are unchanged. Returns hast nodes. */
export function highlightTree(code) {
  const nodes = [];
  code.split('\n').forEach((line, i) => {
    if (i) nodes.push(text('\n'));
    const branch = /^([ \t│]*[├└]─{2,}[ \t]+)(.*)$/.exec(line);
    const content = branch ? branch[2] : line;
    const [, name, comment = ''] = /^(.*?)([ \t]{2,}#.*)?$/.exec(content);
    if (!branch && !name.trimEnd().endsWith('/')) {
      nodes.push(/^[ \t│]+$/.test(line) ? el('span', { className: ['tree-guide'] }, [text(line)]) : text(line));
      return;
    }
    if (branch) nodes.push(el('span', { className: ['tree-guide'] }, [text(branch[1])]));
    nodes.push(el('span', { className: [`tree-${name.trimEnd().endsWith('/') ? 'directory' : 'file'}`] }, [text(name)]));
    if (comment) nodes.push(el('span', { className: ['tree-comment'] }, [text(comment)]));
  });
  return nodes;
}

const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]/;
const CJK_GLOBAL_RE = /[\u2e80-\u9fff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]/g;
const BOOL_YES = new Set(['是', 'yes', 'はい', '✓', '✔']);
const BOOL_NO = new Set(['否', 'no', 'いいえ', '✗', '✕', '—', '–', '-']);
const BOOL_STRONG = new Set(['是', '否', 'yes', 'no', 'はい', 'いいえ', '✓', '✔', '✗', '✕']);

const addClass = (node, name) => {
  const list = classes(node);
  if (!list.includes(name)) node.properties = { ...node.properties, className: [...list, name] };
};

const visualWidth = str => {
  const s = str.trim();
  const cjk = (s.match(CJK_GLOBAL_RE) ?? []).length;
  return s.length + cjk;
};

function maxLineWidth(node) {
  const parts = [];
  let cur = '';
  const walk = n => {
    if (n.type === 'text') cur += n.value;
    else if (n.type === 'element' && n.tagName === 'br') { parts.push(cur); cur = ''; }
    else if (n.children) for (const c of n.children) walk(c);
  };
  walk(node);
  parts.push(cur);
  return Math.max(0, ...parts.map(visualWidth));
}

function hasBr(node) {
  if (node.type === 'element' && node.tagName === 'br') return true;
  return (node.children ?? []).some(hasBr);
}

function isCodeOnlyCell(cell) {
  let hasCode = false;
  for (const child of cell.children ?? []) {
    if (child.type === 'element' && child.tagName === 'code') { hasCode = true; continue; }
    if (child.type === 'text' && /^[\s、,/|()（）+]*$/.test(child.value)) continue;
    return false;
  }
  return hasCode;
}

function markShortCodeTokens(cell) {
  visit(cell, 'element', child => {
    if (child.tagName !== 'code') return;
    const raw = textOf(child).trim();
    if (raw.length > 0 && raw.length <= 28 && !/\s/.test(raw)) addClass(child, 'code-nowrap');
  });
}

function annotateTable(table) {
  const sections = (table.children ?? []).filter(c => c.type === 'element');
  const rowsOf = parent => (parent?.children ?? []).filter(c => c.type === 'element' && c.tagName === 'tr');
  const cellsOf = row => (row.children ?? []).filter(c => c.type === 'element' && (c.tagName === 'th' || c.tagName === 'td'));
  const headRows = sections.filter(s => s.tagName === 'thead').flatMap(rowsOf);
  const bodyRows = sections.some(s => s.tagName === 'tbody')
    ? sections.filter(s => s.tagName === 'tbody').flatMap(rowsOf)
    : sections.filter(s => s.tagName === 'tr');

  const allRows = [...headRows, ...bodyRows];
  let hasSpan = false;
  for (const row of allRows) {
    for (const cell of cellsOf(row)) {
      markShortCodeTokens(cell);
      if (Number(cell.properties?.colSpan ?? 1) > 1 || Number(cell.properties?.rowSpan ?? 1) > 1) hasSpan = true;
    }
  }
  if (hasSpan || !bodyRows.length) return;

  const headGrid = headRows.map(cellsOf);
  const bodyGrid = bodyRows.map(cellsOf);
  const colCount = Math.max(0, ...allRows.map(r => cellsOf(r).length));
  if (colCount < 3) return;

  for (let c = 0; c < colCount; c++) {
    const bodyCells = bodyGrid.map(row => row[c]).filter(Boolean);
    const headCells = headGrid.map(row => row[c]).filter(Boolean);
    const texts = bodyCells.map(cell => textOf(cell).trim()).filter(Boolean);
    if (!texts.length) continue;

    if (c > 0 && texts.every(t => { const low = t.toLowerCase(); return BOOL_YES.has(low) || BOOL_NO.has(low); }) && texts.some(t => BOOL_STRONG.has(t.toLowerCase()))) {
      for (const cell of headCells) addClass(cell, 'col-bool');
      for (const cell of bodyCells) {
        addClass(cell, 'col-bool');
        const low = textOf(cell).trim().toLowerCase();
        if (BOOL_YES.has(low)) cell.properties = { ...cell.properties, dataBool: 'yes' };
        else if (BOOL_NO.has(low)) cell.properties = { ...cell.properties, dataBool: 'no' };
      }
      continue;
    }

    const widths = bodyCells.map(maxLineWidth);
    const maxW = Math.max(0, ...widths);
    const nonEmptyWidths = widths.filter(w => w > 0);
    const avgW = nonEmptyWidths.length ? nonEmptyWidths.reduce((sum, w) => sum + w, 0) / nonEmptyWidths.length : 0;
    const nonEmptyCells = bodyCells.filter(cell => textOf(cell).trim().length > 0);
    const codeCells = nonEmptyCells.filter(isCodeOnlyCell).length;
    const codeRatio = nonEmptyCells.length ? codeCells / nonEmptyCells.length : 0;
    const hasWrappableText = texts.some(t => /\s/.test(t) || CJK_RE.test(t));

    if (
      codeRatio < 0.7 &&
      hasWrappableText &&
      ((c === colCount - 1 && maxW >= 30 && avgW >= 16) || (maxW >= 42 && avgW >= 24))
    ) {
      for (const cell of [...headCells, ...bodyCells]) addClass(cell, 'col-prose');
      continue;
    }
    if (colCount >= 4 && maxW >= 22 && codeRatio >= 0.5 && texts.some(t => /\s/.test(t))) {
      for (const cell of [...headCells, ...bodyCells]) addClass(cell, 'col-code');
      continue;
    }
    if (colCount >= 4 && c > 0 && maxW <= 14 && bodyCells.every(cell => !hasBr(cell))) {
      for (const cell of bodyCells) addClass(cell, 'col-short');
    }
  }
}

export default function rehypeDocs({ site, contentDir } = {}) {
  return (tree, file) => {
    const info = fileInfo(file.path, contentDir, site?.config.languages);
    if (!info) return;
    const ui = (site ?? getSite()).config.byCode[info.lang].ui;

    visit(tree, 'element', (node, index, parent) => {
      if (!parent || index === undefined) return;

      if (node.tagName === 'pre') {
        const code = node.children.find(c => c.type === 'element' && c.tagName === 'code');
        const highlighted = classes(node).includes('astro-code');
        let lang = highlighted ? String(node.properties.dataLanguage ?? '') : (classes(code ?? node).map(c => /^language-(.+)$/.exec(c)?.[1]).find(Boolean) ?? '').toLowerCase();
        if (highlighted && PLAIN_LANGS.includes(lang)) lang = '';
        const source = textOf(node);
        const plain = !highlighted && PLAIN_LANGS.includes(lang);
        const tree_ = !highlighted && (lang === 'tree' || (plain && /^[ \t│]*[├└]─{2,}[ \t]+/m.test(source)));
        const prompt = !highlighted && lang === 'prompt';
        const kind = tree_ ? ['plain-text', 'code-tree'] : prompt ? ['wrap', 'code-prompt'] : plain ? ['wrap', 'plain-text'] : [];
        const title = node.properties.dataCodeTitle || codeTitle(code?.data?.meta);
        const label = title || (tree_ ? ui.codeLabels.tree : prompt ? ui.codeLabels.prompt : plain ? ui.codeLabels.text : languageLabel(lang));
        if (!highlighted && code) {
          // Unhighlighted blocks drop the trailing newline Markdown leaves and keep the source otherwise
          const body = source.replace(/\n$/, '');
          code.children = tree_ ? highlightTree(body) : [text(body)];
        }
        node.properties = { ...node.properties, tabIndex: 0 };
        delete node.properties.style;
        const wrapper = el('div', { className: ['code-block', ...kind] }, [
          el('div', { className: ['code-toolbar'], dataPagefindIgnore: '' }, [
            el('span', { className: ['code-language'] }, [text(label)]),
            el('button', { type: 'button', className: ['copy-button'], dataCopied: ui.copied, dataFailed: ui.copyFailed, ariaLive: 'polite' }, [text(ui.copy)]),
          ]),
          node,
        ]);
        parent.children[index] = wrapper;
        return 'skip';
      }

      if (node.tagName === 'table') {
        annotateTable(node);
        parent.children[index] = el('div', { className: ['table-frame'] }, [
          el('div', { className: ['table-wrap'] }, [node]),
        ]);
        return 'skip';
      }

      if (node.tagName === 'img') {
        const alt = String(node.properties.alt ?? '');
        const figure = el('figure', { className: ['fig'] }, [{ ...node, properties: { ...node.properties, loading: 'lazy' } }, ...(alt ? [el('figcaption', {}, [text(alt)])] : [])]);
        // A paragraph that holds only the image is replaced by the figure
        const only = parent.tagName === 'p' && parent.children.filter(c => !(c.type === 'text' && !c.value.trim())).length === 1;
        if (only) parent.tagName = 'figure', parent.properties = { className: ['fig'] }, parent.children = figure.children;
        else parent.children[index] = figure;
        return 'skip';
      }

      if (node.tagName === 'a' && /^https?:/i.test(String(node.properties.href ?? ''))) {
        node.properties.target = '_blank';
        node.properties.rel = ['noopener'];
      }
    });
  };
}
