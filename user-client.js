const soap = require('soap');

const PROXY_WSDL = 'http://localhost:8000/cbr?wsdl';

function printResult(title, data) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  ${title}`);
  console.log(`${'═'.repeat(60)}\n`);
  
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch (e) {
    }
  }
  
  if (Array.isArray(data)) {
    console.table(data);
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
  console.log();
}

function formatDate(date) {
  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const year = d.getFullYear();
  return `${year}-${month}-${day}`;
}

async function runClient() {
  try {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   CBR SOAP Proxy Client                     ║');
    console.log('╚════════════════════════════════════════════╝\n');

    console.log('Подключение к серверу прокси...');
    const client = await soap.createClientAsync(PROXY_WSDL);
    console.log('✓ Подключение успешно\n');

    console.log('Запрос 1: Получение списка валют (getValutes)');
    console.log('─'.repeat(60));
    
    try {
      const [valuteResult] = await client.getValutesAsync({});
      const valuteData = JSON.parse(valuteResult.valutes);

      console.log(`\nВсего валют: ${valuteData.length}`);
      console.log('\nПервые 5 валют:');
      console.table(valuteData.slice(0, 5));
      console.log('...');
      console.log('\nПоследние 3 валюты:');
      console.table(valuteData.slice(-3));
    } catch (err) {
      console.error('Ошибка при получении валют:', err.message);
    }

    console.log('\n\nЗапрос 2: Получение исторических данных (getValute)');
    console.log('─'.repeat(60));
    
    try {
      const toDate = new Date();
      const fromDate = new Date(toDate);
      fromDate.setDate(fromDate.getDate() - 7);

      const fromDateStr = formatDate(fromDate);
      const toDateStr = formatDate(toDate);

      console.log(`\nПолучение курса USD (код R01235) с ${fromDateStr} по ${toDateStr}`);
      
      const [valuteHistResult] = await client.getValuteAsync({
        code: 'R01235',  
        fromDate: fromDateStr,
        toDate: toDateStr
      });

      const valuteHist = JSON.parse(valuteHistResult.data);
      
      if (valuteHist.length > 0) {
        console.log(`\nПолучено записей: ${valuteHist.length}\n`);
        console.table(valuteHist);
      } else {
        console.log('Нет данных для выбранного периода');
      }
    } catch (err) {
      console.error('Ошибка при получении исторических данных:', err.message);
    }

    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   Демонстрация завершена                    ║');
    console.log('╚════════════════════════════════════════════╝\n');

  } catch (err) {
    console.error('Ошибка клиента:', err);
    process.exit(1);
  }
}

setTimeout(runClient, 1000);
