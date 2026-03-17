import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow;

function getLogPath() {
  const logDir = app.getPath('userData');
  return path.join(logDir, 'electron.log');
}

function logToFile(message) {
  const logPath = getLogPath();
  const timestamp = new Date().toISOString();
  fs.appendFileSync(logPath, `[${timestamp}] ${message}\n`, { encoding: 'utf8' });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    frame: false,
    autoHideMenuBar: true,
    resizable: true,
    maximizable: true,
    minimizable: true,
  });

  const url = 'http://127.0.0.1:8000';
  logToFile(`Loading UI from ${url}`);
  mainWindow.loadURL(url).catch((err) => {
    const msg = `Failed to load UI URL: ${err?.stack ?? err}`;
    logToFile(msg);
    dialog.showErrorBox('UI Load Error', msg);
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    const msg = `did-fail-load: ${errorCode} ${errorDescription} ${validatedURL}`;
    logToFile(msg);
    console.error(msg);
  });

  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window-maximized');
  });

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window-unmaximized');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('window-minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('window-maximize-restore', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('window-close', () => {
  mainWindow?.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow?.isMaximized() ?? false;
});

app.whenReady().then(async () => {
  await startServer();
  createWindow();
});

async function startServer() {
  try {
    const serverEntry = path.join(__dirname, 'dist', 'index.cjs');
    const serverUrl = pathToFileURL(serverEntry).href;
    logToFile(`Starting server using ${serverUrl}`);
    await import(serverUrl);
    logToFile('Server started successfully.');
  } catch (error) {
    const message = `Failed to start server: ${error?.stack ?? error}`;
    logToFile(message);
    dialog.showErrorBox('Startup Error', message);
    throw error;
  }
}

process.on('uncaughtException', (error) => {
  logToFile(`Uncaught exception: ${error?.stack ?? error}`);
});

process.on('unhandledRejection', (reason) => {
  logToFile(`Unhandled rejection: ${reason}`);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});