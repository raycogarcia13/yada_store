const { authenticateUser } = require('../database');
// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Handle login request from renderer
function setup(ipcMain) {
    ipcMain.handle('login', async (event, { username, password }) => {
        try {
        const user = await authenticateUser(username, password);
        if (user) {
            // Add any additional user data you want to send back
            return {
            success: true,
            user: {
                id: user.id,
                username: user.username,
                name: user.name || user.username,
                role: user.role || 'user',
                email: user.email || ''
            },
            token: 'dummy-jwt-token' // In a real app, generate a proper JWT token here
            };
        } else {
            return { success: false, error: 'Usuario o contraseña incorrectos' };
        }
        } catch (error) {
        console.error('Login error:', error);
        return { success: false, error: 'Error al iniciar sesión. Intente nuevamente.' };
        }
    });
    // IPC Handlers
    ipcMain.handle('get-app-version', () => {
        return app.getVersion();
    });
}

module.exports = { setup };