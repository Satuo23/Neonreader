chrome.runtime.onInstalled.addListener(() => {
  const title = chrome.i18n.getUILanguage().startsWith('tr')
    ? 'Neon Reader kartı oluştur' : 'Create Neon Reader flashcard';
  chrome.contextMenus.create({ id: 'card', title, contexts: ['selection'] });
});

function openCards(word = '') {
  const url = chrome.runtime.getURL('index.html') + '#' + encodeURIComponent(word);
  chrome.tabs.create({ url });
}

chrome.action.onClicked.addListener(() => openCards());
chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === 'card') openCards(info.selectionText);
});
