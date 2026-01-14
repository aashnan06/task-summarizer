const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

(async () => {
  try {
    const prompt = `
Tasks:
- Complete project report
- Schedule meeting
- Update documentation
`;

    const response = await fetch('http://127.0.0.1:11434/v1/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        prompt,
        max_tokens: 200
      })
    });

    const data = await response.json();
    console.log('Backend test response:', data.choices[0].text);
  } catch (err) {
    console.error(err);
  }
})();
