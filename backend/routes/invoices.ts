import express from 'express';
import Invoice from '../models/Invoice';
import Booking from '../models/Booking';
import { authenticateToken, requireRole } from '../middleware/auth';

interface AuthRequest extends express.Request {
  userId?: string;
  userRole?: string;
}

const router = express.Router();

// Get all invoices (admin only)
router.get('/all', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .sort({ createdAt: -1 });
    
    res.json(invoices);
  } catch (err: any) {
    console.error('Get all invoices error:', err);
    res.status(500).json({ error: err?.message || 'Failed to fetch invoices' });
  }
});

// Get invoice for a specific booking
router.get('/booking/:bookingId', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { bookingId } = req.params;
    console.log('Fetching invoice for booking:', bookingId);
    
    // First check if the booking exists
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Check if user has access to this booking
    if (req.userRole === 'customer' && booking.customerId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Look for existing invoice
    const invoice = await Invoice.findOne({ bookingId });
    
    if (!invoice) {
      return res.status(404).json({ error: 'No invoice found for this booking' });
    }
    
    res.json(invoice);
  } catch (err: any) {
    console.error('Get invoice error:', err);
    res.status(500).json({ error: err?.message || 'Failed to fetch invoice' });
  }
});

// Create or update invoice
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { bookingId, items, subtotal, platformFee, tax, total, currency } = req.body;
    console.log('Creating/updating invoice for booking:', bookingId);
    
    // Check if user is technician or admin
    if (req.userRole !== 'technician' && req.userRole !== 'admin') {
      return res.status(403).json({ error: 'Only technicians can create invoices' });
    }
    
    // Check if booking exists
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Create or update invoice
    const invoiceData = {
      bookingId,
      items,
      subtotal,
      platformFee,
      tax,
      total,
      currency: currency || 'INR',
      paid: false
    };
    
    const invoice = await Invoice.findOneAndUpdate(
      { bookingId },
      invoiceData,
      { upsert: true, new: true }
    );
    
    // Update booking with invoice reference
    await Booking.findByIdAndUpdate(bookingId, { 
      invoice: invoice._id,
      status: 'completed' 
    });
    
    res.json(invoice);
  } catch (err: any) {
    console.error('Create invoice error:', err);
    res.status(500).json({ error: err?.message || 'Failed to create invoice' });
  }
});

// Mark invoice as paid
router.patch('/:invoiceId/paid', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { invoiceId } = req.params;
    const { paymentMethod = 'cash' } = req.body;
    
    console.log('Marking invoice as paid:', invoiceId);
    
    const invoice = await Invoice.findByIdAndUpdate(
      invoiceId,
      { 
        paid: true,
        paidAt: new Date(),
        paymentMethod
      },
      { new: true }
    );
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    res.json(invoice);
  } catch (err: any) {
    console.error('Mark invoice paid error:', err);
    res.status(500).json({ error: err?.message || 'Failed to mark invoice as paid' });
  }
});

export default router;
