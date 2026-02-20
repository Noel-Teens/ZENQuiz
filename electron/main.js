const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const os = require('os');

// Start the Express + Socket.IO server
const { startServer, getLanIP } = require('../server/index');

let mainWindow;
let serverInfo = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1024,
        minHeight: 700,
        title: 'ZENQuiz Host',
        icon: path.join(__dirname, 'icon.ico'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        backgroundColor: '#0a0e1a',
        show: false
    });

    // In development, load dev server; in production, load built files
    const isDev = !app.isPackaged;
    if (isDev) {
        mainWindow.loadURL('http://localhost:5174');
        mainWindow.webContents.openDevTools({ mode: 'right' });
    } else {
        mainWindow.loadFile(path.join(__dirname, '..', 'host-ui', 'dist', 'index.html'));
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(async () => {
    // Start backend server first
    try {
        serverInfo = await startServer();
        console.log(`[Electron] Server started on port ${serverInfo.port}`);
    } catch (err) {
        if (err.code === 'EADDRINUSE') {
            console.log('[Electron] Port 3000 already in use — connecting to existing server');
            serverInfo = { port: 3000, lanIP: getLanIP() };
        } else {
            console.error('[Electron] Failed to start server:', err);
        }
    }

    // Set up IPC handlers
    setupIPC();

    // Create the window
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

/**
 * Set up IPC handlers for communication with renderer
 */
function setupIPC() {
    ipcMain.handle('get-server-info', () => {
        return {
            port: serverInfo?.port || 3000,
            lanIP: getLanIP(),
            hostname: os.hostname()
        };
    });

    ipcMain.handle('toggle-fullscreen', () => {
        if (mainWindow) {
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
            return mainWindow.isFullScreen();
        }
        return false;
    });

    ipcMain.handle('get-fullscreen', () => {
        return mainWindow?.isFullScreen() || false;
    });
}
