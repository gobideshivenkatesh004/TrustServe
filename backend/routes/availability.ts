import express from 'express';
import Availability from '../models/Availability';
import Booking from '../models/Booking';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = express.Router();

// Get technician availability
router.get('/technician/:technicianId', async (req, res) => {
  try {
    const { technicianId } = req.params;
    const { startDate, endDate } = req.query;

    let query: any = { technicianId };
    
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const availability = await Availability.find(query).sort({ date: 1 });
    res.json(availability);
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get my availability (technician)
router.get('/my-availability', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query: any = { technicianId: req.userId };
    
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const availability = await Availability.find(query).sort({ date: 1 });
    res.json(availability);
  } catch (error) {
    console.error('Get my availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Set availability (technician)
router.post('/set-availability', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const { date, timeSlots, isAvailable, notes } = req.body;

    if (!date || !timeSlots || !Array.isArray(timeSlots)) {
      return res.status(400).json({ message: 'Invalid availability data' });
    }

    // Validate time slots
    for (const slot of timeSlots) {
      if (!slot.startTime || !slot.endTime) {
        return res.status(400).json({ message: 'Invalid time slot format' });
      }
    }

    const availability = await Availability.findOneAndUpdate(
      { technicianId: req.userId, date },
      {
        technicianId: req.userId,
        date,
        timeSlots,
        isAvailable: isAvailable !== false,
        notes
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({
      message: 'Availability set successfully',
      availability
    });
  } catch (error) {
    console.error('Set availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update availability (technician)
router.put('/:id', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const { timeSlots, isAvailable, notes } = req.body;
    const availabilityId = req.params.id;

    const availability = await Availability.findOneAndUpdate(
      { _id: availabilityId, technicianId: req.userId },
      {
        timeSlots,
        isAvailable: isAvailable !== false,
        notes
      },
      { new: true, runValidators: true }
    );

    if (!availability) {
      return res.status(404).json({ message: 'Availability not found' });
    }

    res.json({
      message: 'Availability updated successfully',
      availability
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete availability (technician)
router.delete('/:id', authenticateToken, requireRole(['technician']), async (req, res) => {
  try {
    const availabilityId = req.params.id;

    const availability = await Availability.findOneAndDelete({
      _id: availabilityId,
      technicianId: req.userId
    });

    if (!availability) {
      return res.status(404).json({ message: 'Availability not found' });
    }

    res.json({
      message: 'Availability deleted successfully'
    });
  } catch (error) {
    console.error('Delete availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get available technicians for a service and date
router.get('/available-technicians', async (req, res) => {
  try {
    const { serviceType, date, timeSlot } = req.query;

    if (!serviceType || !date) {
      return res.status(400).json({ message: 'Service type and date are required' });
    }

    // Find technicians with the required skill
    const User = require('../models/User').default;
    const technicians = await User.find({
      role: 'technician',
      verified: true,
      skills: serviceType
    }).select('name email phone rating skills');

    // Filter by availability
    const availableTechnicians = [];
    for (const technician of technicians) {
      const availability = await Availability.findOne({
        technicianId: technician._id,
        date,
        isAvailable: true
      });

      if (availability) {
        // Check if the requested time slot is available
        if (!timeSlot) {
          availableTechnicians.push(technician);
        } else {
          const slotAvailable = availability.timeSlots.some(slot => 
            !slot.isBooked && 
            slot.startTime <= timeSlot && 
            slot.endTime > timeSlot
          );
          if (slotAvailable) {
            availableTechnicians.push(technician);
          }
        }
      }
    }

    res.json(availableTechnicians);
  } catch (error) {
    console.error('Get available technicians error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
