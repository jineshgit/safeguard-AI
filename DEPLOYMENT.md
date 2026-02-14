# 🚀 Deployment Guide

Complete guide for deploying the AI Agent Evaluator to production.

---

## Prerequisites

- Node.js 18+
- npm or yarn
- (Optional) Docker & Docker Compose
- (Optional) Cloud platform account

---

## 🐳 Docker Deployment (Recommended)

### Local Docker Setup

```bash
# 1. Clone repository
git clone <your-repo>
cd jinses

# 2. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env - add GEMINI_API_KEY

# 3. Start services
docker-compose up -d

# 4. Check health
curl http://localhost:3001/api/health

# 5. Create API key
docker-compose exec backend node scripts/create-api-key.js "Production Key"

# 6. Access application
# Frontend: http://localhost:8080
# Backend: http://localhost:3001
```

### Docker Commands

```bash
# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Stop services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Run migrations
docker-compose exec backend npm run migrate

# Access backend shell
docker-compose exec backend sh
```

---

## ☁️ Cloud Deployment

### Railway

**One-Click Deploy**:

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new)

**Manual Deployment**:

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Initialize project
railway init

# 4. Set environment variables
railway variables set GEMINI_API_KEY=your_key_here
railway variables set NODE_ENV=production

# 5. Deploy
railway up

# 6. Get URL
railway open
```

**Post-Deployment**:
```bash
# Run migrations
railway run npm run migrate

# Create API key
railway run node scripts/create-api-key.js "Production Key"
```

---

### Render

**Setup**:

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure:

**Backend Service**:
- **Name**: `ai-evaluator-backend`
- **Environment**: `Node`
- **Region**: Choose closest to users
- **Branch**: `main`
- **Root Directory**: `backend`
- **Build Command**: `npm install && npm run migrate`
- **Start Command**: `npm start`
- **Instance Type**: Free or Starter

**Environment Variables**:
```
GEMINI_API_KEY=your_key_here
NODE_ENV=production
PORT=3001
```

**Frontend Service** (Static Site):
- **Name**: `ai-evaluator-frontend`
- **Environment**: `Static Site`
- **Build Command**: (leave empty)
- **Publish Directory**: `.`

**Deploy**: Click "Create Web Service"

**Post-Deployment**:
Access shell and run:
```bash
node scripts/create-api-key.js "Production Key"
```

---

### Heroku

```bash
# 1. Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# 2. Login
heroku login

# 3. Create app
heroku create your-app-name

# 4. Add buildpack
heroku buildpacks:set heroku/nodejs

# 5. Set environment variables
heroku config:set GEMINI_API_KEY=your_key_here
heroku config:set NODE_ENV=production

# 6. Deploy
git push heroku main

# 7. Run migrations
heroku run npm run migrate

# 8. Create API key
heroku run node scripts/create-api-key.js "Production Key"

# 9. Open app
heroku open
```

**Scale**:
```bash
# Check dynos
heroku ps

# Scale up
heroku ps:scale web=2

# View logs
heroku logs --tail
```

---

### AWS EC2

**Launch Instance**:

1. Launch Ubuntu 22.04 LTS instance
2. Security Group: Open ports 22 (SSH), 80 (HTTP), 443 (HTTPS)
3. Create/download key pair

**Setup**:

```bash
# 1. SSH into instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# 2. Update system
sudo apt update && sudo apt upgrade -y

# 3. Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# 4. Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 5. Clone repository
git clone <your-repo>
cd jinses

# 6. Configure environment
nano backend/.env
# Add GEMINI_API_KEY

# 7. Start services
sudo docker-compose up -d

# 8. Setup Nginx (optional, for custom domain)
sudo apt install nginx -y
```

**Nginx Configuration** (`/etc/nginx/sites-available/evaluator`):

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Host $host;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/evaluator /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# SSL with Let's Encrypt
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

---

### DigitalOcean

**Using App Platform**:

1. Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
2. Click "Create App"
3. Connect GitHub repository
4. Configure:
   - **Resource Type**: Web Service
   - **Environment**: Node.js
   - **Build Command**: `cd backend && npm install && npm run migrate`
   - **Run Command**: `cd backend && npm start`
5. Add environment variable: `GEMINI_API_KEY`
6. Deploy

**Using Droplet**:

Same as AWS EC2 instructions above, but use DigitalOcean's one-click Docker droplet for faster setup.

---

## 🔒 Security Checklist

### Before Production Deployment

- [ ] Change `SECRET_KEY` in `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS (SSL certificate)
- [ ] Update CORS configuration for your domain
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Review API key permissions
- [ ] Enable logging and monitoring
- [ ] Set up error tracking (Sentry optional)
- [ ] Create admin API keys separately
- [ ] Document API keys securely (password manager)

---

## 📊 Post-Deployment

### Health Checks

```bash
# Check API
curl https://your-domain.com/api/health

# Expected response
{"status":"ok","timestamp":"2024-..."}
```

### Monitoring

Add to `backend/server.js`:

```javascript
// Basic metrics endpoint
app.get('/metrics', async (req, res) => {
    const stats = await APIKeyService.getStatistics();
    res.json({
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        api_keys: stats
    });
});
```

### Database Backups

```bash
# Manual backup
cp backend/evaluations.db backups/evaluations-$(date +%Y%m%d).db

# Automated backup (cron)
# Add to crontab: 0 2 * * * /path/to/backup-script.sh
```

### Log Rotation

```bash
# Install logrotate configuration
sudo nano /etc/logrotate.d/evaluator
```

```
/var/log/evaluator/*.log {
    daily
    rotate 7
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
}
```

---

## 🔧 Troubleshooting

### Port Already in Use

```bash
# Find process on port 3001
lsof -i :3001  # Mac/Linux
netstat -ano | findstr :3001  # Windows

# Kill process
kill -9 <PID>  # Mac/Linux
taskkill /PID <PID> /F  # Windows
```

### Database Locked

```bash
# Stop all services
docker-compose down

# Remove lock
rm backend/evaluations.db-shm backend/evaluations.db-wal

# Restart
docker-compose up -d
```

### Migration Failures

```bash
# Rollback and retry
npm run migrate:rollback
npm run migrate
```

### Out of Memory

Increase Node.js memory:

```bash
# In package.json scripts
"start": "node --max-old-space-size=2048 server.js"
```

---

## 📈 Scaling

### Horizontal Scaling

1. Use PostgreSQL instead of SQLite
2. Add Redis for session storage
3. Deploy multiple backend instances
4. Use load balancer (Nginx, AWS ELB)

### Performance Optimization

```javascript
// Add compression
npm install compression
const compression = require('compression');
app.use(compression());

// Add caching
npm install node-cache
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
```

---

## 🎯 Production Checklist

- [ ] Application deployed and accessible
- [ ] HTTPS enabled
- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] API keys created and documented
- [ ] Health checks passing
- [ ] Logs configured
- [ ] Backups scheduled
- [ ] Monitoring setup
- [ ] Error tracking enabled
- [ ] Documentation updated
- [ ] Team notified

---

## 📞 Support

Issues? Check:
1. Application logs
2. Database connection
3. Environment variables
4. Network/firewall settings
5. GitHub Issues for similar problems

---

**🎉 Deployment complete! Your AI Agent Evaluator is production-ready.**
