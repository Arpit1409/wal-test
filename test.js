const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const WAL_FILE = path.join(__dirname, 'wal.log');
const SNAPSHOT_FILE = path.join(__dirname, 'snapshot.json');

function clean() {
    try { if (fs.existsSync(WAL_FILE)) fs.unlinkSync(WAL_FILE); } catch (e) { }
    try { if (fs.existsSync(SNAPSHOT_FILE)) fs.unlinkSync(SNAPSHOT_FILE); } catch (e) { }
}

function runCmd(inputDescription, input) {
    console.log(`\n--- Test: ${inputDescription} ---`);
    try {
        const output = execSync('node index.js', {
            input: input,
            cwd: __dirname,
            encoding: 'utf-8',
            stdio: ['pipe', 'pipe', 'ignore'] // ignore stderr to hide crash noise
        });
        return output;
    } catch (e) {
        // If the process exits with 1 (CRASH), execSync throws.
        // We captured stdout in e.stdout
        return e.stdout;
    }
}

// Start fresh
clean();

// 1. Durability Test: Write -> Crash -> Read
let out = runCmd('Set data then Crash', "SET user Arpit\nCRASH\n");
// Expecting process to have died. Now we start again.
out = runCmd('Restart and Read', "GET user\nEXIT\n");

if (out.includes('Arpit')) {
    console.log('✅ PASS: Data persisted across crash via WAL.');
} else {
    console.error('❌ FAIL: Data lost after crash.');
    console.log(out);
}

// 2. Checkpoint Test: Write -> Checkpoint -> Crash -> Read
// Note: 'user' is already 'Arpit' from previous recovery.
out = runCmd('Set new data, Checkpoint, then Crash', "SET language Node.js\nCHECKPOINT\nCRASH\n");

// Check if files exist as expected
if (fs.existsSync(SNAPSHOT_FILE) && fs.readFileSync(WAL_FILE, 'utf8').length === 0) {
    console.log('✅ PASS: Snapshot created and WAL cleared.');
} else {
    console.error('❌ FAIL: Checkpoint behavior incorrect (Snapshot missing or WAL not cleared).');
}

out = runCmd('Restart after Checkpoint', "GET user\nGET language\nEXIT\n");
if (out.includes('Arpit') && out.includes('Node.js')) {
    console.log('✅ PASS: Data recovered from Snapshot.');
} else {
    console.error('❌ FAIL: Data lost after checkpoint.');
    console.log(out);
}

// 3. Mixed Test: Snapshot + New WAL entries
out = runCmd('Add data to WAL on top of Snapshot', "SET framework None\nCRASH\n");
out = runCmd('Restart (Mixed Recovery)', "GET user\nGET language\nGET framework\nEXIT\n");

if (out.includes('Arpit') && out.includes('Node.js') && out.includes('None')) {
    console.log('✅ PASS: Full recovery (Snapshot + WAL) working.');
} else {
    console.error('❌ FAIL: Mixed recovery failed.');
    console.log(out);
}

clean(); // Cleanup
