/**
 * Video Downloader Pro - Electron Main Process
 * 
 * Provides a 100% native Windows desktop application window:
 * - Own taskbar icon and identity (no Edge/Chrome)
 * - Pinnable to Windows Taskbar and Start Menu
 * - Seamlessly integrates with background Express server
 */

const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const http = require('http');

// Critical for Windows: Sets unique AppUserModelId so Windows displays
// custom icon and allows pinning to Start and Taskbar
app.setAppUserModelId('com.teylork.videodownloader');

let mainWindow = null;
let serverInstance = null;

function checkServerRunning(port = 3001) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/api/health`, (res) => {
      if (res.statusCode === 200) {
        resolve(true);
      } else {
        resolve(false);
      }
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureServerRunning() {
  const isRunning = await checkServerRunning(3001);
  if (!isRunning) {
    console.log('[Electron] Starting background Express server on port 3001...');
    const expressApp = require('./index.js');
    return new Promise((resolve) => {
      serverInstance = expressApp.listen(3001, () => {
        console.log('[Electron] Express server ready.');
        resolve();
      });
    });
  } else {
    console.log('[Electron] Express server is already active.');
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, 'public', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1120,
    height: 820,
    minWidth: 820,
    minHeight: 600,
    title: 'Video Downloader Pro',
    icon: iconPath,
    autoHideMenuBar: true,
    backgroundColor: '#080c14',
    show: false, // Wait until ready-to-show for smooth appearance
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL('http://localhost:3001');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle external links safely
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await ensureServerRunning();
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

app.on('will-quit', () => {
  if (serverInstance) {
    serverInstance.close();
  }
});
