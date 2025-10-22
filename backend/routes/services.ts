import express from 'express';
import Service from '../models/Service';
import Payment from '../models/Payment';

const router = express.Router();

// Get all services
router.get('/', async (req, res) => {
  try {
    const services = await Service.find({ isActive: true }).sort({ name: 1 });
    res.json(services);
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create service (admin)
router.post('/', async (req, res) => {
  try {
    const { name, icon, description, basePrice } = req.body;

    const service = new Service({
      name,
      icon,
      description,
      basePrice
    });

    await service.save();

    res.status(201).json({
      message: 'Service created successfully',
      service
    });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update service (admin)
router.put('/:id', async (req, res) => {
  try {
    const { name, icon, description, basePrice, isActive } = req.body;

    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { name, icon, description, basePrice, isActive },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json({
      message: 'Service updated successfully',
      service
    });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
 
