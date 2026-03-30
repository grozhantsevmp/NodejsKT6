const soap = require('soap');

const CBR_WSDL = 'https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL';

function formatDate(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

async function testGetCursOnDate(dateStr = null) {
  try {
    console.log('\nТест GetCursOnDateXML');
    console.log('─'.repeat(60));
    
    const client = await soap.createClientAsync(CBR_WSDL);
    const date = dateStr ? new Date(dateStr) : new Date();
    
    console.log(`Дата запроса: ${formatDate(date)}`);
    
    const [result] = await client.GetCursOnDateXMLAsync({ On_date: date });
    const xml = result.GetCursOnDateXMLResult;

    console.log('\nОтвет (первые 500 символов):');
    console.log(xml.substring(0, 500));
    console.log('...\n');
    
  } catch (err) {
    console.error('Ошибка:', err.message);
  }
}

async function testEnumValutes(seld = false) {
  try {
    console.log('\n💱 Тест EnumValutesXML');
    console.log('─'.repeat(60));
    
    const client = await soap.createClientAsync(CBR_WSDL);
    
    console.log(`Параметр Seld: ${seld}`);
    
    const [result] = await client.EnumValutesXMLAsync({ Seld: seld });
    const xml = result.EnumValutesXMLResult;

    console.log('\nОтвет (первые 800 символов):');
    console.log(xml.substring(0, 800));
    console.log('...\n');
    
  } catch (err) {
    console.error('Ошибка:', err.message);
  }
}

async function testGetCursDynamic(code = 'R01235', daysBack = 7) {
  try {
    console.log('\n📈 Тест GetCursDynamicXML');
    console.log('─'.repeat(60));
    
    const client = await soap.createClientAsync(CBR_WSDL);
    
    const toDate = new Date();
    const fromDate = new Date(toDate);
    fromDate.setDate(fromDate.getDate() - daysBack);
    
    console.log(`Код валюты: ${code}`);
    console.log(`С: ${formatDate(fromDate)}`);
    console.log(`По: ${formatDate(toDate)}`);
    
    const [result] = await client.GetCursDynamicXMLAsync({
      FromDate: fromDate,
      ToDate: toDate,
      ValutaCode: code
    });
    const xml = result.GetCursDynamicXMLResult;

    console.log('\nОтвет (первые 1000 символов):');
    console.log(xml.substring(0, 1000));
    console.log('...\n');
    
  } catch (err) {
    console.error('Ошибка:', err.message);
  }
}

function showHelp() {
  console.log(`
╔════════════════════════════════════════════════════════╗
║   Утилита тестирования CBR SOAP API                    ║
╚════════════════════════════════════════════════════════╝

Использование:
  node cbr-test-util.js [command] [params...]

Команды:

1. testGetCursOnDate [date]
   Получить курсы на дату
   Примеры:
   - node cbr-test-util.js testGetCursOnDate
   - node cbr-test-util.js testGetCursOnDate 2024-03-30

2. testEnumValutes [seld]
   Получить список валют
   Примеры:
   - node cbr-test-util.js testEnumValutes
   - node cbr-test-util.js testEnumValutes true

3. testGetCursDynamic [code] [daysBack]
   Получить динамику курса за период
   Примеры:
   - node cbr-test-util.js testGetCursDynamic
   - node cbr-test-util.js testGetCursDynamic R01235 14
   
   Коды валют:
   - R01235 = USD (Доллар США)
   - R01239 = EUR (Евро)
   - R01820 = JPY (Японская иена)
   - R01010 = AUD (Австралийский доллар)

4. help
   Показать эту справку

  `);
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === 'help') {
    showHelp();
    return;
  }

  const command = args[0];

  try {
    switch (command) {
      case 'testGetCursOnDate':
        await testGetCursOnDate(args[1]);
        break;
      case 'testEnumValutes':
        await testEnumValutes(args[1] === 'true');
        break;
      case 'testGetCursDynamic':
        await testGetCursDynamic(args[1] || 'R01235', parseInt(args[2]) || 7);
        break;
      default:
        console.error(`Неизвестная команда: ${command}`);
        console.log('Используйте: node cbr-test-util.js help');
    }
  } catch (err) {
    console.error('Критическая ошибка:', err.message);
  }
}

main();
