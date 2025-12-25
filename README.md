# Simple WAL Database

A lightweight demonstration of a Key-Value store using **Write-Ahead Logging (WAL)** for durability. Built with Node.js.

## Features

*   **Durability**: All operations are written to a log file (`wal.log`) before updating memory.
*   **Crash Recovery**: Data survives process crashes (simulating power loss).
*   **Checkpointing**: Snapshot memory to disk (`snapshot.json`) to compact logs.

## Usage

1.  **Start the Database**
    ```bash
    node index.js
    ```

2.  **Commands**
    *   `SET <key> <value>`: Store data (e.g., `SET name Arpit`).
        *   *Note: Trailing colons in keys are automatically removed (e.g., `SET name: Arpit` becomes `name`).*
    *   `GET <key>`: Retrieve data (e.g., `GET name`).
    *   `CHECKPOINT`: Save current state to snapshot and clear the log.
    *   `CRASH`: Simulate a sudden failure (exit without saving).
    *   `EXIT`: Graceful shutdown.

## How it Works

1.  **Write**: When you `SET` a value, it is appended to `wal.log` *first*. Only then is it updated in RAM.
2.  **Recover**: On startup, the app reads `snapshot.json` (if exists) and replays `wal.log` to restore the state.
