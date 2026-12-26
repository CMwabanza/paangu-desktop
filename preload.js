'use strict';
const { contextBridge, ipcRenderer } = require('electron');
// The only things a Paangu page can ask this program: its version, and "try again" on the no-internet page.
contextBridge.exposeInMainWorld('paanguDesktop', {
  isDesktop: true,
  info: () => ipcRenderer.invoke('app:info'),
  retry: () => ipcRenderer.invoke('app:retry'),
});
