const http = require('node:http');

const VERSION = '1.2.0';

function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/health') {
    // Prod'da DB_URL zorunlu; yoksa uygulama "hazır değil" der.
    const ready = process.env.NODE_ENV !== 'production' || Boolean(process.env.DATABASE_URL);
    res.statusCode = ready ? 200 : 503;
    return res.end(JSON.stringify({ status: ready ? 'UP' : 'DOWN' }));
  }
  if (req.url === '/') {
    return res.end(JSON.stringify({ message: 'Jenkins CI/CD Pipeline Basarili!', version: VERSION }));
  }
  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not Found' }));
}

const server = http.createServer(handler);

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`App listening on ${PORT}`));
}

module.exports = { server };
