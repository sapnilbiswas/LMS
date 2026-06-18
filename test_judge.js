const axios = require('axios');
async function run() {
  try {
    const res = await axios.post('http://judge0-server:2358/submissions/batch?base64_encoded=false&wait=false', {
      submissions: [{
        source_code: 'public class Main { public static void main(String[] args) { System.out.println("Hello"); } }',
        language_id: 62
      }]
    }, {
      headers: { 'X-Auth-Token': 'judge0_secret_token' }
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.error("Error:", err.message, err.response?.data);
  }
}
run();
