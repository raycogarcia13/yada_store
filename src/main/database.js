const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { app } = require('electron');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../../yada-database.db');
let db;

// Initialize the database
async function initDatabase() {
  return new Promise((resolve, reject) => {
    console.log('Initializing database at path:', dbPath);
    
    // Check if database file exists
    const dbExists = fs.existsSync(dbPath);
    console.log('Database exists:', dbExists);
    
    // Open or create the database
    db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, async (err) => {
      if (err) {
        console.error('Error opening database:', err);
        return reject(err);
      }
      
      try {
        // Enable foreign keys
        await run('PRAGMA foreign_keys = ON');
        
        // Create tables if they don't exist
        await createTables();
        
        // Insert initial data if this is a new database
        if (!dbExists) {
          await insertInitialData();
          console.log('Database initialized with default data');
        }
        
        resolve();
      } catch (error) {
        console.error('Error initializing database:', error);
        reject(error);
      }
    });
  });
}

// Create database tables
async function createTables() {
  const queries = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    
    // Categories table
    `CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  ];
  
  // Execute all table creation queries
  for (const query of queries) {
    await run(query);
  }
  
  console.log('Database tables created successfully');
}

// Insert initial data
async function insertInitialData() {
  try {
    // Create admin user
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync('admin123', salt);
    
    await run(
      'INSERT OR IGNORE INTO users (username, password, name, email, role) VALUES (?, ?, ?, ?, ?)',
      ['admin', hashedPassword, 'Administrator', 'admin@yada.com', 'admin']
    );
    
    console.log('Admin user created successfully');
    
    // Insert default categories
    const categories = [
      ['Electrónicos', 'Productos electrónicos'],
      ['Ropa', 'Ropa y accesorios'],
      ['Alimentos', 'Comestibles y bebidas']
    ];
    
    for (const [name, description] of categories) {
      await run(
        'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)',
        [name, description]
      );
    }
    
    console.log('Default categories created successfully');
    return true;
  } catch (error) {
    console.error('Error inserting initial data:', error);
    throw error;
  }
}

// Authenticate user
async function authenticateUser(username, password) {
  try {
    const user = await getOne('SELECT * FROM users WHERE username = ?', [username]);
    
    if (!user) {
      return null;
    }
    
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      return null;
    }
    
    // Remove password before returning
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    console.error('Error authenticating user:', error);
    throw error;
  }
}

// Database query helper - get multiple rows
async function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        console.error('Query error:', err);
        return reject(err);
      }
      resolve(rows);
    });
  });
}

// Database query helper - get single row
async function getOne(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        console.error('Query error:', err);
        return reject(err);
      }
      resolve(row || null);
    });
  });
}

// Database run helper (for INSERT, UPDATE, DELETE)
async function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        console.error('Database error:', err);
        return reject(err);
      }
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

// Export database functions
module.exports = {
  initDatabase,
  authenticateUser,
  query,
  getOne,
  run,
  getDb: () => db
};
