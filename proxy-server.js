const soap = require('soap');
const express = require('express');
const http = require('http');
const fs = require('fs');
const xml2js = require('xml2js');
const path = require('path');

const app = express();
app.use(express.text({ type: 'text/xml' }));

const PORT = 8000;
const CBR_WSDL = 'https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL';

let cbrClient = null;

function formatDateForCBR(date) {
  if (typeof date === 'string') {
    const parsed = new Date(date);
    if (isNaN(parsed)) {
      throw new Error('Invalid date format');
    }
    date = parsed;
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

async function getCBRClient() {
  if (!cbrClient) {
    try {
      cbrClient = await soap.createClientAsync(CBR_WSDL);
      console.log('CBR SOAP client created successfully');
    } catch (err) {
      console.error('Failed to create CBR client:', err);
      throw err;
    }
  }
  return cbrClient;
}

const services = {
  CBRProxyService: {
    CBRProxyPort: {
      getValutes: async function (args, callback) {
        try {
          console.log('getValutes called');
          const client = await getCBRClient();
          const today = new Date();
          const dateStr = formatDateForCBR(today);

          const [cursResult] = await client.GetCursOnDateXMLAsync({ On_date: today });
          const parser = new xml2js.Parser();
          const cursXml = await parser.parseStringPromise(cursResult.GetCursOnDateXMLResult);

          const [enumResult] = await client.EnumValutesXMLAsync({ Seld: false });
          const enumXml = await parser.parseStringPromise(enumResult.EnumValutesXMLResult);

          const valutes = [];
          const valuteMap = {};

          if (enumXml.ValuteData && enumXml.ValuteData.Valute) {
            const valuteList = Array.isArray(enumXml.ValuteData.Valute) 
              ? enumXml.ValuteData.Valute 
              : [enumXml.ValuteData.Valute];
            
            valuteList.forEach(valute => {
              if (valute.$ && valute.$.ID) {
                valuteMap[valute.$.ID] = {
                  code: valute.NumCode?.[0] || '',
                  name: valute.Name?.[0] || '',
                  engname: valute.EngName?.[0] || ''
                };
              }
            });
          }

          if (cursXml.ValuteCursOnDate && cursXml.ValuteCursOnDate.ValuteCurrencyToday) {
            const cursList = Array.isArray(cursXml.ValuteCursOnDate.ValuteCurrencyToday)
              ? cursXml.ValuteCursOnDate.ValuteCurrencyToday
              : [cursXml.ValuteCursOnDate.ValuteCurrencyToday];

            cursList.forEach(item => {
              const valuteId = item.$.ID;
              if (valuteMap[valuteId]) {
                valutes.push({
                  code: valuteMap[valuteId].code,
                  name: valuteMap[valuteId].name,
                  value: parseFloat(item.Value?.[0]?.replace(',', '.') || 0)
                });
              }
            });
          }

          const result = JSON.stringify(valutes);
          callback(null, { valutes: result });
        } catch (err) {
          console.error('Error in getValutes:', err);
          callback({
            faultcode: 'Server',
            faultstring: err.message
          });
        }
      },

      getValute: async function (args, callback) {
        try {
          console.log('getValute called with:', args);
          const { code, fromDate, toDate } = args;

          if (!code || !fromDate || !toDate) {
            throw new Error('Missing required parameters: code, fromDate, toDate');
          }

          const client = await getCBRClient();

          const from = new Date(fromDate);
          const to = new Date(toDate);

          if (isNaN(from) || isNaN(to)) {
            throw new Error('Invalid date format');
          }

          const [result] = await client.GetCursDynamicXMLAsync({
            FromDate: from,
            ToDate: to,
            ValutaCode: code
          });

          const parser = new xml2js.Parser();
          const xml = await parser.parseStringPromise(result.GetCursDynamicXMLResult);

          const data = [];
          if (xml.ValuteDynamics && xml.ValuteDynamics.Record) {
            const records = Array.isArray(xml.ValuteDynamics.Record)
              ? xml.ValuteDynamics.Record
              : [xml.ValuteDynamics.Record];

            records.forEach(record => {
              data.push({
                date: record.$.Date,
                value: parseFloat(record.Value?.[0]?.replace(',', '.') || 0)
              });
            });
          }

          const result_data = JSON.stringify(data);
          callback(null, { data: result_data });
        } catch (err) {
          console.error('Error in getValute:', err);
          callback({
            faultcode: 'Server',
            faultstring: err.message
          });
        }
      }
    }
  }
};

async function startServer() {
  try {
    const wsdlPath = path.join(__dirname, 'service.wsdl');
    const wsdl = fs.readFileSync(wsdlPath, 'utf8');

    const server = http.createServer(app);

    soap.listen(server, '/cbr', services, wsdl);

    app.get('/health', (req, res) => {
      res.json({ status: 'ok', server: 'CBR SOAP Proxy' });
    });

    server.listen(PORT, () => {
      console.log(`\n╔════════════════════════════════════════════╗`);
      console.log(`║   CBR SOAP Proxy Server Started             ║`);
      console.log(`╠════════════════════════════════════════════╣`);
      console.log(`║ SOAP Endpoint: http://localhost:${PORT}/cbr        ║`);
      console.log(`║ WSDL: http://localhost:${PORT}/cbr?wsdl            ║`);
      console.log(`║ Health: http://localhost:${PORT}/health            ║`);
      console.log(`╚════════════════════════════════════════════╝\n`);
    });

  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
