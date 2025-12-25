const fs = require('fs');
const path = require('path');
const wal = require('./wal');

const SNAPSHOT_FILE = path.join(__dirname, 'snapshot.json');

// This is our "Database" in memory
let state = {};

module.exports = {
    /**
     * RECOVERY PROCESS
     * This runs when the database starts up.
     * 1. Load the last known snapshot (if any).
     * 2. Replay the WAL to catch up to the crash point.
     */
    recover: () => {
        // 1. Load Snapshot
        if (fs.existsSync(SNAPSHOT_FILE)) {
            console.log('Loading snapshot from disk...');
            const data = fs.readFileSync(SNAPSHOT_FILE, 'utf-8');
            const rawState = JSON.parse(data);

            // Migration: Heal keys that accidentally have trailing colons
            state = {};
            Object.keys(rawState).forEach(key => {
                const cleanKey = key.endsWith(':') ? key.slice(0, -1) : key;
                state[cleanKey] = rawState[key];
            });
        } else {
            console.log('No snapshot found. Starting with empty state.');
            state = {};
        }

        // 2. Replay WAL
        console.log('Replaying WAL...');
        const ops = wal.readAll();
        let replayCount = 0;

        ops.forEach(op => {
            // Re-apply the logic for each operation
            if (op.type === 'SET') {
                const cleanKey = op.key.endsWith(':') ? op.key.slice(0, -1) : op.key;
                state[cleanKey] = op.value;
                replayCount++;
            }
        });

        console.log(`Recovery complete. Replayed ${replayCount} operations.`);
    },

    get: (key) => state[key],

    /**
     * THE COMMIT PATH
     * This is the core concept of WAL.
     * 1. Write to Log (Disk) -> Durability
     * 2. Write to Memory (RAM) -> Visibility
     */
    set: (key, value) => {
        // 1. Write to the Append-Only Log FIRST
        wal.append({ type: 'SET', key, value });

        // 2. Only then update the in-memory state
        state[key] = value;
    },

    /**
     * CHECKPOINTING
     * Compresses the log into a new snapshot.
     */
    checkpoint: () => {
        console.log('Creating checkpoint...');
        // Save current full state to disk
        fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(state, null, 2));

        // Clear the WAL since the snapshot now includes all those changes
        wal.clear();
        console.log('Checkpoint saved. WAL cleared.');
    }
};
