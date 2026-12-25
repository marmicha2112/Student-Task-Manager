require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Change this value if VS Code Live Server shows a different origin.
const FRONTEND_ORIGIN = 'http://127.0.0.1:5500';

// Middleware must be set up before the API routes.
app.use(express.json());

app.use(cors({
  origin: FRONTEND_ORIGIN,
  credentials: true
}));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false
  }
}));

// Simple route to home 
app.get('/', (req, res)=>{
    res.json(`Server is running on ${PORT}`)
})


// Simple route to check that the backend is running.
app.get('/api/health', (req, res) => {
  res.json({ message: 'Backend server is running.' });
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
