const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const session = require('express-session');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Passwords (change these!)
const UPLOAD_PASSWORD = process.env.UPLOAD_PASSWORD || 'photo123';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Session middleware
app.use(session({
  secret: 'photo-voting-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true if using HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// In-memory storage for photos and votes
let photos = [];
let votes = {};
let userVotes = {}; // Track which users have voted for what

// Voting categories
const VOTING_CATEGORIES = [
    'Best Overall Trunk',
    'Most Creative Trunk', 
    'Scariest Trunk',
    'Funniest Trunk',
    'Cutest Trunk',
    'Spookiest Trunk'
];

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session.authenticated) {
    next();
  } else {
    res.status(401).json({ error: 'Authentication required' });
  }
};

// Admin authentication middleware
const requireAdmin = (req, res, next) => {
  if (req.session.adminAuthenticated) {
    next();
  } else {
    res.status(401).json({ error: 'Admin authentication required' });
  }
};

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Login route
app.post('/api/login', (req, res) => {
  const { password } = req.body;
  
  if (password === UPLOAD_PASSWORD) {
    req.session.authenticated = true;
    res.json({ success: true, message: 'Login successful' });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

// Logout route
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not log out' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

// Admin login route
app.post('/api/admin-login', (req, res) => {
  const { password } = req.body;
  
  if (password === ADMIN_PASSWORD) {
    req.session.adminAuthenticated = true;
    res.json({ success: true, message: 'Admin login successful' });
  } else {
    res.status(401).json({ error: 'Invalid admin password' });
  }
});

// Admin logout route
app.post('/api/admin-logout', (req, res) => {
  req.session.adminAuthenticated = false;
  res.json({ success: true, message: 'Admin logged out successfully' });
});

// Check authentication status
app.get('/api/auth-status', (req, res) => {
  res.json({ 
    authenticated: !!req.session.authenticated,
    adminAuthenticated: !!req.session.adminAuthenticated
  });
});

app.get('/api/photos', (req, res) => {
  // Hide vote counts from non-admin users
  if (req.session.adminAuthenticated) {
    res.json(photos);
  } else {
    const publicPhotos = photos.map(photo => ({
      ...photo,
      categoryVotes: {} // Hide vote counts
    }));
    res.json(publicPhotos);
  }
});

app.get('/api/categories', (req, res) => {
  res.json(VOTING_CATEGORIES);
});

app.post('/api/upload', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No photo uploaded' });
  }

  const photo = {
    id: Date.now().toString(),
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: `/uploads/${req.file.filename}`,
    uploadTime: new Date().toISOString(),
    categoryVotes: {}
  };

  // Initialize category votes to 0
  VOTING_CATEGORIES.forEach(category => {
    photo.categoryVotes[category] = 0;
  });

  photos.push(photo);
  votes[photo.id] = {};

  // Emit to all connected clients
  io.emit('newPhoto', photo);

  res.json({ success: true, photo });
});

app.post('/api/vote/:photoId', (req, res) => {
  const { photoId } = req.params;
  const { category } = req.body;
  const userId = req.sessionID; // Use session ID as user identifier

  if (!photos.find(p => p.id === photoId)) {
    return res.status(404).json({ error: 'Photo not found' });
  }

  if (!VOTING_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid category' });
  }

  // Initialize user votes tracking
  if (!userVotes[userId]) {
    userVotes[userId] = {};
  }

  if (!userVotes[userId][photoId]) {
    userVotes[userId][photoId] = {};
  }

  // Check if user has already voted for this category on this photo
  const hasVoted = userVotes[userId][photoId][category] === 1;

  if (hasVoted) {
    return res.status(400).json({ error: 'You have already voted for this category on this photo' });
  }

  // Initialize vote tracking
  if (!votes[photoId]) {
    votes[photoId] = {};
  }

  if (!votes[photoId][category]) {
    votes[photoId][category] = 0;
  }

  // Add vote
  votes[photoId][category] += 1;
  userVotes[userId][photoId][category] = 1;

  // Update photo category votes
  const photo = photos.find(p => p.id === photoId);
  if (photo) {
    photo.categoryVotes[category] = votes[photoId][category];
  }

  // Only emit to admin users
  io.emit('adminVoteUpdate', { 
    photoId, 
    category, 
    votes: votes[photoId][category],
    allCategoryVotes: photo.categoryVotes
  });

  res.json({ 
    success: true, 
    message: 'Vote recorded successfully',
    category,
    votes: votes[photoId][category]
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Send current photos to newly connected client
  socket.emit('initialPhotos', photos);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to use the app`);
});
