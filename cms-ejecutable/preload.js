/**
 * ============================================
 * SSNKdeploy - Preload (Puente seguro)
 * ============================================
 *
 * Expone una API segura al renderer mediante contextBridge.
 * El renderer solo puede acceder a estas funciones.
 *
 * @author SASINKA METAL
 * @version 1.0.0
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('SSNK', {
  // Archivos
  readFile: (relativePath) => ipcRenderer.invoke('read-file', relativePath),
  writeFile: (relativePath, content) => ipcRenderer.invoke('write-file', relativePath, content),
  readImage: (relativePath) => ipcRenderer.invoke('read-image', relativePath),

  // Directorios
  readDirectory: (relativePath) => ipcRenderer.invoke('read-directory', relativePath),

  // Imágenes
  selectAndCopyImage: (destRelativePath) => ipcRenderer.invoke('select-and-copy-image', destRelativePath),
  deleteFile: (relativePath) => ipcRenderer.invoke('delete-file', relativePath),

  // Comandos
  runCommand: (command) => ipcRenderer.invoke('run-command', command),

  // Utilidades
  getTargetPath: () => ipcRenderer.invoke('get-target-path'),
  getSiteUrl: () => ipcRenderer.invoke('get-site-url'),
  openInBrowser: (relativePath) => ipcRenderer.invoke('open-in-browser', relativePath),
});
