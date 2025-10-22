import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, DollarSign, Calendar, Star, FileText, Clock } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

interface AnalyticsData {
  overview: {
    totalUsers: number;
    totalTechnicians: number;
    totalCustomers: number;
    totalBookings: number;
    totalServices: number;
    totalFeedback: number;
    totalPayments: number;
    period: string;
  };
  revenue: {
    totalRevenue: number;
    averageBookingValue: number;
    periodRevenue: number;
  };
  serviceAnalytics: {
    mostPopularServices: Array<{ _id: string; count: number; revenue: number }>;
    serviceRevenue: Array<{ _id: string; count: number; revenue: number }>;
  };
  bookingAnalytics: {
    statusDistribution: Array<{ _id: string; count: number }>;
    monthlyTrends: Array<{ _id: { year: number; month: number }; bookings: number; revenue: number }>;
    averageResponseTime: number;
  };
  technicianAnalytics: {
    topPerformers: Array<{
      technicianName: string;
      technicianEmail: string;
      totalJobs: number;
      completedJobs: number;
      completionRate: number;
      totalRevenue: number;
    }>;
    totalActiveTechnicians: number;
  };
  customerAnalytics: {
    satisfaction: {
      averageRating: number;
      totalReviews: number;
      ratingDistribution: number[];
    };
    locationDistribution: Array<{ _id: string; count: number }>;
  };
  paymentAnalytics: {
    methodDistribution: Array<{ _id: string; count: number; totalAmount: number }>;
  };
}

const EnhancedAnalytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [realtimeData, setRealtimeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const { user } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    fetchAnalytics();
    fetchRealtimeData();
    
    // Refresh realtime data every 30 seconds
    const interval = setInterval(fetchRealtimeData, 30000);
    return () => clearInterval(interval);
  }, [selectedPeriod]);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/analytics/dashboard?period=${selectedPeriod}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data);
      } else {
        addToast({
          type: 'error',
          title: 'Analytics Error',
          message: 'Failed to fetch analytics data'
        });
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An error occurred while fetching analytics'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRealtimeData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/analytics/realtime', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRealtimeData(data);
      }
    } catch (error) {
      console.error('Error fetching realtime data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const getPeriodLabel = (period: string) => {
    switch (period) {
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      case '1y': return 'Last Year';
      default: return 'Last 30 Days';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Analytics Data</h3>
        <p className="text-gray-600">Analytics data will appear here once you have some activity.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Analytics Dashboard</h2>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="1y">Last Year</option>
          </select>
        </div>
      </div>

      {/* Real-time Metrics */}
      {realtimeData && (
        <div className="grid md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today's Bookings</p>
                <p className="text-2xl font-bold text-blue-600">{realtimeData.todayBookings}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today's Revenue</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(realtimeData.todayRevenue)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Bookings</p>
                <p className="text-2xl font-bold text-yellow-600">{realtimeData.activeBookings}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Verifications</p>
                <p className="text-2xl font-bold text-red-600">{realtimeData.pendingVerifications}</p>
              </div>
              <FileText className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>
      )}

      {/* Overview Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData.overview.totalUsers)}</p>
            </div>
            <Users className="h-8 w-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-blue-600">{formatNumber(analyticsData.overview.totalBookings)}</p>
            </div>
            <Calendar className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(analyticsData.revenue.totalRevenue)}</p>
            </div>
            <DollarSign className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg. Rating</p>
              <p className="text-2xl font-bold text-yellow-600">
                {analyticsData.customerAnalytics.satisfaction.averageRating.toFixed(1)}
              </p>
            </div>
            <Star className="h-8 w-8 text-yellow-600" />
          </div>
        </div>
      </div>

      {/* Service Analytics (Top 5 as bar chart) */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Popular Services</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analyticsData.serviceAnalytics.mostPopularServices.slice(0, 5).map(s => ({
                  name: s._id.replace('-', ' '),
                  bookings: s.count,
                  revenue: s.revenue
                }))}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(value: any, name: string) => name === 'revenue' ? formatCurrency(value) : value} />
                <Legend />
                <Bar dataKey="bookings" name="Bookings" fill="#3b82f6" radius={[4,4,0,0]} />
                <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Technicians</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analyticsData.technicianAnalytics.topPerformers.slice(0, 5).map(t => ({
                  name: t.technicianName,
                  jobs: t.totalJobs,
                  completion: Number(t.completionRate.toFixed(1)),
                  revenue: t.totalRevenue
                }))}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(value: any, name: string) => name === 'revenue' ? formatCurrency(value) : value} />
                <Legend />
                <Bar dataKey="jobs" name="Jobs" fill="#8b5cf6" radius={[4,4,0,0]} />
                <Bar dataKey="completion" name="Completion %" fill="#f59e0b" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Booking Status Distribution (Pie) */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Status Distribution</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analyticsData.bookingAnalytics.statusDistribution.map(s => ({ name: s._id.replace('-', ' '), value: s.count }))}
                dataKey="value"
                nameKey="name"
                outerRadius={110}
                label
              >
                {analyticsData.bookingAnalytics.statusDistribution.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={["#10b981","#3b82f6","#f59e0b","#ef4444","#6366f1","#14b8a6"][index % 6]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Payment Method Distribution (Bar) */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={analyticsData.paymentAnalytics.methodDistribution.map(m => ({
                method: m._id,
                count: m.count,
                amount: m.totalAmount
              }))}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="method" />
              <YAxis />
              <Tooltip formatter={(value: any, name: string) => name === 'amount' ? formatCurrency(value) : value} />
              <Legend />
              <Bar dataKey="count" name="Count" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="amount" name="Amount" fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Trends (Line chart) */}
      {analyticsData.bookingAnalytics.monthlyTrends.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trends</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analyticsData.bookingAnalytics.monthlyTrends.slice(-12).map(t => ({
                  month: new Date(t._id.year, t._id.month - 1).toLocaleDateString('en-US', { month: 'short' }),
                  bookings: t.bookings,
                  revenue: t.revenue
                }))}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: any, name: string) => name === 'revenue' ? formatCurrency(value) : value} />
                <Legend />
                <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#3b82f6" strokeWidth={2} dot />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedAnalytics;
