import express from 'express';
import Booking from '../models/Booking';
import User from '../models/User';
import Feedback from '../models/Feedback';
import Payment from '../models/Payment';
import Invoice from '../models/Invoice';
import Service from '../models/Service';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = express.Router();

// Get comprehensive analytics (admin only)
router.get('/dashboard', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Basic counts
    const [
      totalUsers,
      totalTechnicians,
      totalCustomers,
      totalBookings,
      totalServices,
      totalFeedback,
      totalPayments
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'technician' }),
      User.countDocuments({ role: 'customer' }),
      Booking.countDocuments(),
      Service.countDocuments(),
      Feedback.countDocuments(),
      Payment.countDocuments()
    ]);

    // Period-specific data
    const periodBookings = await Booking.find({
      createdAt: { $gte: startDate }
    });

    // Revenue from actual Razorpay payments only
    const periodPayments = await Payment.find({
      createdAt: { $gte: startDate },
      status: 'paid',
      method: { $in: ['card', 'upi', 'netbanking', 'wallet'] } // Razorpay payment methods
    });

    const totalRevenueFromPayments = periodPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
    const averageBookingValue = periodPayments.length > 0 ? totalRevenueFromPayments / periodPayments.length : 0;

    // Service popularity
    const serviceStats = await Booking.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$serviceType', count: { $sum: 1 }, revenue: { $sum: '$price' } } },
      { $sort: { count: -1 } }
    ]);

    // Booking status distribution
    const statusStats = await Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Technician performance
    const technicianStats = await Booking.aggregate([
      { $match: { technicianId: { $exists: true } } },
      {
        $group: {
          _id: '$technicianId',
          totalJobs: { $sum: 1 },
          completedJobs: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          totalRevenue: { $sum: '$price' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'technician'
        }
      },
      { $unwind: '$technician' },
      {
        $project: {
          technicianName: '$technician.name',
          technicianEmail: '$technician.email',
          totalJobs: 1,
          completedJobs: 1,
          completionRate: { $multiply: [{ $divide: ['$completedJobs', '$totalJobs'] }, 100] },
          totalRevenue: 1
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 }
    ]);

    // Customer satisfaction
    const satisfactionStats = await Feedback.aggregate([
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          ratingDistribution: {
            $push: '$rating'
          }
        }
      }
    ]);

    // Monthly trends (last 12 months) - bookings count stays from bookings
    const monthlyTrends = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(now.getFullYear() - 1, now.getMonth(), 1) }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          bookings: { $sum: 1 },
          revenue: { $sum: '$price' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Monthly Razorpay payment trends (last 12 months)
    const monthlyPaymentTrends = await Payment.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(now.getFullYear() - 1, now.getMonth(), 1) },
          status: 'paid',
          method: { $in: ['card', 'upi', 'netbanking', 'wallet'] }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Geographic distribution (if address data is available)
    const locationStats = await Booking.aggregate([
      { $match: { customerAddress: { $exists: true, $ne: '' } } },
      {
        $group: {
          _id: '$customerAddress',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Payment method distribution
    const paymentMethodStats = await Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$method', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } },
      { $sort: { count: -1 } }
    ]);

    // Response time analytics (booking to completion)
    const responseTimeStats = await Booking.aggregate([
      { $match: { status: 'completed', technicianId: { $exists: true } } },
      {
        $project: {
          responseTime: {
            $divide: [
              { $subtract: ['$updatedAt', '$createdAt'] },
              1000 * 60 * 60 // Convert to hours
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageResponseTime: { $avg: '$responseTime' },
          minResponseTime: { $min: '$responseTime' },
          maxResponseTime: { $max: '$responseTime' }
        }
      }
    ]);

    res.json({
      overview: {
        totalUsers,
        totalTechnicians,
        totalCustomers,
        totalBookings,
        totalServices,
        totalFeedback,
        totalPayments,
        period
      },
      revenue: {
        totalRevenue: totalRevenueFromPayments,
        averageBookingValue,
        periodRevenue: totalRevenueFromPayments,
        monthlyPaymentTrends
      },
      serviceAnalytics: {
        mostPopularServices: serviceStats,
        serviceRevenue: serviceStats
      },
      bookingAnalytics: {
        statusDistribution: statusStats,
        monthlyTrends,
        averageResponseTime: responseTimeStats[0]?.averageResponseTime || 0
      },
      technicianAnalytics: {
        topPerformers: technicianStats,
        totalActiveTechnicians: totalTechnicians
      },
      customerAnalytics: {
        satisfaction: satisfactionStats[0] || { averageRating: 0, totalReviews: 0 },
        locationDistribution: locationStats
      },
      paymentAnalytics: {
        methodDistribution: paymentMethodStats
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get real-time metrics
router.get('/realtime', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const [
      todayBookings,
      todayRazorpayPayments,
      activeBookings,
      pendingVerifications,
      recentActivity
    ] = await Promise.all([
      Booking.countDocuments({ createdAt: { $gte: today } }),
      Payment.aggregate([
        { $match: { createdAt: { $gte: today }, status: 'paid', method: { $in: ['card', 'upi', 'netbanking', 'wallet'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Booking.countDocuments({ status: { $in: ['pending', 'confirmed', 'in-progress'] } }),
      User.countDocuments({ role: 'technician', verified: false }),
      Booking.find().sort({ createdAt: -1 }).limit(5).populate('customerId', 'name').populate('technicianId', 'name')
    ]);

    res.json({
      todayBookings,
      todayRevenue: todayRazorpayPayments[0]?.total || 0,
      activeBookings,
      pendingVerifications,
      recentActivity
    });
  } catch (error) {
    console.error('Real-time analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
