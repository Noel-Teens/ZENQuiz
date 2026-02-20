const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getServerInfo: () => ipcRenderer.invoke('get-server-info'),
    toggleFullscreen: () => ipcRenderer.invoke('toggle-fullscreen'),
    getFullscreen: () => ipcRenderer.invoke('get-fullscreen')
});
