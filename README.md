# Photo Voting App

A real-time photo voting application that allows users to upload photos and vote on them. The app works seamlessly across all devices including mobile phones, with real-time updates visible to all connected users.

## Features

- 🔐 **Password Protection**: Only authorized users can upload photos
- 🗳️ **Open Voting**: Anyone can vote on photos without login
- 📱 **Mobile-Friendly**: Optimized for mobile devices with touch-friendly interface
- 📸 **Photo Upload**: Easy photo upload with drag & drop support (password required)
- ⚡ **Real-time Updates**: See new photos and vote changes in real-time using Socket.io
- 📱 **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- 🎨 **Modern UI**: Beautiful, intuitive interface with smooth animations

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   ```bash
   npm start
   ```

3. **Open in Browser**
   - Visit `http://localhost:3000` in your browser
   - The app works on any device connected to the same network

## Usage

### Authentication
- **Default Password**: `photo123` (change this in production!)
- **Upload Access**: Only users with the password can upload photos
- **Voting**: Anyone can vote without needing to log in
- **Session**: Login persists for 24 hours

### Uploading Photos (Password Required)
- **Login**: Enter the password to access upload features
- **Desktop**: Click the upload area or drag & drop photos
- **Mobile**: Tap the upload area to open camera or photo gallery
- **Supported formats**: All common image formats (JPEG, PNG, GIF, etc.)
- **File size limit**: 10MB per photo

### Voting (No Login Required)
- Click the thumbs up 👍 to upvote a photo
- Click the thumbs down 👎 to downvote a photo
- Click the same button again to remove your vote
- Photos are automatically sorted by vote count (highest first)

### Real-time Features
- New photos appear instantly on all connected devices
- Vote counts update in real-time across all devices
- No need to refresh the page

## Technical Details

### Backend
- **Node.js** with Express server
- **Socket.io** for real-time communication
- **Multer** for file upload handling
- **CORS** enabled for cross-origin requests

### Frontend
- **Vanilla JavaScript** (no frameworks required)
- **Responsive CSS** with mobile-first design
- **Font Awesome** icons for better UX
- **Progressive Web App** features

### File Structure
```
photo-voting-app/
├── server.js          # Node.js server
├── package.json       # Dependencies
├── public/            # Frontend files
│   ├── index.html     # Main HTML page
│   ├── style.css      # Styling
│   └── script.js      # Client-side JavaScript
└── uploads/           # Uploaded photos (created automatically)
```

## Mobile Usage

The app is specifically optimized for mobile devices:

- **Camera Integration**: Use `capture="environment"` for rear camera
- **Touch-Friendly**: Large buttons and touch targets
- **Responsive Layout**: Adapts to different screen sizes
- **Fast Loading**: Optimized images and minimal dependencies

## Development

To run in development mode with auto-restart:

```bash
npm run dev
```

## Requirements

- Node.js 14+ 
- Modern web browser with JavaScript enabled
- Network access for real-time features

## Security Notes

- File uploads are limited to images only
- 10MB file size limit per upload
- CORS is enabled for development (configure for production)
- No user authentication (all users can upload and vote)

## Troubleshooting

**Photos not uploading?**
- Check file size (must be under 10MB)
- Ensure file is an image format
- Check browser console for errors

**Real-time updates not working?**
- Ensure all devices are on the same network
- Check that port 3000 is not blocked by firewall
- Try refreshing the page

**Mobile camera not working?**
- Ensure you're using HTTPS in production
- Check browser permissions for camera access
- Try using the file picker instead of camera

## License

MIT License - feel free to use and modify as needed!
