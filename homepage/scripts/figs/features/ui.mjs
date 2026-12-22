// Static, localized excerpts of the product UI. All data is illustrative.
export const t = (zh, en) => `<t-zh>${zh}</t-zh><t-en>${en}</t-en>`;
export const i = (icon) => `<i data-lucide="${icon}"></i>`;
export const box = (cls, body) => `<div class="fx-${cls}">${body}</div>`;
export const group = (content, cls = '') => `<div data-fx-group class="${cls}">${content}</div>`;
export const buttons = (labels, cls = 'tabs', active = 0) =>
  box(
    cls,
    labels
      .map((s, j) => `<button type="button" data-fx-choice="${j}" aria-pressed="${j === active}">${s}</button>`)
      .join(''),
  );
export const panels = (bodies, active = 0) =>
  bodies.map((s, j) => `<div data-fx-pane="${j}"${j !== active ? ' hidden' : ''}>${s}</div>`).join('');
