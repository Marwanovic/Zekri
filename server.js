const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- default data ----------
function defaultData() {
  return {
    doctors: [
      { id: makeId(), name: 'Dr. Amine Zekri', specialty: 'General Dentistry' }
    ],
    assistants: [],
    receptionPin: '2024',
    adminPin: '1234',
    complaints: []
  };
}

function makeId() {
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ---------- load/save with a simple write queue to avoid concurrent write corruption ----------
let writeQueue = Promise.resolve();

function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    const fresh = defaultData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(fresh, null, 2));
    return fresh;
  }
}

function writeData(data) {
  writeQueue = writeQueue.then(() => {
    return new Promise((resolve, reject) => {
      const tmp = DATA_FILE + '.tmp';
      fs.writeFile(tmp, JSON.stringify(data, null, 2), (err) => {
        if (err) return reject(err);
        fs.rename(tmp, DATA_FILE, (err2) => {
          if (err2) return reject(err2);
          resolve();
        });
      });
    });
  });
  return writeQueue;
}

// make sure the data file exists on boot
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData(), null, 2));
}

// ---------- API ----------
// Returns the full clinic dataset (doctors, assistants, pins, complaints)
app.get('/api/data', (req, res) => {
  try {
    res.json(readData());
  } catch (e) {
    res.status(500).json({ error: 'Could not read data' });
  }
});

// Overwrites the full clinic dataset. The frontend always sends the complete
// object back (same pattern as the in-browser prototype), which keeps this
// server intentionally simple for a small internal tool.
app.post('/api/data', async (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  try {
    await writeData(incoming);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Could not save data' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Zekri Clinic Tracker running on http://localhost:${PORT}`);
});
