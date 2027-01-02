require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Change this value if VS Code Live Server shows a different origin.
const FRONTEND_ORIGIN = 'http://127.0.0.1:5501';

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
    secure: false,
    maxAge: 1000 * 60 * 60 * 24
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

// Register a new user account.
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // Check that all fields are present and are strings.
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    // Check whether this email is already registered.
    const existingUser = db.prepare('SELECT id FROM Users WHERE email = ?').get(cleanEmail);
    if (existingUser) {
      return res.status(409).json({ message: 'This email is already registered.' });
    }

    // Hash the password before saving it to the database.
    const passwordHash = await bcrypt.hash(password, 10);

    // Save the new user with a parameterized query.
    const result = db.prepare(
      'INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)'
    ).run(cleanName, cleanEmail, passwordHash);

    return res.status(201).json({
      message: 'User registered successfully.',
      user: {
        id: result.lastInsertRowid,
        name: cleanName,
        email: cleanEmail
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'An unexpected error occurred during registration.' });
  }
});

// Log in an existing user and create an authenticated session.
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // Check that both fields are present and are strings.
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // Find the user by email with a parameterized query.
    const user = db.prepare(
      'SELECT id, name, email, password_hash FROM Users WHERE email = ?'
    ).get(cleanEmail);

    if (!user) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    // Compare the submitted password with the saved password hash.
    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    // Replace the current session before marking the user as logged in.
    req.session.regenerate((error) => {
      if (error) {
        console.error('Session regeneration error:', error);
        return res.status(500).json({ message: 'Could not create a login session.' });
      }

      req.session.userId = user.id;

      // Save the new authenticated session before sending the response.
      req.session.save((saveError) => {
        if (saveError) {
          console.error('Session save error:', saveError);
          return res.status(500).json({ message: 'Could not save the login session.' });
        }

        return res.status(200).json({
          message: 'Login successful.',
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          }
        });
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'An unexpected error occurred during login.' });
  }
});

// Return details for the user in the current session.
app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to view your account.' });
  }

  try {
    // Look up only safe user details using the session user ID.
    const user = db.prepare(
      'SELECT id, name, email FROM Users WHERE id = ?'
    ).get(req.session.userId);

    if (!user) {
      // Remove the session if it points to a user that no longer exists.
      return req.session.destroy((error) => {
        if (error) {
          console.error('Invalid session destroy error:', error);
          return res.status(500).json({ message: 'Could not clear the invalid session.' });
        }

        res.clearCookie('connect.sid', {
          path: '/',
          httpOnly: true,
          sameSite: 'lax',
          secure: false
        });
        return res.status(401).json({ message: 'Your session is no longer valid. Please log in again.' });
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error('Current user lookup error:', error);
    return res.status(500).json({ message: 'Could not retrieve the current user.' });
  }
});

// Destroy the current session and clear its cookie.
app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error);
      return res.status(500).json({ message: 'Could not log out.' });
    }

    // connect.sid is the default cookie name used by express-session.
    res.clearCookie('connect.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    });

    return res.status(200).json({ message: 'Logged out successfully.' });
  });
});

// Add one task or several tasks for the user who is logged in.
app.post('/api/tasks', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to add a task.' });
  }

  try {
    const body = req.body || {};
    let taskList;
    let isMultiple = false;

    // A tasks array means batch mode; otherwise treat the body as one task.
    if (Object.prototype.hasOwnProperty.call(body, 'tasks')) {
      if (!Array.isArray(body.tasks) || body.tasks.length === 0) {
        return res.status(400).json({ message: 'Tasks must be a non-empty array.' });
      }
      taskList = body.tasks;
      isMultiple = true;
    } else {
      taskList = [body];
    }

    // Validate and clean every task before inserting any of them.
    const cleanTasks = [];
    for (const task of taskList) {
      if (!task || typeof task !== 'object' || Array.isArray(task)) {
        return res.status(400).json({ message: 'Each task must be an object.' });
      }

      if (typeof task.title !== 'string' || !task.title.trim()) {
        return res.status(400).json({ message: 'Every task must have a non-empty title.' });
      }

      if (task.description !== undefined && typeof task.description !== 'string') {
        return res.status(400).json({ message: 'Task descriptions must be text.' });
      }

      cleanTasks.push({
        title: task.title.trim(),
        description: task.description === undefined ? '' : task.description.trim()
      });
    }

    const userId = req.session.userId;
    // Use one transaction so a batch is saved completely or rolled back.
    const createTasks = db.transaction((tasksToCreate) => {
      return tasksToCreate.map((task) => {
        const result = db.prepare(
          'INSERT INTO Tasks (user_id, title, description) VALUES (?, ?, ?)'
        ).run(userId, task.title, task.description);

        // Read back the task, including its database-provided status and timestamp.
        return db.prepare(
          'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE id = ? AND user_id = ?'
        ).get(result.lastInsertRowid, userId);
      });
    });

    const createdTasks = createTasks(cleanTasks);

    if (isMultiple) {
      return res.status(201).json({
        message: 'Tasks created successfully.',
        tasks: createdTasks
      });
    }

    return res.status(201).json({
      message: 'Task created successfully.',
      task: createdTasks[0]
    });
  } catch (error) {
    console.error('Add task error:', error);
    return res.status(500).json({ message: 'An unexpected error occurred while creating the task.' });
  }
});

