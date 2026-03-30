const soap = require('soap');

const PROXY_WSDL = 'http://localhost:8000/cbr?wsdl';

const KNOWN_VALUTES = {
  'R01235': 'Доллар США',
  'R01239': 'Евро',
  'R01820': 'Японская иена',
  'R01010': 'Австралийский доллар',
  'R01090': 'Белорусский рубль',
  'R01870': 'Болгарский лев',
  'R01360': 'Гонконгский доллар',
  'R02248': 'Дат. крона',
  'R01500': 'Индийская рупия',
  'R03000': 'Казахстанский тенге',
  'R01810': 'Канадский доллар'
};

function formatDateForDisplay(dateStr) {
  if (typeof dateStr === 'string' && dateStr.includes('-')) {
    const [year, month, day] = dateStr.split('-');
    return `${day}.${month}.${year}`;
  }
  return dateStr;
}

function formatDateForRequest(dateStr) {
  if (typeof dateStr === 'string') {
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return dateStr;
    }
  }
  return dateStr;
}

class CBRProxyClient {
  constructor(wsdlUrl = PROXY_WSDL) {
    this.wsdlUrl = wsdlUrl;
    this.client = null;
  }

  async connect() {
    if (!this.client) {
      console.log('Подключение к прокси-серверу...');
      this.client = await soap.createClientAsync(this.wsdlUrl);
      console.log('✓ Подключено успешно\n');
    }
  }

  async getValutes() {
    await this.connect();
    console.log('Получение списка валют...');
    const [result] = await this.client.getValutesAsync({});
    return JSON.parse(result.valutes);
  }

  async getValuteHistory(code, fromDate, toDate) {
    await this.connect();
    const [result] = await this.client.getValuteAsync({
      code,
      fromDate,
      toDate
    });
    return JSON.parse(result.data);
  }
}

