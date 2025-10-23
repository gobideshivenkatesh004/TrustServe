# 🚀 Deployment Troubleshooting Guide

## MongoDB Atlas Connection Issues

### ❌ **Error: "Could not connect to any servers in your MongoDB Atlas cluster"**

This error occurs when Render's IP addresses are not whitelisted in MongoDB Atlas.

### ✅ **Solution Steps:**

#### **1. Update MongoDB Atlas Network Access**

1. **Go to MongoDB Atlas Console**
   - Visit: https://cloud.mongodb.com/
   - Sign in to your account
   - Select your project and cluster

2. **Navigate to Network Access**
   - Click "Network Access" in the left sidebar
   - Click "Add IP Address"

3. **Add IP Addresses**
   - **Option A (Recommended for development):**
     - Click "Allow Access from Anywhere"
     - This adds `0.0.0.0/0` (allows all IPs)
     - Click "Confirm"
   
   - **Option B (More secure):**
     - Add specific IP ranges:
       ```
       0.0.0.0/0
       ```
     - Or Render's specific IPs (check Render docs for current IPs)

#### **2. Verify Database User Permissions**

1. **Go to Database Access**
   - Click "Database Access" in MongoDB Atlas
   - Find your user: `gobideshivenkatesh004_db_user`

2. **Check User Permissions**
   - **Database User Privileges**: `Read and write to any database`
   - **Authentication Database**: `admin`
   - If not correct, click "Edit" and update

#### **3. Verify Connection String**

Make sure your Render environment variable is set correctly:

```bash
MONGODB_URI=mongodb+srv://gobideshivenkatesh004_db_user:IBM2025@cluster0.orvycpp.mongodb.net/trustserve?retryWrites=true&w=majority&appName=Cluster0
```

#### **4. Test Connection**

After updating the whitelist:
1. Wait 2-3 minutes for changes to propagate
2. Redeploy your Render service
3. Check the logs for successful connection

### 🔍 **Common Issues & Solutions**

#### **Issue: Still getting connection errors**
- **Solution**: Wait 5-10 minutes for IP whitelist changes to propagate
- **Solution**: Double-check the connection string format
- **Solution**: Verify username/password are correct

#### **Issue: Authentication failed**
- **Solution**: Check database user permissions
- **Solution**: Verify password is correct
- **Solution**: Ensure authentication database is set to `admin`

#### **Issue: Timeout errors**
- **Solution**: Check if cluster is paused (Atlas free tier pauses after inactivity)
- **Solution**: Resume cluster if paused
- **Solution**: Upgrade to paid tier for always-on cluster

### 🛠️ **Alternative Solutions**

#### **Option 1: Use MongoDB Atlas Data API**
- More secure than IP whitelisting
- Requires API key instead of connection string
- Good for serverless deployments

#### **Option 2: Use MongoDB Atlas M0+ Cluster**
- Always-on cluster (no pausing)
- Better for production deployments
- More reliable connection

### 📞 **Need Help?**

If you're still having issues:
1. Check MongoDB Atlas status page
2. Verify Render service logs
3. Test connection string locally
4. Contact MongoDB Atlas support

### ✅ **Success Indicators**

You'll know it's working when you see:
```
MongoDB Connected: cluster0-shard-00-00.orvycpp.mongodb.net
Server running on port 5000
Health check: http://localhost:5000/api/health
```

Instead of:
```
Database connection error
Message: Could not connect to any servers...
```
