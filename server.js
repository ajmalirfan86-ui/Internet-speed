const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Serve static files
app.use(express.static('public'));

// Parse raw body for upload test (up to 50MB)
app.use(express.raw({ limit: '50mb', type: 'application/octet-stream' }));

// 1. PING Endpoint
app.get('/ping', (req, res) => {
    res.sendStatus(200);
});

// 2. DOWNLOAD Endpoint
// Sends a chunk of random data. Client will request this multiple times or streaming.
// For simplicity, we send a buffer of requested size or a default large buffer.
app.get('/download', (req, res) => {
    // Generate a 1MB buffer of random-ish data (fast generation)
    const chunkSize = 1024 * 1024; // 1 MB
    const buffer = Buffer.alloc(chunkSize, 'a'); // Fill with 'a' for speed
    res.set('Content-Type', 'application/octet-stream');
    res.set('Cache-Control', 'no-store');
    res.send(buffer);
});

// 3. UPLOAD Endpoint
// Accepts data and does nothing with it (black hole)
app.post('/upload', (req, res) => {
    // We don't need to do anything, just acknowledge receipt
    res.sendStatus(200);
});

app.listen(PORT, () => {
    console.log(`Speed Tester running at http://localhost:${PORT}`);
});
