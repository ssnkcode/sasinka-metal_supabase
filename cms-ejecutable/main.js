/**
 * ============================================
 * SSNKdeploy - Proceso Principal (Electron)
 * ============================================
 *
 * Este proceso maneja:
 *  - Lectura/escritura de archivos del sitio destino
 *  - Diálogo para seleccionar imágenes
 *  - Ejecución de comandos (npx wrangler pages deploy)
 *  - Ventana del CMS
 *
 * @author SASINKA METAL
 * @version 1.0.0
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { exec } = require('child_process');

// ============================================
// CONFIGURACIÓN
// ============================================

// Ruta al sitio web destino (relativa al directorio del ejecutable)
const TARGET_DIR = path.resolve(__dirname, '..');

// ============================================
// SERVIDOR HTTP LOCAL (anti-caché)
// ============================================
const SERVER_PORT = 54879;
let httpServer = null;

function startHttpServer() {
  return new Promise((resolve) => {
    httpServer = http.createServer((req, res) => {
      // Seguridad: evitar path traversal
      let requestPath = req.url.split('?')[0]; // sacar query params
      if (requestPath === '/') requestPath = '/index.html';

      const safePath = path.normalize(requestPath).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(TARGET_DIR, safePath);

      if (!fullPath.startsWith(TARGET_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      // Headers anti-caché - esto es lo que soluciona el problema!!!
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');

      const ext = path.extname(fullPath).toLowerCase();
      const mimeMap = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.json': 'application/json',
      };
      const contentType = mimeMap[ext] || 'application/octet-stream';

      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found: ' + fullPath);
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      });
    });

    httpServer.listen(SERVER_PORT, () => {
      console.log(`Servidor local corriendo en http://localhost:${SERVER_PORT}`);
      resolve();
    });
  });
}

function stopHttpServer() {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
}

const SITE_URL = `http://localhost:${SERVER_PORT}`;

// ============================================
// VENTANA PRINCIPAL
// ============================================

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'SSNKdeploy - CMS SASINKA Metal',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#09090b',
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Mostrar ventana cuando esté lista
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // En desarrollo, abrir DevTools
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(async () => {
  await startHttpServer();
  createWindow();
});

app.on('will-quit', () => {
  stopHttpServer();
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

// ============================================
// MANEJADORES IPC
// ============================================

/**
 * Lee un archivo del sitio destino.
 */
ipcMain.handle('read-file', async (_event, relativePath) => {
  try {
    const fullPath = path.join(TARGET_DIR, relativePath);
    // Seguridad: evitar path traversal fuera del directorio destino
    if (!fullPath.startsWith(TARGET_DIR)) {
      throw new Error('Acceso denegado: ruta fuera del directorio permitido');
    }
    const content = fs.readFileSync(fullPath, 'utf-8');
    return { success: true, content };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Escribe un archivo en el sitio destino.
 */
ipcMain.handle('write-file', async (_event, relativePath, content) => {
  try {
    const fullPath = path.join(TARGET_DIR, relativePath);
    if (!fullPath.startsWith(TARGET_DIR)) {
      throw new Error('Acceso denegado: ruta fuera del directorio permitido');
    }
    fs.writeFileSync(fullPath, content, 'utf-8');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Lee un archivo binario (imagen) y devuelve base64.
 */
ipcMain.handle('read-image', async (_event, relativePath) => {
  try {
    const fullPath = path.join(TARGET_DIR, relativePath);
    if (!fullPath.startsWith(TARGET_DIR)) {
      throw new Error('Acceso denegado');
    }
    const buffer = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mimeMap = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
    };
    const mime = mimeMap[ext] || 'image/png';
    const base64 = buffer.toString('base64');
    return { success: true, data: `data:${mime};base64,${base64}` };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Lista los archivos de un directorio.
 */
ipcMain.handle('read-directory', async (_event, relativePath) => {
  try {
    const fullPath = path.join(TARGET_DIR, relativePath);
    if (!fullPath.startsWith(TARGET_DIR)) {
      throw new Error('Acceso denegado');
    }
    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    const files = entries.map(e => ({
      name: e.name,
      isDirectory: e.isDirectory(),
      ext: path.extname(e.name).toLowerCase(),
    }));
    return { success: true, files };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Abre un diálogo para seleccionar una imagen y la copia al directorio de assets.
 */
ipcMain.handle('select-and-copy-image', async (_event, destRelativePath) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Seleccionar imagen',
      filters: [
        { name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'] },
        { name: 'Todos los archivos', extensions: ['*'] },
      ],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const sourcePath = result.filePaths[0];
    const destPath = path.join(TARGET_DIR, destRelativePath);

    // Asegurar que el directorio destino existe
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    fs.copyFileSync(sourcePath, destPath);

    // Devolver el nombre del archivo copiado
    const fileName = path.basename(destPath);
    return { success: true, fileName, filePath: destRelativePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Elimina un archivo.
 */
ipcMain.handle('delete-file', async (_event, relativePath) => {
  try {
    const fullPath = path.join(TARGET_DIR, relativePath);
    if (!fullPath.startsWith(TARGET_DIR)) {
      throw new Error('Acceso denegado');
    }
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Ejecuta un comando en el shell (para npx wrangler pages deploy).
 */
ipcMain.handle('run-command', async (_event, command) => {
  return new Promise((resolve) => {
    exec(command, { cwd: TARGET_DIR }, (error, stdout, stderr) => {
      if (error) {
        resolve({ success: false, error: error.message, stderr, stdout });
      } else {
        resolve({ success: true, stdout, stderr });
      }
    });
  });
});

/**
 * Obtiene la ruta del directorio destino (para mostrar en la UI).
 */
ipcMain.handle('get-target-path', async () => {
  return TARGET_DIR;
});

/**
 * Abre el sitio en el navegador (usa el servidor HTTP local para evitar caché).
 */
ipcMain.handle('open-in-browser', async (_event, _relativePath) => {
  try {
    const { shell } = require('electron');
    await shell.openExternal(SITE_URL);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Devuelve la URL del servidor local.
 */
ipcMain.handle('get-site-url', async () => {
  return SITE_URL;
});
