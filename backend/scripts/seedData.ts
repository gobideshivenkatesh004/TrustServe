import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Service from '../models/Service';
import Booking from '../models/Booking';
import Feedback from '../models/Feedback';
import Payment from '../models/Payment';
import Document from '../models/Document';
import Availability from '../models/Availability';

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI;

if (!MONGO_URI) {
  console.error('Missing MONGODB_URI. Please set it in your environment before running the seed script.');
  process.exit(1);
}

const seedData = async () => {
  try {
    // Connect
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Service.deleteMany({}),
      Booking.deleteMany({}),
      Feedback.deleteMany({}),
      Payment.deleteMany({}),
      Document.deleteMany({}),
      Availability.deleteMany({})
    ]);
    console.log('Cleared existing data');

    // Create services
    const services = [
      { name: 'Electrician', icon: '⚡', description: 'Electrical repairs, wiring, and installations', basePrice: 49 },
      { name: 'Plumber', icon: '🔧', description: 'Plumbing repairs, pipe fixing, and water solutions', basePrice: 49 },
      { name: 'Carpenter', icon: '🪚', description: 'Furniture repair, wood work, and installations', basePrice: 49 },
      { name: 'House Cleaning', icon: '🧹', description: 'Professional house cleaning and maintenance', basePrice: 49 },
      { name: 'Painter', icon: '🎨', description: 'Wall painting, touch-ups, and color consultations', basePrice: 49 },
      { name: 'Appliance Repair', icon: '📱', description: 'AC, washing machine, refrigerator repairs', basePrice: 49 }
    ];
    await Service.insertMany(services);
    console.log('Created services');

    const createDemo = (process.env.CREATE_DEMO_DATA || '').toLowerCase() === 'true';
    let createdUsers: any[] = [];
    if (createDemo) {
      // Create admin and customer with generated passwords (no hardcoded credentials)
      const crypto = await import('crypto');
      const adminPass = crypto.randomBytes(9).toString('base64');
      const customerPass = crypto.randomBytes(9).toString('base64');

      const usersData = [
        {
          name: 'Admin User',
          email: process.env.ADMIN_EMAIL || 'admin@local.test',
          password: process.env.ADMIN_PASSWORD || adminPass,
          role: 'admin'
        },
        {
          name: 'Test Customer',
          email: process.env.CUSTOMER_EMAIL || 'customer@local.test',
          password: process.env.CUSTOMER_PASSWORD || customerPass,
          role: 'customer',
          phone: '0000000000',
          address: 'N/A'
        }
      ];

      // Use create (not insertMany) so Mongoose save middleware runs (password hashing, etc.)
      createdUsers = await User.create(usersData);
      console.log('Created users');
      console.log('Admin login:', usersData[0].email, '/', usersData[0].password === adminPass ? '(generated)' : '(from env)');
      console.log('Customer login:', usersData[1].email, '/', usersData[1].password === customerPass ? '(generated)' : '(from env)');
    } else {
      console.log('CREATE_DEMO_DATA is not true; skipping demo user creation.');
    }

    // Create sample booking with invoice for testing
    if (createDemo && createdUsers.length) {
      const testCustomer = createdUsers.find(u => u.role === 'customer');
      const electricianService = await Service.findOne({ name: 'Electrician' });
      if (testCustomer && electricianService) {
        const sampleBooking = {
          customerId: testCustomer._id,
          serviceId: electricianService._id,
          date: new Date().toISOString().split('T')[0],
          time: '10:00',
          address: 'Demo Address',
          description: 'Fix electrical outlet',
          status: 'completed',
          price: 49,
          invoice: {
            items: [
              { description: 'Service Charge', quantity: 1, unitPrice: 0 },
              { description: 'Electrical outlet repair', quantity: 1, unitPrice: 200 }
            ],
            subtotal: 200,
            platformFee: 49,
            tax: 0,
            total: 249,
            currency: 'INR',
            paid: false
          }
        } as any;
        const createdBookings = await Booking.insertMany([sampleBooking]);
        console.log(`Created ${createdBookings.length} sample bookings`);
      }
    } else {
      console.log('Skipping demo bookings (CREATE_DEMO_DATA is not true).');
    }

    console.log('Demo feedback/payments/documents/availability are not created by default.');

    console.log('Database seeded successfully!');

    // Clean disconnect
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    try {
      await mongoose.disconnect();
    } catch (e) {
      console.error('Error disconnecting mongoose:', e);
    }
    process.exit(1);
  }
};

seedData();
