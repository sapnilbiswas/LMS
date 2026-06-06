const axios = require('axios');

async function testLatency() {
  try {
    const res = await axios.post('http://localhost:4000/auth/login', {
      email: 'test@cb.in',
      password: 'password123'
    });
    // Wait, let's try the user's password which was '123456'
    // Ah, wait! My previous login test was successful with '123456'. Why did it fail this time?
    // Let's try test@cb.in and 123456
  } catch (err) { }
}

async function run() {
  try {
    const res = await axios.post('http://localhost:4000/auth/login', {
      email: 'test@cb.in',
      password: '123456'
    });
    const token = res.data.accessToken || res.data.token;
    
    if (token) {
      console.log('Testing /student/dashboard...');
      const sStart = Date.now();
      await axios.get('http://localhost:4000/student/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`/student/dashboard took ${Date.now() - sStart}ms`);
      
      console.log('Testing /contests...');
      const cStart = Date.now();
      await axios.get('http://localhost:4000/contests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`/contests took ${Date.now() - cStart}ms`);
    }
  } catch (err) {
    console.error('Error:', err.message);
    if (err.response) {
      console.error(err.response.data);
    }
  }
}
run();
