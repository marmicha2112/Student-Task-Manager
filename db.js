const Database = require('better-sqlite3');
const path = require('path');

// Open the database file in the project root.
const databasePath = path.join(__dirname, 'student_tasks.db');
const db = new Database(databasePath);
console.log('Connected to the student_tasks.db database.');

// Turn on foreign key checks for this database connection.
db.pragma('foreign_keys = ON');

// Create the Users and Tasks tables if they do not already exist.
db.exec(`
  CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id)
  );
`);

console.log('Users and Tasks tables are ready.');

module.exports = db;
