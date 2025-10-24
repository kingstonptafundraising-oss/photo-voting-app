# Deployment Guide - Photo Voting App

This guide covers multiple ways to deploy your photo voting app to a server so it can be accessed from anywhere.

## 🚀 Quick Deploy Options

### Option 1: Railway (Recommended - Easiest)
**Free tier available, very simple setup**

1. **Sign up at [Railway.app](https://railway.app)**
2. **Connect your GitHub account**
3. **Create a new project from GitHub**
4. **Select your repository**
5. **Deploy!** Railway automatically detects it's a Node.js app

**Railway will:**
- Automatically install dependencies
- Start your server
- Give you a public URL (like `https://your-app.railway.app`)
- Handle HTTPS automatically

### Option 2: Render (Free tier available)
**Great for static sites and Node.js apps**

1. **Sign up at [Render.com](https://render.com)**
2. **Create a new Web Service**
3. **Connect your GitHub repository**
4. **Configure:**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node
5. **Deploy!**

### Option 3: Heroku (Popular choice)
**Free tier discontinued, but reliable**

1. **Install Heroku CLI**
2. **Login:** `heroku login`
3. **Create app:** `heroku create your-app-name`
4. **Deploy:** `git push heroku main`
5. **Open:** `heroku open`

### Option 4: Vercel (Great for frontend + serverless)
**Free tier available, excellent performance**

1. **Sign up at [Vercel.com](https://vercel.com)**
2. **Import your GitHub repository**
3. **Configure as Node.js project**
4. **Deploy!**

## 🖥️ VPS/Cloud Server Deployment

### Using DigitalOcean, AWS, Linode, etc.

1. **Create a server** (Ubuntu 20.04+ recommended)
2. **SSH into your server**
3. **Install Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```
4. **Install PM2 (process manager):**
   ```bash
   sudo npm install -g pm2
   ```
5. **Clone your repository:**
   ```bash
   git clone https://github.com/yourusername/photo-voting-app.git
   cd photo-voting-app
   ```
6. **Install dependencies:**
   ```bash
   npm install
   ```
7. **Start with PM2:**
   ```bash
   pm2 start server.js --name "photo-voting"
   pm2 save
   pm2 startup
   ```

### Configure Nginx (Reverse Proxy)
```bash
sudo apt install nginx
sudo nano /etc/nginx/sites-available/photo-voting
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/photo-voting /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 🔒 SSL/HTTPS Setup

### Using Let's Encrypt (Free SSL)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## 📱 Mobile Access

Once deployed, your app will be accessible via:
- **Desktop:** `https://your-domain.com`
- **Mobile:** Same URL - the app is fully responsive
- **Camera:** Works on mobile browsers with HTTPS

## 🗂️ File Storage Considerations

### Current Setup (Local Storage)
- Photos are stored in the `uploads/` folder
- **Problem:** Files are lost when server restarts (on some platforms)
- **Solution:** Use cloud storage (see below)

### Cloud Storage Options

#### Option A: AWS S3
1. **Create S3 bucket**
2. **Install AWS SDK:** `npm install aws-sdk`
3. **Update server.js** to use S3 instead of local storage

#### Option B: Cloudinary (Image hosting)
1. **Sign up at [Cloudinary.com](https://cloudinary.com)**
2. **Install:** `npm install cloudinary`
3. **Update upload logic** to use Cloudinary

#### Option C: Google Cloud Storage
1. **Set up Google Cloud project**
2. **Install:** `npm install @google-cloud/storage`
3. **Configure storage** in your app

## 🔧 Environment Variables

Create a `.env` file for production:
```env
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://your-domain.com
```

## 📊 Monitoring & Maintenance

### Using PM2 (if on VPS)
```bash
pm2 status          # Check app status
pm2 logs            # View logs
pm2 restart all     # Restart app
pm2 monit           # Monitor resources
```

### Health Check
Add this to your server.js:
```javascript
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
```

## 🚨 Troubleshooting

### Common Issues:

1. **App won't start:**
   - Check Node.js version: `node --version`
   - Check dependencies: `npm install`
   - Check logs: `pm2 logs` or platform logs

2. **Photos not uploading:**
   - Check file permissions on uploads folder
   - Verify file size limits
   - Check CORS settings

3. **Real-time not working:**
   - Ensure WebSocket connections are allowed
   - Check firewall settings
   - Verify Socket.io is properly configured

4. **Mobile camera not working:**
   - Must use HTTPS in production
   - Check browser permissions
   - Test on different devices

## 💰 Cost Comparison

| Platform | Free Tier | Paid Plans | Best For |
|----------|-----------|------------|----------|
| Railway | 500 hours/month | $5/month | Quick deployment |
| Render | 750 hours/month | $7/month | Full-stack apps |
| Vercel | 100GB bandwidth | $20/month | Performance |
| Heroku | None | $7/month | Enterprise |
| VPS | None | $5-20/month | Full control |

## 🎯 Recommended Deployment Path

**For beginners:** Use Railway or Render
**For production:** Use VPS with PM2 + Nginx
**For scalability:** Use AWS/GCP with load balancers

Choose based on your needs and technical comfort level!
