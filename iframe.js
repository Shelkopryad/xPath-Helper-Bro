document.addEventListener('DOMContentLoaded', () => {
    const xpathInput = document.getElementById('xpathInput');
    const resultDiv = document.getElementById('result');

    /**
     * Отправляет XPath в родительское окно (content script) для выполнения.
     * @param {string} xpath - Строка XPath.
     */
    function sendXPathForEvaluation(xpath) {
        window.parent.postMessage({ type: 'XPATH_EVAL', xpath: xpath }, '*');
    }

    // Отправляем XPath при каждом изменении в поле ввода
    xpathInput.addEventListener('input', (event) => {
        sendXPathForEvaluation(event.target.value);
    });

    /**
     * Обновляет блок с результатом на основе данных от content script.
     * @param {{valid: boolean, count: number}} data - Данные о результате.
     */
    function updateResult({ valid, count }) {
        // Сбрасываем все классы статуса
        resultDiv.className = 'result';

        if (xpathInput.value.trim() === '') {
            resultDiv.textContent = '';
            return;
        }

        if (!valid) {
            resultDiv.classList.add('result-invalid');
            resultDiv.textContent = 'Invalid XPath';
        } else {
            if (count === 0) {
                resultDiv.classList.add('result-valid');
                resultDiv.textContent = 'Elements not found';
            } else {
                resultDiv.classList.add('result-valid');
                resultDiv.textContent = `Elements found: ${count}`;
            }
        }
    }
    
    // Слушаем ответы от content script
    window.addEventListener('message', (event) => {
        // Проверяем, что сообщение пришло от родительского окна
        if (event.source !== window.parent) {
            return;
        }

        const message = event.data;
        if (message && message.type === 'XPATH_RESULT') {
            updateResult(message);
        }
    });

    // Устанавливаем фокус на поле ввода при загрузке iframe
    xpathInput.focus();
});
