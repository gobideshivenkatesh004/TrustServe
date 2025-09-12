import express from 'express';
import Feedback from '../models/Feedback';
import Booking from '../models/Booking';
import User from '../models/User';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Create feedback
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      bookingId,
      technicianId,
      rating,
      review,
      images,
      videos
    } = req.body;

    // Check if booking exists and belongs to customer
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.customerId.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to review this booking' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Can only review completed bookings' });
    }

    // Check if feedback already exists
    const existingFeedback = await Feedback.findOne({ bookingId });
    if (existingFeedback) {
      return res.status(400).json({ message: 'Feedback already exists for this booking' });
    }

    const feedback = new Feedback({
      bookingId,
      customerId: req.userId,
      technicianId,
      rating,
      review,
      images,
      videos
    });

    await feedback.save();

    // Update technician rating
    await updateTechnicianRating(technicianId);

    res.status(201).json({
      message: 'Feedback submitted successfully',
      feedback
    });
  } catch (error) {
    console.error('Create feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get feedback for booking
router.get('/booking/:bookingId', authenticateToken, async (req, res) => {
  try {
    const feedback = await Feedback.findOne({ bookingId: req.params.bookingId })
      .populate('customerId', 'name')
      .populate('technicianId', 'name');

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    res.json(feedback);
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all feedback (admin)
router.get('/all', authenticateToken, async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .populate('bookingId', 'serviceType date')
      .populate('customerId', 'name email')
      .populate('technicianId', 'name email')
      .sort({ createdAt: -1 });

    res.json(feedback);
  } catch (error) {
    console.error('Get all feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to update technician rating
async function updateTechnicianRating(technicianId: string) {
  try {
    const feedbacks = await Feedback.find({ technicianId });
    
    if (feedbacks.length === 0) return;

    const totalRating = feedbacks.reduce((sum, feedback) => sum + feedback.rating, 0);
    const averageRating = totalRating / feedbacks.length;

    await User.findByIdAndUpdate(technicianId, { rating: averageRating });
  } catch (error) {
    console.error('Update technician rating error:', error);
  }
}

export default router;
