const axios = require('axios');
async function test() {
  try {
    const res = await axios.post('http://localhost:3000/api/submissions/run', {
      problemId: "replace-me", // Need a real problem ID
      code: "console.log('hello')",
      judge0LangId: 63
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.error("Error:", err.response ? err.response.data : err.message);
  }
}
test();
