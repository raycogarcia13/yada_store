const { ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const setupHandlers = () => {
  const handlersPath = __dirname;
  const files = fs.readdirSync(handlersPath);
  files.forEach(file => {
    if (file !== 'index.js' && file.endsWith('.js')) {
      const handlerModule = require(path.join(handlersPath, file));
      
      if (typeof handlerModule.setup === 'function') {
        handlerModule.setup(ipcMain);
      }
    }
  });
}

module.exports = { setupHandlers };