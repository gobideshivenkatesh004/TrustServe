# MongoDB Setup for TrustServe

This guide will help you set up MongoDB for the TrustServe application.

## Prerequisites

1. **Node.js** (v16 or higher)
2. **MongoDB** (local installation or MongoDB Atlas)

## Setup Options

### Option 1: Local MongoDB Installation

1. **Install MongoDB Community Server**
   - Download from: https://www.mongodb.com/try/download/community
   - Follow installation instructions for your OS
   - Start MongoDB service

2. **Verify Installation**
   ```bash
   mongod --version
   mongo --version
   ```

### Option 2: MongoDB Atlas (Cloud)

1. **Create MongoDB Atlas Account**
   - Go to: https://www.mongodb.com/atlas
   - Sign up for a free account

2. **Create a Cluster**
   - Create a new cluster (free tier available)
   - Note down your connection string

## Environment Configuration

1. **Create Environment File**
   ```bash
   # Create .env file in project root
   touch .env
   ```

2. **Add Environment Variables**
   ```env
   # MongoDB Configuration
   MONGODB_URI=mongodb://localhost:27017/trustserve
   # For MongoDB Atlas, use: mongodb+srv://username:password@cluster.mongodb.net/trustserve

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=7d

   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # CORS Configuration
   CORS_ORIGIN=http://localhost:5173
   ```

## Installation & Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start MongoDB** (if using local installation)
   ```bash
   # On Windows
   net start MongoDB

   # On macOS/Linux
   sudo systemctl start mongod
   ```

3. **Seed the Database**
   ```bash
   npm run seed
   ```

4. **Start the Application**
   ```bash
   # Start both frontend and backend
   npm run dev

   # Or start individually
   npm run client  # Frontend only
   npm run server  # Backend only
   ```

## Database Schema

### Collections Created:

1. **users** - Customer, technician, and admin accounts
2. **bookings** - Service bookings with tracking updates
3. **feedback** - Customer reviews and ratings
4. **services** - Available service types

### Sample Data:

The seed script creates:
- 3 demo users (customer, technician, admin)
- 6 service types
- Sample bookings with tracking history

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/my-bookings` - Get user's bookings
- `GET /api/bookings/technician-bookings` - Get technician's bookings
- `PUT /api/bookings/:id/status` - Update booking status
- `PUT /api/bookings/:id/accept` - Accept booking (technician)

### Users
- `GET /api/users/technicians` - Get verified technicians
- `PUT /api/users/:id/verify` - Verify technician (admin)

### Feedback
- `POST /api/feedback` - Create feedback
- `GET /api/feedback/booking/:id` - Get feedback for booking

### Services
- `GET /api/services` - Get all services

## Troubleshooting

### Common Issues:

1. **MongoDB Connection Error**
   - Check if MongoDB is running
   - Verify connection string in .env
   - Check firewall settings

2. **Port Already in Use**
   - Change PORT in .env file
   - Kill existing processes on port 5000

3. **CORS Issues**
   - Update CORS_ORIGIN in .env
   - Check frontend URL

### Logs:
- Backend logs: Console output
- MongoDB logs: Check MongoDB log files
- Frontend logs: Browser console

## Production Deployment

1. **Environment Variables**
   - Use strong JWT_SECRET
   - Set NODE_ENV=production
   - Use MongoDB Atlas for production

2. **Security**
   - Enable MongoDB authentication
   - Use HTTPS
   - Validate all inputs

3. **Monitoring**
   - Set up MongoDB monitoring
   - Add error tracking
   - Monitor API performance

## Demo Credentials

Demo users are optional and not hardcoded. To create demo users locally, set:

```
CREATE_DEMO_DATA=true
# Optional overrides
ADMIN_EMAIL=admin@local.test
ADMIN_PASSWORD=your_admin_password
CUSTOMER_EMAIL=customer@local.test
CUSTOMER_PASSWORD=your_customer_password
```

Then run `npm run seed`.

## Support

For issues or questions:
1. Check MongoDB documentation
2. Review API logs
3. Verify environment configuration
