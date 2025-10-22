import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/database';

// Import routes
import authRoutes from './routes/auth';
import bookingRoutes from './routes/bookings';
import userRoutes from './routes/users';
import feedbackRoutes from './routes/feedback';
import serviceRoutes from './routes/services';
import Payment from './models/Payment';
import Invoice from './models/Invoice';
import documentRoutes from './routes/documents';
import availabilityRoutes from './routes/availability';
import analyticsRoutes from './routes/analytics';
import paymentsRouter from './routes/payments';
import invoicesRouter from './routes/invoices';

// Environment variables are loaded via the top-level import above

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
const allowedOriginsEnv = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:5175,https://trustserve-frontend.onrender.com,https://trustserve.onrender.com';
const allowedOrigins = allowedOriginsEnv.split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) return callback(null, true);
    
    // Allow Render preview deployments (dynamic subdomains)
    if (origin && origin.includes('.onrender.com')) return callback(null, true);
    
    // Allow Vercel deployments
    if (origin && origin.includes('.vercel.app')) return callback(null, true);
    
    // Allow Netlify deployments
    if (origin && origin.includes('.netlify.app')) return callback(null, true);
    
    return callback(new Error('Not allowed by CORS'), false);
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/invoices', invoicesRouter);
// Minimal payment endpoint for recording paid invoices (used by analytics)
app.post('/api/payments/record', async (req, res) => {
  try {
    const { bookingId, customerId, technicianId, amount, currency = 'INR', method = 'card' } = req.body;
    console.log('Payment record request:', { bookingId, customerId, technicianId, amount, currency, method });
    
    if (!bookingId || !customerId || typeof amount !== 'number') {
      return res.status(400).json({ message: 'bookingId, customerId and numeric amount are required' });
    }
    
    // Convert string IDs to ObjectIds for MongoDB
    const mongoose = await import('mongoose');
    
    // Validate ObjectId format before creating
    const isValidObjectId = (id: string) => mongoose.Types.ObjectId.isValid(id);
    
    if (!isValidObjectId(bookingId)) {
      console.error('Invalid bookingId format:', bookingId);
      return res.status(400).json({ message: 'Invalid bookingId format' });
    }
    
    if (!isValidObjectId(customerId)) {
      console.error('Invalid customerId format:', customerId);
      return res.status(400).json({ message: 'Invalid customerId format' });
    }
    
    if (technicianId && !isValidObjectId(technicianId)) {
      console.error('Invalid technicianId format:', technicianId);
      return res.status(400).json({ message: 'Invalid technicianId format' });
    }
    
    const payment = await Payment.create({
      bookingId: new mongoose.Types.ObjectId(bookingId),
      customerId: new mongoose.Types.ObjectId(customerId),
      technicianId: technicianId ? new mongoose.Types.ObjectId(technicianId) : undefined,
      amount,
      currency,
      method,
      status: 'paid',
      transactionId: `TXN-${Date.now()}`
    });
    
    console.log('Payment created successfully:', payment._id);
    res.status(201).json({ message: 'Payment recorded', payment });
  } catch (e) {
    console.error('Create payment error:', e);
    console.error('Error details:', e.message);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
});

// Test endpoint to check if payments can be saved
app.get('/api/payments/test', async (req, res) => {
  try {
    const mongoose = await import('mongoose');
    const testPayment = await Payment.create({
      bookingId: new mongoose.Types.ObjectId(),
      customerId: new mongoose.Types.ObjectId(),
      amount: 100,
      currency: 'INR',
      method: 'card',
      status: 'paid',
      transactionId: `TEST-${Date.now()}`
    });
    res.json({ message: 'Payment test successful', payment: testPayment });
  } catch (error) {
    console.error('Payment test error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.use('/api/payments', paymentsRouter);

// Get payment by bookingId (latest)
app.get('/api/payments/booking/:bookingId', async (req, res) => {
  try {
    const bookingId = req.params.bookingId;
    const payment = await Payment.findOne({ bookingId, status: 'paid' }).sort({ createdAt: -1 });
    if (!payment) return res.status(404).json({ message: 'No payment found' });
    res.json(payment);
  } catch (e) {
    console.error('Get payment error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Invoice endpoints
app.post('/api/invoices', async (req, res) => {
  try {
    console.log('Invoice POST request received:', req.body);
    const { bookingId, items, subtotal, platformFee, tax, total, currency = 'INR' } = req.body;
    if (!bookingId || !items || typeof subtotal !== 'number' || typeof total !== 'number') {
      console.log('Invoice validation failed:', { bookingId, items, subtotal, total });
      return res.status(400).json({ message: 'bookingId, items, subtotal, and total are required' });
    }
    
    const invoice = await Invoice.findOneAndUpdate(
      { bookingId: bookingId },
      {
        bookingId: bookingId,
        items,
        subtotal,
        platformFee: platformFee || 49,
        tax: tax || 0,
        total,
        currency
      },
      { upsert: true, new: true }
    );
    
    console.log('Invoice saved successfully:', invoice);
    res.status(201).json({ message: 'Invoice saved', invoice });
  } catch (e) {
    console.error('Create/update invoice error:', e);
    console.error('Error details:', e.message);
    console.error('Error stack:', e.stack);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
});

app.get('/api/invoices/booking/:bookingId', async (req, res) => {
  try {
    const bookingId = req.params.bookingId;
    console.log('Invoice GET request for booking:', bookingId);
    const invoice = await Invoice.findOne({ bookingId });
    if (!invoice) {
      console.log('No invoice found for booking:', bookingId);
      return res.status(404).json({ message: 'No invoice found' });
    }
    console.log('Invoice found:', invoice);
    res.json(invoice);
  } catch (e) {
    console.error('Get invoice error:', e);
    console.error('Error details:', e.message);
    console.error('Error stack:', e.stack);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ message: 'TrustServe API is running', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler (Express 5 compatible)
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
