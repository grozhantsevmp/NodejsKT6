# Быстрый старт

## За 5 минут до primeiro запуска

### Шаг 1: Установка зависимостей (1 минута)

```bash
npm install
```

### Шаг 2: Запуск SOAP сервера (Терминал 1)

```bash
npm start
```

Вы должны увидеть:
```
╔════════════════════════════════════════════╗
║   CBR SOAP Proxy Server Started             ║
╠════════════════════════════════════════════╣
║ SOAP Endpoint: http://localhost:8000/cbr    ║
║ WSDL: http://localhost:8000/cbr?wsdl        ║
║ Health: http://localhost:8000/health        ║
╚════════════════════════════════════════════╝
```

### Шаг 3: Запуск SOAP клиента (Терминал 2)

```bash
npm run client
```

Готово! Вы должны увидеть список валют и историческую информацию.

---

## Основные команды

```bash
# Запуск сервера
npm start

# Запуск базового клиента
npm run client
npm run client        # то же самое

# Запуск расширенного клиента с примерами
node advanced-client.js

# Тестирование API ЦБ напрямую
node cbr-test-util.js help
```

---

## Примеры использования в коде

### Получить все валюты

```javascript
const soap = require('soap');

(async () => {
  const client = await soap.createClientAsync('http://localhost:8000/cbr?wsdl');
  const [result] = await client.getValutesAsync({});
  const valutes = JSON.parse(result.valutes);
  console.log(valutes);
})();
```

### Получить историю одной валюты

```javascript
const soap = require('soap');

(async () => {
  const client = await soap.createClientAsync('http://localhost:8000/cbr?wsdl');
  
  const [result] = await client.getValuteAsync({
    code: 'R01235',          // USD
    fromDate: '2024-03-01',
    toDate: '2024-03-30'
  });
  
  const history = JSON.parse(result.data);
  console.log(history);
})();
```

---

## Популярные коды валют

Используйте эти коды в методе `getValute()`:

- **R01235** - Доллар США (USD)
- **R01239** - Евро (EUR)
- **R01820** - Японская иена (JPY)
- **R01010** - Австралийский доллар (AUD)
- **R01500** - Индийская рупия (INR)

Полный список получите через `getValutes()`.

---

## Структура файлов

```
kt6/
├── package.json              # Конфиг проекта
├── proxy-server.js           # SOAP сервер (ГЛАВНЫЙ FILES)
├── user-client.js            # Простой клиент для демо
├── advanced-client.js        # Расширенный клиент с примерами
├── cbr-test-util.js          # Утилита для тестирования
├── service.wsdl              # Описание SOAP сервиса
├── README.md                 # Основная документация
├── API-DOCUMENTATION.md      # Подробная документация API
└── QUICKSTART.md             # Этот файл
```

---

## Возможные проблемы и решения

### Ошибка: "connect ECONNREFUSED"

**Причина:** Сервер не запущен  
**Решение:** Запустите `npm start` в первом терминале

### Ошибка: "EADDRINUSE :::8000"

**Причина:** Порт 8000 уже занят  
**Решение:** Закройте другое приложение на порте 8000 или измените порт в `proxy-server.js` (строка: `const PORT = 8000`)

### Нет данных в ответе

**Причина:** Может быть выходной день или проблема с подключением к ЦБ  
**Решение:** Проверьте интернет-подключение и попробуйте позже

### Ошибка при преобразовании даты

**Причина:** Неправильный формат даты  
**Решение:** Используйте формат ISO 8601: `YYYY-MM-DD` (например: `2024-03-30`)

---

## Дополнительные ресурсы

- 📖 Полная документация API: [API-DOCUMENTATION.md](API-DOCUMENTATION.md)
- 📘 Основной README: [README.md](README.md)
- 🔧 WSDL сервиса: [service.wsdl](service.wsdl)
- 🧪 Примеры использования: [advanced-client.js](advanced-client.js)

---

## Следующие шаги

1. ✅ Установите зависимости (`npm install`)
2. ✅ Запустите сервер (`npm start`)
3. ✅ Запустите клиент (`npm run client`)
4. 📚 Изучите документацию API для расширенного использования
5. 🔨 Напишите свой клиент!

---

**Вопросы?** Посмотрите полную документацию в [API-DOCUMENTATION.md](API-DOCUMENTATION.md)
