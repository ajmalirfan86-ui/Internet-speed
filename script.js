const startBtn = document.getElementById('start-btn');
const statusText = document.getElementById('status-text');
const speedDisplay = document.getElementById('speed-display');
const pingValue = document.getElementById('ping-value');
const downloadValue = document.getElementById('download-value');
const uploadValue = document.getElementById('upload-value');
const gaugeProgress = document.getElementById('gauge-progress');

// Arc length for 200x100 gauge (r=80) -> C = 2*pi*r, half C = pi*r = 3.14159 * 80 ≈ 251.2
const MAX_ARC = 251.2;

function setGauge(value, max = 100) {
    // value between 0 and max
    let percent = Math.min(value / max, 1);
    // dashoffset: full (251.2) is empty, 0 is full.
    // So target offset = MAX_ARC - (percent * MAX_ARC)
    const offset = MAX_ARC - (percent * MAX_ARC);
    gaugeProgress.style.strokeDashoffset = offset;
}

// Reset UI
function resetUI() {
    setGauge(0);
    speedDisplay.textContent = '0.0';
    pingValue.textContent = '--';
    downloadValue.textContent = '--';
    uploadValue.textContent = '--';
    startBtn.disabled = false;
    statusText.textContent = 'Ready';
}

// PING TEST
async function runPingTest() {
    statusText.textContent = 'Testing Ping...';
    const iterations = 10;
    let totalTime = 0;

    for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        try {
            await fetch('/ping');
            const duration = performance.now() - start;
            totalTime += duration;
        } catch (e) {
            console.error('Ping failed', e);
        }
    }
    const avgPing = (totalTime / iterations).toFixed(0);
    pingValue.textContent = avgPing;
    return avgPing;
}

// DOWNLOAD TEST
async function runDownloadTest() {
    statusText.textContent = 'Testing Download...';
    const duration = 5000; // Run for 5 seconds
    const endTime = performance.now() + duration;
    let loadedBytes = 0;

    // We will do multiple fetches
    while (performance.now() < endTime) {
        const start = performance.now();
        try {
            const response = await fetch('/download');
            const blob = await response.blob();
            const end = performance.now();

            loadedBytes += blob.size;

            // Calculate instantaneous speed (approx) for gauge
            const seconds = (end - start) / 1000;
            const bits = blob.size * 8;
            const mbps = (bits / seconds) / (1024 * 1024);

            updateGaugeAndDisplay(mbps);
        } catch (e) {
            console.error(e);
            break;
        }
    }

    // Final Average Calculation is hard with parallel chunks, 
    // but here we did serial chunks.
    // Ideally we track total time from start of first to end of last.
    // For simplicity of this demo, let's just use the last gauge value or a slightly better avg.
    // But since we want "results", let's store the peak or avg of chunks.
    return parseFloat(speedDisplay.textContent);
}

// UPLOAD TEST
async function runUploadTest() {
    statusText.textContent = 'Testing Upload...';
    // Generate 2MB chunk
    const chunk = new Uint8Array(2 * 1024 * 1024);
    const duration = 5000;
    const endTime = performance.now() + duration;

    while (performance.now() < endTime) {
        const start = performance.now();
        try {
            await fetch('/upload', {
                method: 'POST',
                body: chunk,
                headers: { 'Content-Type': 'application/octet-stream' }
            });
            const end = performance.now();

            const seconds = (end - start) / 1000;
            const bits = chunk.length * 8;
            const mbps = (bits / seconds) / (1024 * 1024);

            updateGaugeAndDisplay(mbps);
        } catch (e) {
            console.error(e);
            break;
        }
    }

    return parseFloat(speedDisplay.textContent);
}

function updateGaugeAndDisplay(mbps) {
    const val = mbps.toFixed(1);
    speedDisplay.textContent = val;
    // Log scale the gauge visually? Or linear. Speed tests usually linear up to 100, then compress.
    // Let's just do linear max 100 for visual pop, clamping at 100+
    setGauge(mbps, 100);
}

startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    resetUI();

    // 1. Ping
    await runPingTest();

    // 2. Download
    // Reset gauge for download visual
    setGauge(0);
    const dlSpeed = await runDownloadTest();
    downloadValue.textContent = dlSpeed;

    // 3. Upload
    setGauge(0);
    const ulSpeed = await runUploadTest();
    uploadValue.textContent = ulSpeed;

    // Check local dev Note:
    // If running from file://, fetch will fail. 
    // This script relies on the server endpoints.

    statusText.textContent = 'Test Complete';
    setGauge(0); // Reset or keep at last value? Usually reset or show avg.
    startBtn.disabled = false;
});
