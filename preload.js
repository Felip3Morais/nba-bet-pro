const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximizeRestore: () => ipcRenderer.send('window-maximize-restore'),
  close: () => ipcRenderer.send('window-close'),
  isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  onMaximize: (cb) => ipcRenderer.on('window-maximized', cb),
  onUnmaximize: (cb) => ipcRenderer.on('window-unmaximized', cb),
});
