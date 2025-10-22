# Render Deployment Guide

## Backend Deployment (API Server)

### Render Service Configuration:
- **Language**: Node
- **Branch**: main
- **Root Directory**: backend
- **Build Command**: npm install
- **Start Command**: npm start

### Alternative Render Configuration (if tsx issues persist):
- **Build Command**: npm install && npm run build
- **Start Command**: npm run start:prod

### Environment Variables:
Set these in your Render dashboard:

```
MONGODB_URI=mongodb+srv://your-mongodb-connection-string
RAZORPAY_KEY_ID=your-razorpay-key-id
RAZORPAY_KEY_SECRET=your-razorpay-key-secret
NODE_ENV=production
PORT=10000
CORS_ORIGIN=https://your-frontend-app.onrender.com,https://your-frontend-app.vercel.app
```

### Backend Package.json Scripts:
- `npm start` - Starts the server with tsx (for development)
- `npm run build` - Compiles TypeScript to JavaScript
- `npm run start:prod` - Starts compiled JavaScript (for production)

## Frontend Deployment (React App)

### Render Service Configuration:
- **Language**: Node
- **Branch**: main
- **Root Directory**: (leave empty)
- **Build Command**: npm install && npm run build:client
- **Start Command**: npm run preview

### Environment Variables:
```
VITE_API_BASE_URL=https://your-backend-app.onrender.com/api
VITE_RAZORPAY_KEY_ID=your-razorpay-key-id
```

## Deployment Steps:

1. **Deploy Backend First**:
   - Create a new Web Service on Render
   - Connect your GitHub repository
   - Set root directory to `backend`
   - Configure environment variables
   - Deploy

2. **Deploy Frontend**:
   - Create a new Static Site on Render
   - Connect your GitHub repository
   - Set build command to `npm install && npm run build:client`
   - Set publish directory to `dist`
   - Configure environment variables with backend URL
   - Deploy

3. **Update CORS**:
   - After frontend deployment, update backend CORS_ORIGIN environment variable with the frontend URL

## CORS Configuration:
The backend now supports:
- Local development (localhost:5173, etc.)
- Render deployments (*.onrender.com)
- Vercel deployments (*.vercel.app)
- Netlify deployments (*.netlify.app)
- Custom domains via CORS_ORIGIN environment variable

## File Structure:
```
project/
├── backend/
│   ├── package.json (for Render deployment)
│   ├── tsconfig.json
│   ├── server.ts
│   └── ...
├── src/ (frontend)
├── package.json (main project)
└── ...
```
