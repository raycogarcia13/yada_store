const fs = require('fs-extra');
const path = require('path');
const { app } = require('electron');
const { v4: uuidv4 } = require('uuid');

// Directory where product images will be stored
const UPLOAD_DIR = path.join(app.getPath('userData'), 'uploads', 'products');
const THUMBNAIL_DIR = path.join(app.getPath('userData'), 'uploads', 'thumbnails');

// Ensure upload directories exist
function ensureUploadDirs() {
    fs.ensureDirSync(UPLOAD_DIR);
    fs.ensureDirSync(THUMBNAIL_DIR);
}

// Save uploaded file
function saveUploadedFile(file) {
    ensureUploadDirs();
    
    // Generate unique filename
    const fileExt = path.extname(file.name);
    const filename = `${uuidv4()}${fileExt}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    
    // Move file to uploads directory
    fs.renameSync(file.path, filePath);
    
    return {
        filename,
        path: filePath,
        url: `file://${filePath}`,
        size: file.size,
        mimetype: file.mimetype
    };
}

// Delete a file
function deleteFile(filePath) {
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
    }
    return false;
}

// Get file URL from path
function getFileUrl(filePath) {
    if (!filePath) return null;
    return `file://${filePath}`;
}

// Get thumbnail path
function getThumbnailPath(filePath) {
    if (!filePath) return null;
    const filename = path.basename(filePath);
    return path.join(THUMBNAIL_DIR, filename);
}

// Generate thumbnail (simplified version - in a real app, you'd use a library like sharp)
function generateThumbnail(sourcePath, options = {}) {
    // This is a placeholder - in a real app, you would:
    // 1. Use a library like sharp to resize the image
    // 2. Save the resized image to the thumbnails directory
    // 3. Return the thumbnail path
    
    // For now, we'll just return the original path
    return sourcePath;
}

// Clean up old files
function cleanupOldFiles(days = 30) {
    const now = Date.now();
    const threshold = now - (days * 24 * 60 * 60 * 1000);
    
    [UPLOAD_DIR, THUMBNAIL_DIR].forEach(dir => {
        if (!fs.existsSync(dir)) return;
        
        const files = fs.readdirSync(dir);
        files.forEach(file => {
            const filePath = path.join(dir, file);
            const stats = fs.statSync(filePath);
            
            if (stats.mtimeMs < threshold) {
                fs.unlinkSync(filePath);
            }
        });
    });
}

// Initialize the file manager
function initFileManager() {
    ensureUploadDirs();
    
    // Clean up old files on startup
    cleanupOldFiles();
    
    // Schedule regular cleanup (once per day)
    setInterval(() => cleanupOldFiles(), 24 * 60 * 60 * 1000);
}

module.exports = {
    UPLOAD_DIR,
    THUMBNAIL_DIR,
    ensureUploadDirs,
    saveUploadedFile,
    deleteFile,
    getFileUrl,
    getThumbnailPath,
    generateThumbnail,
    initFileManager
};
