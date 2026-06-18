const axios = require('axios');

async function cfApiGet(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await axios.get(url);
      if (res.data.status === 'FAILED' && res.data.comment?.includes('limit')) {
        const err = new Error('Rate limit');
        err.isRateLimit = true;
        throw err;
      }
      return res;
    } catch (err) {
      if (err.response?.status === 429 || err.isRateLimit) {
        console.log(`Rate limited on attempt ${i + 1}, waiting ${2000 * (i + 1)}ms...`);
        if (i === retries - 1) throw err;
        await new Promise(r => setTimeout(r, 2000 * (i + 1))); // Exponential backoff
      } else {
        throw err;
      }
    }
  }
}

async function test() {
  try {
    const res = await cfApiGet('https://codeforces.com/api/user.info?handles=ritik_yadav07');
    console.log(res.data.result[0].handle);
  } catch (e) {
    console.log('Final error:', e.message);
  }
}

test();
