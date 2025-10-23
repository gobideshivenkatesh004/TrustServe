import express from 'express';
import Booking, { IBooking } from '../models/Booking';
import User from '../models/User';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = express.Router();

// Create booking
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      serviceType,
      date,
      time,
      customerAddress,
      notes,
      price
    } = req.body;

    // Get customer details
    const customer = await User.findById(req.userId);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const booking = new Booking({
      customerId: req.userId,
      serviceType,
      date,
      time,
      status: 'pending',
      customerName: customer.name,
      customerPhone: customer.phone || '',
      customerAddress,
      notes,
      price
    });

    await booking.save();
    await booking.populate('customerId', 'name email phone');

    res.status(201).json({
      message: 'Booking created successfully',
      booking
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's bookings
router.get('/my-bookings', authenticateToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ customerId: req.userId })
      .populate('technicianId', 'name email phone rating skills')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get technician's bookings
router.get('/technician-bookings', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const { status } = req.query;
    
    let query: any = {};
    
    if (status === 'available') {
      // Available jobs for technician's skills
      const technician = await User.findById(req.userId);
      if (technician && technician.skills) {
        query = {
          status: 'pending',
          serviceType: { $in: technician.skills }
        };
      }
    } else if (status) {
      query = { technicianId: req.userId, status };
    } else {
      query = { technicianId: req.userId };
    }

    const bookings = await Booking.find(query)
      .populate('customerId', 'name email phone address')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get technician bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all bookings (admin)
router.get('/all', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('customerId', 'name email phone')
      .populate('technicianId', 'name email phone rating')
      .populate('invoice')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update booking status
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status, message, location } = req.body;
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check permissions
    const isCustomer = booking.customerId.toString() === req.userId;
    const isTechnician = booking.technicianId?.toString() === req.userId;
    const isAdmin = req.userRole === 'admin';

    if (!isCustomer && !isTechnician && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    // Update status
    booking.status = status;
    
    // Add tracking update
    booking.trackingUpdates.push({
      status,
      message: message || `Status updated to ${status}`,
      timestamp: new Date(),
      location,
      updatedBy: req.userRole || 'system'
    });

    await booking.save();

    res.json({
      message: 'Booking status updated successfully',
      booking
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept booking (technician)
router.put('/:id/accept', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ message: 'Booking is no longer available' });
    }

    // Check if technician has required skills
    const technician = await User.findById(req.userId);
    if (!technician || !technician.skills?.includes(booking.serviceType)) {
      return res.status(400).json({ message: 'You do not have the required skills for this service' });
    }

    booking.technicianId = req.userId;
    booking.status = 'confirmed';
    
    booking.trackingUpdates.push({
      status: 'confirmed',
      message: 'Technician accepted the job',
      timestamp: new Date(),
      updatedBy: 'technician'
    });

    await booking.save();

    res.json({
      message: 'Booking accepted successfully',
      booking
    });
  } catch (error) {
    console.error('Accept booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get booking by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customerId', 'name email phone address')
      .populate('technicianId', 'name email phone rating skills');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check permissions
    const isCustomer = booking.customerId._id.toString() === req.userId;
    const isTechnician = booking.technicianId?._id.toString() === req.userId;
    const isAdmin = req.userRole === 'admin';

    if (!isCustomer && !isTechnician && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this booking' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
