const http = require('http');
const PORT = 5000;

http.createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  if (req.method !== 'POST' || req.url !== '/api/fizzbuzz') {
    return send(404, { error: 'Not found' });
  }

  let raw = '';
  req.on('data', chunk => (raw += chunk));
  req.on('end', () => {
    let body;
    try { body = JSON.parse(raw); } catch { return send(400, { error: 'Malformed JSON' }); }

    const numbers = body?.numbers;
    const valid = Array.isArray(numbers) && numbers.length > 0 &&
                  numbers.every(n => Number.isInteger(n) && n > 0);
    if (!valid) return send(400, { error: "'numbers' must be a non-empty array of positive integers" });

    const results = numbers.map(n =>
      n % 15 === 0 ? 'FizzBuzz' : n % 3 === 0 ? 'Fizz' : n % 5 === 0 ? 'Buzz' : n);
    send(200, { results });
  });
}).listen(PORT, () => console.log(`Mock FizzBuzz API on http://localhost:${PORT}`));