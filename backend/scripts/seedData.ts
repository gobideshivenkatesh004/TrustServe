import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Service from '../models/Service';
import Booking from '../models/Booking';
import Feedback from '../models/Feedback';
import Payment from '../models/Payment';

dotenv.config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/trustserve');
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Service.deleteMany({});
    await Booking.deleteMany({});
    await Feedback.deleteMany({});
    await Payment.deleteMany({});
    console.log('Cleared existing data');

    // Create services
    const services = [
      {
        name: 'Electrician',
        icon: '⚡',
        description: 'Electrical repairs, wiring, and installations',
        basePrice: 299
      },
      {
        name: 'Plumber',
        icon: '🔧',
        description: 'Plumbing repairs, pipe fixing, and water solutions',
        basePrice: 199
      },
      {
        name: 'Carpenter',
        icon: '🪚',
        description: 'Furniture repair, wood work, and installations',
        basePrice: 249
      },
      {
        name: 'House Cleaning',
        icon: '🧹',
        description: 'Professional house cleaning and maintenance',
        basePrice: 149
      },
      {
        name: 'Painter',
        icon: '🎨',
        description: 'Wall painting, touch-ups, and color consultations',
        basePrice: 199
      },
      {
        name: 'Appliance Repair',
        icon: '📱',
        description: 'AC, washing machine, refrigerator repairs',
        basePrice: 399
      }
    ];

    await Service.insertMany(services);
    console.log('Created services');

    // Create demo users
    const users = [
      {
        name: 'John Doe',
        email: 'customer@test.com',
        password: '123456',
        role: 'customer',
        phone: '9876543210',
        address: '123 Main St, City'
      },
      {
        name: 'Mike Smith',
        email: 'tech@test.com',
        password: '123456',
        role: 'technician',
        phone: '9876543211',
        skills: ['electrician', 'plumber'],
        rating: 4.5,
        verified: true
      },
      {
        name: 'Admin User',
        email: 'gobideshivenkatesh004@gmail.com',
        password: 'IBM@2025',
        role: 'admin'
      }
    ];

    const createdUsers = await User.insertMany(users);
    console.log('Created users');

    // Create sample bookings
    const customer = createdUsers.find(u => u.role === 'customer');
    const technician = createdUsers.find(u => u.role === 'technician');

    if (customer && technician) {
      const bookings = [
        {
          customerId: customer._id,
          technicianId: technician._id,
          serviceType: 'electrician',
          date: '2025-01-15',
          time: '14:00',
          status: 'completed',
          customerName: customer.name,
          customerPhone: customer.phone || '',
          customerAddress: customer.address || '',
          price: 299,
          notes: 'Need electrical repair for kitchen outlet',
          trackingUpdates: [
            {
              status: 'pending',
              message: 'Service request submitted',
              timestamp: new Date('2025-01-15T10:00:00Z'),
              updatedBy: 'system'
            },
            {
              status: 'confirmed',
              message: 'Technician accepted the job',
              timestamp: new Date('2025-01-15T10:30:00Z'),
              updatedBy: 'technician'
            },
            {
              status: 'in-progress',
              message: 'Technician started work',
              timestamp: new Date('2025-01-15T14:00:00Z'),
              updatedBy: 'technician'
            },
            {
              status: 'completed',
              message: 'Service completed successfully',
              timestamp: new Date('2025-01-15T16:00:00Z'),
              updatedBy: 'technician'
            }
          ]
        },
        {
          customerId: customer._id,
          technicianId: technician._id,
          serviceType: 'plumber',
          date: '2025-01-20',
          time: '10:00',
          status: 'in-progress',
          customerName: customer.name,
          customerPhone: customer.phone || '',
          customerAddress: customer.address || '',
          price: 199,
          notes: 'Leaking pipe in bathroom',
          trackingUpdates: [
            {
              status: 'pending',
              message: 'Service request submitted',
              timestamp: new Date('2025-01-20T08:00:00Z'),
              updatedBy: 'system'
            },
            {
              status: 'confirmed',
              message: 'Technician accepted the job',
              timestamp: new Date('2025-01-20T08:30:00Z'),
              updatedBy: 'technician'
            },
            {
              status: 'in-progress',
              message: 'Technician started work',
              timestamp: new Date('2025-01-20T10:00:00Z'),
              updatedBy: 'technician'
            }
          ]
        },
        {
          customerId: customer._id,
          serviceType: 'carpenter',
          date: '2025-01-25',
          time: '16:00',
          status: 'pending',
          customerName: customer.name,
          customerPhone: customer.phone || '',
          customerAddress: customer.address || '',
          price: 249,
          notes: 'Furniture assembly required',
          trackingUpdates: [
            {
              status: 'pending',
              message: 'Service request submitted',
              timestamp: new Date(),
              updatedBy: 'system'
            }
          ]
        }
      ];

      const createdBookings = await Booking.insertMany(bookings);
      console.log('Created sample bookings');

      // Create feedback for completed booking
      const completed = createdBookings.find(b => b.status === 'completed');
      if (completed && technician) {
        await Feedback.create({
          bookingId: completed._id,
          customerId: customer._id,
          technicianId: technician._id,
          rating: 5,
          review: 'Excellent service. Quick and professional!',
          images: [],
          videos: []
        });
        console.log('Created sample feedback');

        // Update technician rating
        await User.findByIdAndUpdate(technician._id, { rating: 4.8 });
      }

      // Create payment records
      for (const b of createdBookings) {
        await Payment.create({
          bookingId: b._id,
          customerId: customer._id,
          technicianId: b.technicianId,
          amount: b.price || 0,
          currency: 'INR',
          status: b.status === 'completed' ? 'paid' : 'pending',
          method: b.status === 'completed' ? 'card' : 'upi',
          transactionId: b.status === 'completed' ? `TXN-${Date.now()}-${b._id.toString().slice(-4)}` : undefined
        });
      }
      console.log('Created sample payments');
    }

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();