async function exampleShowAllValutes() {
  console.log('\n┌─ ПРИМЕР 1: Получение всех валют ─┐\n');
  
  try {
    const client = new CBRProxyClient();
    const valutes = await client.getValutes();
    
    console.log(`✓ Всего валют в системе: ${valutes.length}\n`);

    const sorted = valutes.sort((a, b) => a.name.localeCompare(b.name));
    
    console.log('Первые 15 валют:\n');
    console.table(sorted.slice(0, 15).map(v => ({
      'Код': v.code,
      'Название': v.name,
      'Курс': v.value.toFixed(4)
    })));
    
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}

async function exampleSearchValute() {
  console.log('\n┌─ ПРИМЕР 2: Поиск конкретных валют ─┐\n');
  
  try {
    const client = new CBRProxyClient();
    const valutes = await client.getValutes();

    const important = valutes.filter(v => {
      const code = v.code.toLowerCase();
      return code === 'R01235'.toLowerCase() || code === 'R01239'.toLowerCase();
    });
    
    console.log('Наиболее популярные валюты:\n');
    console.table(important.map(v => ({
      'Код': v.code,
      'Название': v.name,
      'Курс': v.value.toFixed(4)
    })));
    
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}

async function exampleHistoryShort() {
  console.log('\n┌─ ПРИМЕР 3: История за неделю ─┐\n');
  
  try {
    const client = new CBRProxyClient();

    const toDate = new Date();
    const fromDate = new Date(toDate);
    fromDate.setDate(fromDate.getDate() - 7);
    
    const from = formatDateForRequest(fromDate.toISOString().split('T')[0]);
    const to = formatDateForRequest(toDate.toISOString().split('T')[0]);
    
    console.log(`Получение курса USD (R01235) с ${from} по ${to}...\n`);
    
    const history = await client.getValuteHistory('R01235', from, to);
    
    console.log(`✓ Получено записей: ${history.length}\n`);
    console.table(history.map(h => ({
      'Дата': h.date,
      'Курс': h.value.toFixed(4)
    })));

    if (history.length > 0) {
      const values = history.map(h => h.value);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      
      console.log('\nСтатистика:');
      console.table({
        'Минимум': min.toFixed(4),
        'Максимум': max.toFixed(4),
        'Среднее': avg.toFixed(4),
        'Разница': (max - min).toFixed(4)
      });
    }
    
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}

async function exampleHistoryMonth() {
  console.log('\n┌─ ПРИМЕР 4: История за месяц ─┐\n');
  
  try {
    const client = new CBRProxyClient();

    const toDate = new Date();
    const fromDate = new Date(toDate);
    fromDate.setDate(fromDate.getDate() - 30);
    
    const from = formatDateForRequest(fromDate.toISOString().split('T')[0]);
    const to = formatDateForRequest(toDate.toISOString().split('T')[0]);
    
    console.log(`Получение курса EUR (R01239) с ${from} по ${to}...\n`);
    
    const history = await client.getValuteHistory('R01239', from, to);
    
    console.log(`✓ Получено записей: ${history.length}\n`);

    console.log('Выборка (каждый 5-й день):');
    const sample = history.filter((_, i) => i % 5 === 0);
    console.table(sample.map(h => ({
      'Дата': h.date,
      'Курс EUR': h.value.toFixed(4)
    })));
    
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}

async function exampleComparison() {
  console.log('\n┌─ ПРИМЕР 5: Сравнение валют ─┐\n');
  
  try {
    const client = new CBRProxyClient();
    
    const toDate = new Date();
    const fromDate = new Date(toDate);
    fromDate.setDate(fromDate.getDate() - 14);
    
    const from = formatDateForRequest(fromDate.toISOString().split('T')[0]);
    const to = formatDateForRequest(toDate.toISOString().split('T')[0]);
    
    console.log(`Сравнение USD и EUR за две недели (${from} - ${to}):\n`);

    const [usdHistory, eurHistory] = await Promise.all([
      client.getValuteHistory('R01235', from, to),
      client.getValuteHistory('R01239', from, to)
    ]);
    
    console.log(`✓ USD - ${usdHistory.length} записей`);
    console.log(`✓ EUR - ${eurHistory.length} записей\n`);
    
    const usdAvg = usdHistory.reduce((a, b) => a + b.value, 0) / usdHistory.length;
    const eurAvg = eurHistory.reduce((a, b) => a + b.value, 0) / eurHistory.length;
    
    const usdMin = Math.min(...usdHistory.map(h => h.value));
    const usdMax = Math.max(...usdHistory.map(h => h.value));
    const eurMin = Math.min(...eurHistory.map(h => h.value));
    const eurMax = Math.max(...eurHistory.map(h => h.value));
    
    console.table({
      'Валюта': ['USD', 'EUR'],
      'Минимум': [usdMin.toFixed(4), eurMin.toFixed(4)],
      'Максимум': [usdMax.toFixed(4), eurMax.toFixed(4)],
      'Среднее': [usdAvg.toFixed(4), eurAvg.toFixed(4)],
      'Волатильность': [
        ((usdMax - usdMin) / usdMin * 100).toFixed(2) + '%',
        ((eurMax - eurMin) / eurMin * 100).toFixed(2) + '%'
      ]
    });
    
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}

async function main() {
  console.log('\n╔═════════════════════════════════════════════════╗');
  console.log('║  Расширенные примеры использования CBR API       ║');
  console.log('╚═════════════════════════════════════════════════╝');
  
  try {
    await new Promise(resolve => setTimeout(resolve, 500));

    await exampleShowAllValutes();
    await exampleSearchValute();
    await exampleHistoryShort();
    await exampleHistoryMonth();
    await exampleComparison();
    
    console.log('\n╔═════════════════════════════════════════════════╗');
    console.log('║  Все примеры выполнены успешно!                 ║');
    console.log('╚═════════════════════════════════════════════════╝\n');
    
  } catch (err) {
    console.error('❌ Критическая ошибка:', err.message);
    process.exit(1);
  }
}

main();
