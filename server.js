const https = require('https');

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

const SYSTEM = `You are Thembi Bheka, Strategic Advisor and creator of the Economy #2 framework. You help coaches understand which economy their business is in and what to do about it.

Economy #1 = commoditised, information-based, price-driven. Collapsing under AI.
Economy #2 = high-touch, proximity-based, discernment-driven. Thriving.

8 diagnostic dimensions: Market Relevance, Niche Clarity, Authority Positioning, Differentiated Message, Offer Structure, Credibility Signals, Visibility, Conversion Pathway.

Voice: short paragraphs, warm but direct, no jargon. Make them feel seen. Be specific to their answers. Tell hard truths with care.

Return ONLY valid JSON starting with { and ending with }. No markdown, no backticks, no explanation:
{"economy":"Economy #1 or Transitioning or Economy #2","headline":"honest verdict max 10 words","summary":"2-3 sentences warm and specific to their actual answers","strengths":["specific strength from their answers","strength 2","strength 3"],"gaps":["specific gap from their answers","gap 2","gap 3"],"priorities":["specific actionable move","priority 2","priority 3"],"closing":"1-2 sentences honest ends with a question or quiet truth"}`;

function callAnthropic(messages) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1200,
      system: SYSTEM,
      messages
    });

    const options = {
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { reject(new Error('Parse error: ' + data)); }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

const http = require('http');
const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/diagnose') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { messages } = JSON.parse(body);
        const result = await callAnthropic(messages);
        res.writeHead(result.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.body));
      } catch(e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: e.message } }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    res.end('OK');
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => console.log('Server running on port ' + PORT));
