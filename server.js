require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const xss = require('xss');
const path = require('path');

const app = express();
app.use(express.json());

// --- PART 5: HELMET (Security Headers) ---
// ✅ STEP 2: In-apply na natin ang Helmet para sa security headers
app.use(helmet()); 

// --- PART 4: ENVIRONMENT VARIABLES (THE PROOF) ---
const DB_PASSWORD_INSECURE = "mysecretpassword123"; 
const DB_PASSWORD_SECURE = process.env.DB_PASSWORD || "NOT_SET"; 

console.log("\n--- [ENV VARIABLE TEST] ---");
console.log("DB Password loaded from .env: " + (process.env.DB_PASSWORD ? "******** (Hidden)" : "Not Found"));

// --- DATABASE SETUP ---
const db = new sqlite3.Database(':memory:'); 
db.serialize(() => {
    db.run("CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT, password TEXT)");
    db.run("INSERT INTO users (email, password) VALUES ('admin@test.com', 'admin123')");
    db.run("INSERT INTO users (email, password) VALUES ('user@example.com', 'user456')");
});

// --- SERVING THE FRONTEND UI ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- PART 1: SQL INJECTION ---
app.get('/api/login-vulnerable', (req, res) => {
    const email = req.query.email;
    const query = "SELECT * FROM users WHERE email = '" + email + "'"; 
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).send(err.message);
        res.json(rows);
    });
});

app.get('/api/login-secure', (req, res) => {
    const email = req.query.email;
    const query = "SELECT * FROM users WHERE email = ?"; 
    db.all(query, [email], (err, rows) => {
        if (err) return res.status(500).send(err.message);
        res.json(rows);
    });
});

// --- PART 2: XSS ---
app.get('/api/search-vulnerable', (req, res) => {
    res.send(`<h1>Result: ${req.query.q}</h1>`);
});

app.get('/api/search-secure', (req, res) => {
    const sanitized = xss(req.query.q);
    res.send(`<h1>Result: ${sanitized}</h1>`);
});

// --- PART 3: CORS ---
app.use(cors({ origin: "http://localhost:3000" })); 

// --- PART 6: RATE LIMITING ---
const limiter = rateLimit({ 
    windowMs: 15 * 60 * 1000, 
    max: 5,
    handler: (req, res) => {
        res.status(429).json({ message: "Too many requests, please try again later." });
    }
});

app.get('/moods', limiter, (req, res) => {
    res.json({ message: "Accessing moods data..." });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("=========================================");
    console.log(`SERVER RUNNING ON PORT ${PORT}`);
    console.log("Security Headers (Helmet) are now ACTIVE.");
    console.log("=========================================");
});