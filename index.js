const readline = require('readline');
const store = require('./store');

// Initialize the store (Recovery happens here)
console.log('--- Simple WAL Database ---');
store.recover();
console.log('---------------------------');
console.log('Commands:');
console.log('  SET <key> <value>   : Store a value');
console.log('  GET <key>           : Retrieve a value');
console.log('  CHECKPOINT          : Save snapshot and clear log');
console.log('  CRASH               : Simulate a crash (exit without saving)');
console.log('  EXIT                : Clean exit');
console.log('---------------------------');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'db> '
});

rl.prompt();

rl.on('line', (line) => {
    const parts = line.trim().split(/\s+/); // Split by whitespace
    const cmd = parts[0] ? parts[0].toUpperCase() : '';
    let key = parts[1];
    const value = parts.slice(2).join(' '); // Allow values with spaces

    // Fix: Remove trailing colon if user typed "SET key: value"
    if (key && key.endsWith(':')) {
        key = key.slice(0, -1);
    }

    switch (cmd) {
        case 'SET':
            if (!key || !value) {
                console.log('Usage: SET <key> <value>');
            } else {
                store.set(key, value);
                console.log('OK');
            }
            break;

        case 'GET':
            if (!key) {
                console.log('Usage: GET <key>');
            } else {
                const result = store.get(key);
                if (result === undefined) {
                    console.log('(nil)');
                } else {
                    console.log(result);
                }
            }
            break;

        case 'CHECKPOINT':
            store.checkpoint();
            break;

        case 'CRASH':
            console.log('!!! SIMULATING POWER FAILURE !!!');
            console.log('Process terminating immediately. Memory lost, disks preserved.');
            process.exit(1); // Non-zero exit code
            break;

        case 'EXIT':
            console.log('Bye.');
            process.exit(0);
            break;

        case '':
            break;

        default:
            console.log(`Unknown command: ${cmd}`);
            break;
    }

    rl.prompt();
});
