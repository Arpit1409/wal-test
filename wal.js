const fs = require('fs');
const path = require('path');

// The file where we store our log of operations
const WAL_FILE = path.join(__dirname, 'wal.log');

module.exports = {
  /**
   * Appends an operation to the WAL file.
   * We use appendFileSync to ensure the data is written to the OS buffer
   * before we move on. This is critical for durability.
   */
  append: (operation) => {
    const entry = JSON.stringify(operation) + '\n';
    fs.appendFileSync(WAL_FILE, entry);
  },

  /**
   * Reads all operations from the log file.
   * This is used during the recovery phase (startup).
   */
  readAll: () => {
    if (!fs.existsSync(WAL_FILE)) return [];
    
    const content = fs.readFileSync(WAL_FILE, 'utf-8');
    return content
      .split('\n')
      .filter(line => line.trim() !== '') // Filter out empty lines
      .map(line => {
        try {
          return JSON.parse(line);
        } catch (e) {
          console.error('Corrupt log entry found, skipping:', line);
          return null;
        }
      })
      .filter(op => op !== null);
  },

  /**
   * Clears the log file.
   * This is done after we successfully save a "Snapshot" of the current state,
   * so we don't need the old logs anymore.
   */
  clear: () => {
    fs.writeFileSync(WAL_FILE, '');
  }
};
