/**
 * Quick test: admin providers API + sync flow.
 * Run: node test-provider-flow.js
 * Prereq: 1) Admin backend running on 5001  2) Service-pp-backend running on 5004
 */

const http = require('http');

function get(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function post(url, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = JSON.stringify(body || {});
    const opt = {
      hostname: u.hostname,
      port: u.port || 80,
      path: u.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    };
    const req = http.request(opt, (res) => {
      let b = '';
      res.on('data', (c) => (b += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(b) });
        } catch {
          resolve({ status: res.statusCode, data: b });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function main() {
  console.log('1. GET http://localhost:5001/api/providers/registrations');
  try {
    const r1 = await get('http://localhost:5001/api/providers/registrations');
    console.log('   Status:', r1.status);
    if (Array.isArray(r1.data)) {
      console.log('   Providers count:', r1.data.length);
    } else {
      console.log('   Response:', r1.data?.message || r1.data?.error || r1.data);
    }
  } catch (e) {
    console.log('   Error:', e.message, '(is admin backend running on 5001?)');
  }

  console.log('\n2. POST http://localhost:5004/api/sync-to-admin');
  try {
    const r2 = await post('http://localhost:5004/api/sync-to-admin', {});
    console.log('   Status:', r2.status);
    console.log('   Message:', r2.data?.message || r2.data);
  } catch (e) {
    console.log('   Error:', e.message, '(is service-pp-backend running on 5004?)');
  }

  console.log('\n3. GET http://localhost:5001/api/providers/registrations (after sync)');
  try {
    const r3 = await get('http://localhost:5001/api/providers/registrations');
    console.log('   Status:', r3.status);
    if (Array.isArray(r3.data)) {
      console.log('   Providers count:', r3.data.length);
    } else {
      console.log('   Response:', r3.data?.message || r3.data?.error || r3.data);
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }

  console.log('\nDone.');
}

main();
