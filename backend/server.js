// const express = require('express');
// const cors = require('cors');
// const { google } = require('googleapis');
// require('dotenv').config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// // === Google OAuth Setup ===
// const oauth2Client = new google.auth.OAuth2(
//   process.env.GOOGLE_CLIENT_ID,
//   process.env.GOOGLE_CLIENT_SECRET,
//   "http://localhost:5000/oauth2callback" // redirect URI
// );

// // Scopes for read-only access
// const SCOPES = [
//   'https://www.googleapis.com/auth/documents.readonly',
//   'https://www.googleapis.com/auth/spreadsheets.readonly'
// ];

// // === Step 1: Generate Google Auth URL ===
// app.get('/auth-url', (req, res) => {
//   const url = oauth2Client.generateAuthUrl({
//     access_type: 'offline',
//     scope: SCOPES
//   });
//   res.json({ url });
// });

// // === Step 2: OAuth callback ===
// app.get('/oauth2callback', async (req, res) => {
//   try {
//     const code = req.query.code;
//     const { tokens } = await oauth2Client.getToken(code);
//     oauth2Client.setCredentials(tokens);
//     res.send("Authorization successful! You can close this tab.");
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("OAuth error");
//   }
// });

// // === Step 3: Fetch Google Doc (works like original) ===
// app.get('/doc/:docId', async (req, res) => {
//   try {
//     const { docId } = req.params;
//     const docs = google.docs({ version: 'v1', auth: oauth2Client });
//     const doc = await docs.documents.get({ documentId: docId });

//     const content = doc.data.body.content
//       .map(c => c.paragraph?.elements?.map(e => e.textRun?.content).join(''))
//       .filter(Boolean)
//       .join('\n');

//     res.json({ content });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Error fetching doc");
//   }
// });

// // === Step 4: Fetch Google Sheet ===
// app.get('/sheet/:sheetId/:range', async (req, res) => {
//   try {
//     const { sheetId, range } = req.params;
//     const sheets = google.sheets({ version: 'v4', auth: oauth2Client });
//     const result = await sheets.spreadsheets.values.get({
//       spreadsheetId: sheetId,
//       range: range
//     });
//     res.json({ rows: result.data.values });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Error fetching sheet");
//   }
// });

// // === Step 5: Summarize tasks (MOCK) ===
// app.post("/summarize", async (req, res) => {
//   const { tasksText } = req.body;

//   // Always return mock summary
//   res.json({
//     summary: "this is mock test."
//   });
// });

// // Test endpoint
// app.get('/test', (req, res) => {
//   res.send("Backend running!");
// });

// // Start server
// const PORT = 5000;
// app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');

const app = express();
app.use(cors());
app.use(express.json());

/* ================================
   Google OAuth Setup
================================ */
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "http://localhost:5000/oauth2callback"
);

const SCOPES = [
  'https://www.googleapis.com/auth/documents.readonly',
  'https://www.googleapis.com/auth/spreadsheets.readonly'
];

/* ================================
   Auth URL
================================ */
app.get('/auth-url', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES
  });
  res.json({ url });
});

/* ================================
   OAuth Callback
================================ */
app.get('/oauth2callback', async (req, res) => {
  try {
    const code = req.query.code;
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    res.send("Authorization successful! You can close this tab.");
  } catch (err) {
    console.error("OAuth error:", err);
    res.status(500).send("OAuth error");
  }
});

/* ================================
   Fetch Google Doc
================================ */
app.get('/doc/:docId', async (req, res) => {
  try {
    const { docId } = req.params;
    const docs = google.docs({ version: 'v1', auth: oauth2Client });
    const doc = await docs.documents.get({ documentId: docId });

    const content = doc.data.body.content
      .map(c => c.paragraph?.elements?.map(e => e.textRun?.content).join(''))
      .filter(Boolean)
      .join('\n');

    res.json({ content });
  } catch (err) {
    console.error("Error fetching doc:", err);
    res.status(500).send("Error fetching doc");
  }
});

/* ================================
   Fetch Google Sheet
================================ */
app.get('/sheet/:sheetId/:range', async (req, res) => {
  try {
    const { sheetId, range } = req.params;
    const sheets = google.sheets({ version: 'v4', auth: oauth2Client });
    const result = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range
    });
    res.json({ rows: result.data.values });
  } catch (err) {
    console.error("Error fetching sheet:", err);
    res.status(500).send("Error fetching sheet");
  }
});

/* ================================
   AI Summarization using Ollama LLaMA 3
================================ */
// Define dynamic fetch once at the top
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

app.post('/ai-summarize', async (req, res) => {
  const { tasksText } = req.body;

  if (!tasksText) return res.status(400).json({ error: 'No tasks provided' });

  const prompt = `
You are a task-organizing assistant.

Your job is to analyze a messy, unstructured list of tasks and produce a clear, complete summary.

IMPORTANT RULES:
- DO NOT drop or ignore any tasks.
- Include EVERY task mentioned, even if vague or informal.
- If no deadline is given, explicitly write "Deadline: Not specified".
- If urgency is unclear, infer it based on wording, context, or impact.
- If urgency truly cannot be inferred, classify it as "Normal".
- Never return fewer tasks than were provided.
- Ensure the response is fully completed and does not end mid-sentence or mid-task.


WHAT TO PRODUCE:
1. Group tasks into:
   - Urgent
   - Normal Priority
   - Low Priority
2. For EACH task, include:
   - Short clear task title
   - Deadline (or "Not specified")
   - One-sentence description
3. End with **3 concrete next steps** the user should take.

FORMAT:
- Use clean Markdown
- Use bullet points
- Be concise but complete

TASK INPUT:
${tasksText}
`;

  try {
    const response = await fetch('http://127.0.0.1:11434/v1/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        prompt,
        max_tokens: 600
      })
    });

    const data = await response.json();

    if (!data.choices || !data.choices[0]?.text) {
      return res.status(500).json({ error: 'Invalid Ollama response' });
    }

    res.json({ summary: data.choices[0].text });
  } catch (err) {
    console.error('Express fetch error:', err);
    res.status(500).json({ error: 'Failed to summarize tasks', details: err.message });
  }
});

/* ================================
   Health Check
================================ */
app.get('/ping', (req, res) => res.json({ message: 'pong' }));


app.get('/test-ollama', async (req, res) => {
  try {
    const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

    const response = await fetch('http://127.0.0.1:11434/v1/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        prompt: 'Hello from backend test',
        max_tokens: 10
      })
    });

    const data = await response.json();
    res.json({ result: data.choices[0].text });
  } catch (err) {
    console.error('Backend fetch error:', err);
    res.status(500).json({ error: 'Backend fetch failed', details: err.message });
  }
});


/* ================================
   Start Server
================================ */
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));



