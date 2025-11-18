// Этот скрипт слушает клик по иконке расширения
chrome.action.onClicked.addListener((tab) => {
  // При клике выполняет content.js в контексте активной вкладки
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
});
