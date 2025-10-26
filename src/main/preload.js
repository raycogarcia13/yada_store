const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  login: (credentials) => ipcRenderer.invoke('login', credentials),
  // CATEGORIES
  categoriesGetAll: (query) => ipcRenderer.invoke('categories-get-all', query),
  categoriesAdd: (query) => ipcRenderer.invoke('categories-add', query),
  categoriesEdit: (query) => ipcRenderer.invoke('categories-edit', query),
  categoriesGetOne: (query) => ipcRenderer.invoke('categories-get-one', query),
  categoriesDelete: (query) => ipcRenderer.invoke('categories-delete', query),
});

// For debugging
console.log('Preload script loaded');
window.electronAPI = {
  login: (credentials) => ipcRenderer.invoke('login', credentials),
  categoriesGetAll: (query) => ipcRenderer.invoke('categories-get-all', query),
  categoriesAdd: (query) => ipcRenderer.invoke('categories-add', query),
  categoriesEdit : (query) => ipcRenderer.invoke('categories-edit', query),
  categoriesGetOne: (query) => ipcRenderer.invoke('categories-get-one', query),
  categoriesDelete: (query) => ipcRenderer.invoke('categories-delete', query),
};
