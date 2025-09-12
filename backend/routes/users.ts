import express from 'express';
import User from '../models/User';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = express.Router();

// Get all users (admin)
router.get('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { role } = req.query;
    
    let query: any = {};
    if (role) {
      query.role = role;
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get technicians
router.get('/technicians', async (req, res) => {
  try {
    const technicians = await User.find({ 
      role: 'technician',
      verified: true 
    }).select('-password').sort({ rating: -1 });

    res.json(technicians);
  } catch (error) {
    console.error('Get technicians error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update technician verification
router.put('/:id/verify', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { verified } = req.body;
    const userId = req.params.id;

    const user = await User.findByIdAndUpdate(
      userId,
      { verified },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: `User ${verified ? 'verified' : 'unverified'} successfully`,
      user
    });
  } catch (error) {
    console.error('Update verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user rating
router.put('/:id/rating', authenticateToken, async (req, res) => {
  try {
    const { rating } = req.body;
    const userId = req.params.id;

    if (rating < 0 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 0 and 5' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { rating },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'Rating updated successfully',
      user
    });
  } catch (error) {
    console.error('Update rating error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check permissions
    const isOwnProfile = user._id.toString() === req.userId;
    const isAdmin = req.userRole === 'admin';

    if (!isOwnProfile && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this user' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
