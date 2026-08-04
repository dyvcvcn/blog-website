const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Farmyk-bujhyr-6wyqba',
    database: 'student_management_db'
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    console.log('Connected to MySQL database successfully.');
});

// Middleware: Role Verification
const checkRole = (requiredRole) => {
    return (req, res, next) => {
        const userRole = req.headers['x-user-role'];
        if (userRole === requiredRole) {
            next();
        } else {
            res.status(403).json({ error: 'Access Denied: Insufficient permissions.' });
        }
    };
};

// API: Login Route
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const query = 'SELECT username, role FROM users WHERE username = ? AND password = ?';

    db.query(query, [username, password], (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error' });

        if (results.length > 0) {
            res.json({ success: true, user: results[0] });
        } else {
            res.status(401).json({ success: false, error: 'Invalid username or password' });
        }
    });
});

// API: Get All Students
app.get('/api/students', (req, res) => {
    const query = 'SELECT * FROM students ORDER BY created_at DESC';
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// API: Add Student (Admin Only)
app.post('/api/students', checkRole('admin'), (req, res) => {
    const { name, roll_no, batch, attendance, grade } = req.body;

    if (!name || !roll_no || !batch || !attendance || !grade) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const query = 'INSERT INTO students (name, roll_no, batch, attendance, grade) VALUES (?, ?, ?, ?, ?)';
    db.query(query, [name, roll_no, batch, attendance, grade], (err, results) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Roll Number already exists!' });
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Student added successfully!' });
    });
});

// API: Delete Student (Admin Only)
app.delete('/api/students/:id', checkRole('admin'), (req, res) => {
    const { id } = req.params;
    const query = 'DELETE FROM students WHERE id = ?';
    db.query(query, [id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Student deleted successfully!' });
    });
});

app.listen(PORT, () => {
    console.log(`Server running smoothly on http://localhost:${PORT}`);
});