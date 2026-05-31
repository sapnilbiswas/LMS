const axios = require('axios');
async function test() {
  try {
    const res = await axios.post('http://localhost:4000/submissions/run', {
      problemId: "cmps2i0jq000112tnq3ic9mwu",
      code: "console.log('hello')",
      judge0LangId: 63
    });
    console.log("Success:", JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error("Error:", err.response ? JSON.stringify(err.response.data, null, 2) : err.message);
  }
}
test();
