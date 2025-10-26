const { app, BrowserWindow, Menu} = require('electron');
const path = require('path');
const serve = require('electron-serve');
const { initDatabase } = require('./database');
const { setupHandlers } = require('./ipc');

const isDev = process.env.NODE_ENV === 'development';
const loadURL = serve({ directory: 'public' });

let mainWindow;

async function createWindow() {
  // Initialize the database
  await initDatabase();

  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: false
    },
    icon: path.join(__dirname, '../public/favicon.ico')
  });

  // Load the index.html file
  if (isDev) {
    mainWindow.loadURL('http://localhost:3050');
    mainWindow.webContents.openDevTools();
  } else {
    await loadURL(mainWindow);
  }

  // Create application menu
  const template = [
    {
      label: 'Archivo',
      submenu: [
        { role: 'quit' }
      ]
    },
    {
      label: 'Vista',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Acerca de',
          click: () => {
            // Show about dialog
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}


// Configurar handlers automáticamente
setupHandlers()

app.whenReady().then(createWindow);


// Quit when all windows are closed.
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
