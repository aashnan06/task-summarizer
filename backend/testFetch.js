// testFetch.js
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

(async () => {
  try {
    const response = await fetch('http://127.0.0.1:11434/v1/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        prompt: 'Hello from Node test!',
        max_tokens: 10
      })
    });

    const data = await response.json();
    console.log(data);
  } catch (err) {
    console.error(err);
  }
})();
