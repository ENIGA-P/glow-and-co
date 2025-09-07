const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

const User = require('./models/User');
const Review = require('./models/Review');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors());

app.use(bodyParser.json());

// Register review routes
app.use('/api/reviews', require('./routes/reviews'));

const otpStore = {}; // { email: { otp, expires } }

// Connect MongoDB
// Connect to MongoDB with detailed error logging
console.log('Attempting to connect to MongoDB...');
mongoose.connect('mongodb://localhost:27017/glowco', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log("✅ MongoDB connected successfully");
  // Test the connection by trying to list collections
  return mongoose.connection.db.listCollections().toArray();
})
.then(collections => {
  console.log("📊 Available collections:", collections.map(c => c.name));
})
.catch(err => {
  console.error("❌ MongoDB Connection Error:", err);
  console.error("Please ensure MongoDB is running on port 27017");
  process.exit(1); // Exit if MongoDB is not connected
});

// Signup Route
app.post('/signup', async (req, res) => {
  try {
    console.log('\n=== New Signup Request ===');
    console.log('Time:', new Date().toISOString());
    console.log('Headers:', req.headers);
    console.log('Request body:', req.body);
    console.log('MongoDB connection state:', mongoose.connection.readyState);

    // Validate request body
    if (!req.body || !req.body.email || !req.body.password) {
      console.error('Invalid request body - missing email or password');
      return res.status(400).send("Email and password are required");
    }

    const { email, password } = req.body;

    // Check MongoDB connection
    if (mongoose.connection.readyState !== 1) {
      console.error('MongoDB not connected. Current state:', mongoose.connection.readyState);
      throw new Error('Database connection not ready');
    }

    console.log('Checking if user exists...');
    const existing = await User.findOne({ email }).exec();
    
    if (existing) {
      console.log('User already exists:', email);
      return res.status(409).send("User already exists");
    }

    console.log('Creating new user...');
    const newUser = new User({ email, password });
    console.log('New user object:', newUser);
    
    // Validate user object
    const validationError = newUser.validateSync();
    if (validationError) {
      console.error('Validation error:', validationError);
      return res.status(400).send("Invalid user data: " + validationError.message);
    }

    // Save the user
    console.log('Attempting to save user with:', { email, password });
    try {
      const savedUser = await newUser.save();
      console.log('User created successfully:', savedUser);
      res.status(201).send("Signup successful");
    } catch (saveError) {
      console.error('Error during save:', saveError);
      console.error('Full error details:', JSON.stringify(saveError, null, 2));
      throw saveError;
    }

  } catch (err) {
    console.error('Signup error:', err);
    console.error('Error stack:', err.stack);
    
    // Check for specific error types
    if (err.code === 11000) {
      return res.status(409).send("User already exists");
    }
    
    res.status(500).send("Server error: " + err.message);
  }
});

// Login Route
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email, password });
    if (user) res.status(200).send("Login successful");
    else res.status(401).send("Invalid credentials");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.post('/send-otp', async (req, res) => {
  const { email } = req.body;
  console.log('Received OTP request for:', email); // Debug log
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = Date.now() + 5 * 60 * 1000; // 5 minutes

  otpStore[email] = { otp, expires };

  // Configure your email
  let transporter = nodemailer.createTransport({
    service: 'gmail',
    // TODO: Replace with your real Gmail and App Password
    auth: { user: 'enigapalanisamy29@gmail.com', pass: 'gksetpalvtizvvwb' }
  });

  try {
    await transporter.sendMail({
      from: 'enigapalanisamy29@gmail.com',
      to: email,
      subject: 'Your OTP Code',
      text: `Your OTP is: ${otp}. It expires in 5 minutes.`
    });
    console.log('OTP sent to:', email); // Debug log
    res.json({ success: true });
  } catch (err) {
    console.error('Failed to send OTP:', err); // Debug log
    res.json({ success: false, message: 'Failed to send email.' });
  }
});

app.post('/verify-otp', (req, res) => {
  const { email, otp } = req.body;
  const record = otpStore[email];
  if (record && record.otp === otp && Date.now() < record.expires) {
    delete otpStore[email];
    res.json({ success: true });
  } else {
    res.json({ success: false, message: 'Invalid or expired OTP' });
  }
});

// Get all users (for admin)
app.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password'); // Exclude password
    res.json(users);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
