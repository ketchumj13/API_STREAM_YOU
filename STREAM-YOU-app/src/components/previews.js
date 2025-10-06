export function initPreviewTabs() {
  const tabButtons = Array.from(document.querySelectorAll('.sy-preview-tab'));
  if (!tabButtons.length) {
    return;
  }

  const activateTab = (button) => {
    tabButtons.forEach((tab) => {
      tab.classList.toggle('is-active', tab === button);
      tab.setAttribute('aria-selected', tab === button ? 'true' : 'false');
    });

    document.dispatchEvent(
      new CustomEvent('syPreviewFilterChange', {
        detail: {
          filter: button.textContent.trim().toLowerCase(),
        },
      })
    );
  };

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => activateTab(button));
  });
}

initPreviewTabs();