// Get all tasks that belong to the logged-in user.
app.get('/api/tasks', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to view tasks.' });
  }

  try {
    // Use the session user ID so users only receive their own tasks.
    const tasks = db.prepare(
      'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE user_id = ? ORDER BY created_at DESC, id DESC'
    ).all(req.session.userId);

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ message: 'Could not retrieve tasks.' });
  }
});

// Update one task that belongs to the logged-in user.
app.put('/api/tasks/:id', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to update a task.' });
  }

  const taskIdText = req.params.id;
  if (!/^[1-9]\d*$/.test(taskIdText) || !Number.isSafeInteger(Number(taskIdText))) {
    return res.status(400).json({ message: 'Task ID must be a positive integer.' });
  }

  try {
    const body = req.body || {};
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ message: 'Request body must be a JSON object.' });
    }

    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
    const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
    const hasStatus = Object.prototype.hasOwnProperty.call(body, 'status');

    if (!hasTitle && !hasDescription && !hasStatus) {
      return res.status(400).json({ message: 'Provide a title, description, or status to update.' });
    }

    if (hasTitle && (typeof body.title !== 'string' || !body.title.trim())) {
      return res.status(400).json({ message: 'Task title cannot be empty.' });
    }

    if (hasDescription && typeof body.description !== 'string') {
      return res.status(400).json({ message: 'Task description must be text.' });
    }

    const allowedStatuses = ['Pending', 'In Progress', 'Completed'];
    if (hasStatus && !allowedStatuses.includes(body.status)) {
      return res.status(400).json({
        message: 'Status must be Pending, In Progress, or Completed.'
      });
    }

    const userId = req.session.userId;

    // Check ownership before updating; both IDs are part of this query.
    const existingTask = db.prepare(
      'SELECT id, title, description, status FROM Tasks WHERE id = ? AND user_id = ?'
    ).get(Number(taskIdText), userId);

    if (!existingTask) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const updatedTitle = hasTitle ? body.title.trim() : existingTask.title;
    const updatedDescription = hasDescription ? body.description.trim() : existingTask.description;
    const updatedStatus = hasStatus ? body.status : existingTask.status;

    db.prepare(
      'UPDATE Tasks SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?'
    ).run(updatedTitle, updatedDescription, updatedStatus, Number(taskIdText), userId);

    // Return the updated task without exposing another user's data.
    const updatedTask = db.prepare(
      'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE id = ? AND user_id = ?'
    ).get(Number(taskIdText), userId);

    return res.status(200).json({
      message: 'Task updated successfully.',
      task: updatedTask
    });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ message: 'Could not update the task.' });
  }
});

// Delete one task owned by the logged-in user.
app.delete('/api/tasks/:id', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to delete a task.' });
  }

  const taskIdText = req.params.id;
  if (!/^[1-9]\d*$/.test(taskIdText) || !Number.isSafeInteger(Number(taskIdText))) {
    return res.status(400).json({ message: 'Task ID must be a positive integer.' });
  }

  try {
    const result = db.prepare(
      'DELETE FROM Tasks WHERE id = ? AND user_id = ?'
    ).run(Number(taskIdText), req.session.userId);

    if (result.changes === 0) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    return res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ message: 'Could not delete the task.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
