// Switch a group's panes. The buttons sit above the panes, so nothing the
// reader is looking at moves when a taller or shorter view opens.
const story = document.querySelector('.fx-story');
story?.addEventListener('click', (event) => {
  const choice = event.target.closest('[data-fx-choice]');
  if (!choice) return;
  const group = choice.closest('[data-fx-group]');
  for (const el of group.querySelectorAll('[data-fx-choice],[data-fx-pane]')) {
    if (el.closest('[data-fx-group]') !== group) continue;
    if (el.hasAttribute('data-fx-pane')) el.hidden = el.dataset.fxPane !== choice.dataset.fxChoice;
    else el.setAttribute('aria-pressed', String(el === choice));
  }
});
