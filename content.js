
(() => {
    const IFRAME_ID = 'xpath-helper-iframe-unique-id';
    // Используем data-атрибуты для хранения состояния подсветки прямо в DOM,
    // так как content-скрипт выполняется заново при каждом клике на иконку,
    // и его локальные переменные не сохраняются.
    const HIGHLIGHT_DATA_ATTR = 'data-xpath-helper-highlighted';
    const ORIGINAL_BG_DATA_ATTR = 'data-xpath-helper-original-bg';

    /**
     * Создает iframe на странице или удаляет его, если он уже существует.
     */
    function toggleIframe() {
        const existingIframe = document.getElementById(IFRAME_ID);
        if (existingIframe) {
            existingIframe.remove();
            removeHighlight(); // Убираем подсветку при закрытии
            return;
        }

        const iframe = document.createElement('iframe');
        iframe.id = IFRAME_ID;
        iframe.src = chrome.runtime.getURL('iframe.html');
        iframe.style.position = 'fixed';
        iframe.style.top = '20px';
        iframe.style.right = '20px';
        iframe.style.width = '380px';
        iframe.style.height = '130px';
        iframe.style.zIndex = '2147483647';
        iframe.style.border = '1px solid #c9c9c9';
        iframe.style.borderRadius = '8px';
        iframe.style.boxShadow = '0 5px 15px rgba(0,0,0,0.2)';
        iframe.style.backgroundColor = 'white';

        document.body.appendChild(iframe);
    }

    /**
     * Выполняет XPath-выражение на текущем документе.
     * @param {string} xpath - XPath-строка для выполнения.
     * @returns {{valid: boolean, count: number, elements: Element[]}} - Результат выполнения.
     */
    function evaluateXPath(xpath) {
        if (!xpath || xpath.trim() === '') {
            return { valid: true, count: 0, elements: [] };
        }
        try {
            const result = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_ITERATOR_TYPE, null);
            const elements = [];
            let node = result.iterateNext();
            while (node) {
                 if (node.nodeType === Node.ELEMENT_NODE) {
                    elements.push(node);
                }
                node = result.iterateNext();
            }
            return { valid: true, count: elements.length, elements };
        } catch (e) {
            console.error("XPath Error:", e);
            return { valid: false, count: 0, elements: [] };
        }
    }

    /**
     * Убирает подсветку с ранее подсвеченного элемента.
     * Ищет элемент по data-атрибуту, а не по переменной в памяти.
     */
    function removeHighlight() {
        const highlightedElement = document.querySelector(`[${HIGHLIGHT_DATA_ATTR}]`);
        if (highlightedElement) {
            // Восстанавливаем оригинальный inline-стиль фона из data-атрибута
            highlightedElement.style.backgroundColor = highlightedElement.getAttribute(ORIGINAL_BG_DATA_ATTR);
            // Удаляем наши data-атрибуты, чтобы очистить DOM
            highlightedElement.removeAttribute(ORIGINAL_BG_DATA_ATTR);
            highlightedElement.removeAttribute(HIGHLIGHT_DATA_ATTR);
        }
    }

    /**
     * Подсвечивает указанный элемент и прокручивает к нему.
     * Сохраняет исходное состояние в data-атрибуты элемента.
     * @param {Element} element - Элемент для подсветки.
     */
    function highlightElement(element) {
        removeHighlight();
        if (element && element instanceof Element) {
            // Сохраняем текущий inline-стиль фона в data-атрибут
            element.setAttribute(ORIGINAL_BG_DATA_ATTR, element.style.backgroundColor || '');
            // Помечаем элемент как подсвеченный
            element.setAttribute(HIGHLIGHT_DATA_ATTR, 'true');
            
            // Устанавливаем полупрозрачный желтый фон для подсветки
            element.style.backgroundColor = 'rgba(255, 240, 100, 0.5)';
            
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // Слушатель сообщений от iframe
    window.addEventListener('message', (event) => {
        const iframe = document.getElementById(IFRAME_ID);
        // Принимаем сообщения только от нашего iframe
        if (!iframe || event.source !== iframe.contentWindow) {
            return;
        }

        const message = event.data;
        if (message.type === 'XPATH_EVAL') {
            const result = evaluateXPath(message.xpath);
            
            removeHighlight();

            if (result.valid && result.count === 1) {
                highlightElement(result.elements[0]);
            }
            
            // Отправляем результат обратно в iframe
            iframe.contentWindow.postMessage({
                type: 'XPATH_RESULT',
                valid: result.valid,
                count: result.count
            }, '*');
        }
    });

    // Запускаем создание/переключение iframe при выполнении скрипта
    toggleIframe();
})();
