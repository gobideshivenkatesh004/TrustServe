# Razorpay Configuration Guide

## Environment Variables Setup

Create a `.env` file in the project root with the following variables:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority&appName=Cluster0

# JWT Secret (generate a strong random string)
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random

# CORS Origins (comma-separated)
CORS_ORIGIN=http://localhost:5173,http://localhost:5174,http://localhost:5175

# Razorpay Backend Keys (get from https://dashboard.razorpay.com/)
RAZORPAY_KEY_ID=rzp_test_your_key_id_here
RAZORPAY_KEY_SECRET=your_secret_key_here

# Razorpay Frontend Key (same as RAZORPAY_KEY_ID)
VITE_RAZORPAY_KEY_ID=rzp_test_your_key_id_here
```

## Getting Razorpay Keys

1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Sign up or login to your account
3. Navigate to **Settings** → **API Keys**
4. Generate **Test Keys** for development
5. Copy the **Key ID** and **Key Secret**
6. Update your `.env` file with these values

## Security Notes

- Never commit `.env` file to version control
- Use different keys for development and production
- Keep your secret keys secure and private
- The frontend key (`VITE_RAZORPAY_KEY_ID`) is safe to expose in client-side code

## Current Configuration

The application is now configured to:
- ✅ Require environment variables (no hardcoded keys)
- ✅ Exit gracefully if keys are missing
- ✅ Use centralized configuration
- ✅ Support both development and production environments
