const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
    app.quit();
}

let mainWindow;
let db;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1024,
        height: 768,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
        autoHideMenuBar: true, // Clean UI for elderly user
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    // Open DevTools in dev mode
    // mainWindow.webContents.openDevTools();
}

function initDB() {
    // Use userData for persistence across updates and write permissions
    const dbPath = path.join(app.getPath('userData'), 'warung.db');
    console.log('Database path:', dbPath);

    db = new Database(dbPath);

    // Create tables
    db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE,
      name TEXT,
      price INTEGER
    );
    
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT,
      total INTEGER,
      items TEXT -- JSON string of items
    );
  `);

    // Seed data if empty
    const stmt = db.prepare('SELECT count(*) as count FROM products');
    const result = stmt.get();
    if (result.count === 0) {
        const insert = db.prepare('INSERT INTO products (barcode, name, price) VALUES (@barcode, @name, @price)');
        const seedData = [
            { barcode: '12345', name: 'Beras 5kg', price: 65000 },
            { barcode: '67890', name: 'Minyak Goreng 1L', price: 14000 },
            { barcode: '11111', name: 'Gula Pasir 1kg', price: 12500 },
            { barcode: '22222', name: 'Kopi Kapal Api', price: 1500 }
        ];
        for (const prod of seedData) {
            insert.run(prod);
        }
        console.log('Seeded initial products');
    }
}

app.whenReady().then(() => {
    initDB();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// --- IPC Handlers ---

ipcMain.handle('get-product', (event, barcode) => {
    try {
        const stmt = db.prepare('SELECT * FROM products WHERE barcode = ?');
        return stmt.get(barcode);
    } catch (err) {
        console.error('Database error:', err);
        return null;
    }
});

ipcMain.handle('save-transaction', (event, transactionData) => {
    try {
        const { total, items } = transactionData;
        const stmt = db.prepare('INSERT INTO transactions (date, total, items) VALUES (?, ?, ?)');
        const info = stmt.run(new Date().toISOString(), total, JSON.stringify(items));
        return { success: true, id: info.lastInsertRowid };
    } catch (err) {
        console.error('Transaction error:', err);
        return { success: false, error: err.message };
    }
});
