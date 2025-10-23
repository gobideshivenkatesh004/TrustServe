import React, { useState, useEffect } from 'react';
import { Shield, Users, Wrench, Calendar, BarChart3, Settings, LogOut, CheckCircle, XCircle, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import EnhancedAnalytics from './EnhancedAnalytics';
import { useToast } from '../../contexts/ToastContext';
import Logo from '../ui/Logo';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [realtimeData, setRealtimeData] = useState<any>(null);
  const { user, logout, isLoading } = useAuth();
  const { bookings, feedback, getTechnicians, getAllUsers, updateTechnicianVerification } = useData();
  const { addToast } = useToast();
  const [dismissedTechnicianIds, setDismissedTechnicianIds] = useState<string[]>([]);

  // Safety check to prevent rendering before auth is ready
  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Admin Dashboard...</p>
        </div>
      </div>
    );
  }

  const technicians = getTechnicians();
  const customers = allUsers.filter((u: any) => u.role === 'customer');
  const allTechnicians = allUsers.filter((u: any) => u.role === 'technician');
  
  // Debug logging
  console.log('AdminDashboard - allUsers:', allUsers.length);
  console.log('AdminDashboard - allTechnicians:', allTechnicians.length);
  console.log('AdminDashboard - pending verifications:', allTechnicians.filter((t: any) => !t.verified).length);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/analytics/dashboard?period=30d', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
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
      console.error('Failed to fetch realtime data:', error);
    }
  };

  useEffect(() => {
    const loadUsers = async () => {
      try {
        // Clear any cached data to ensure fresh data from API
        localStorage.removeItem('trustserve_users');
        localStorage.removeItem('trustserve_bookings');
        localStorage.removeItem('trustserve_feedback');
        sessionStorage.removeItem('trustserve_cached_verified_technicians');
        sessionStorage.removeItem('trustserve_cached_technicians');
        
        const users = await getAllUsers();
        console.log('Admin Dashboard - Loaded users:', users);
        setAllUsers(users);
      } catch (error) {
        console.error('Failed to load users:', error);
      }
    };
    loadUsers();
    fetchAnalytics();
    fetchRealtimeData();
  }, [getAllUsers, refreshKey]);

  // Calculate recent bookings safely
  const getRecentBookings = () => {
    if (!bookings || !Array.isArray(bookings)) return [];
    return bookings
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
  };

  // Debug logging for revenue calculation
  console.log('AdminDashboard - Total bookings:', bookings?.length || 0);
  console.log('AdminDashboard - Bookings data:', bookings);
  console.log('AdminDashboard - Sample booking:', bookings?.[0]);
  const recentBookings = getRecentBookings();
  console.log('AdminDashboard - Recent bookings:', recentBookings.length);
  console.log('AdminDashboard - Recent bookings data:', recentBookings);
  
  // Debug booking status distribution
  const statusCounts = bookings && Array.isArray(bookings) ? bookings.reduce((acc, booking) => {
    acc[booking.status] = (acc[booking.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) : {};
  console.log('AdminDashboard - Booking status distribution:', statusCounts);
  
  const revenueCalculation = bookings && Array.isArray(bookings) ? bookings.reduce((sum, booking) => {
    const invoiceTotal = booking.invoice?.total || booking.price || 0;
    // Add ₹49 booking fee for each confirmed booking (paid upfront via Razorpay)
    const bookingFee = booking.status === 'confirmed' || booking.status === 'in-progress' || booking.status === 'completed' ? 49 : 0;
    const totalForBooking = invoiceTotal + bookingFee;
    console.log(`Booking ${booking.id}: invoice=${invoiceTotal}, fee=${bookingFee}, total=${totalForBooking}, status=${booking.status}`);
    return sum + totalForBooking;
  }, 0) : 0;
  
  console.log('AdminDashboard - Calculated revenue:', revenueCalculation);

  // Debug today's revenue calculation
  const todayBookings = bookings && Array.isArray(bookings) ? bookings.filter(b => {
    // Handle different date formats - booking.date is stored as YYYY-MM-DD
    const bookingDate = b.date; // This is already in YYYY-MM-DD format
    const todayDate = new Date().toISOString().split('T')[0]; // Get today in YYYY-MM-DD format
    console.log(`Booking ${b.id} date: ${bookingDate}, Today: ${todayDate}, Match: ${bookingDate === todayDate}`);
    return bookingDate === todayDate;
  }) : [];
  
  console.log('AdminDashboard - Today bookings:', todayBookings.length, todayBookings);
  
  const todayRevenueCalculation = todayBookings.reduce((sum, booking) => {
    const invoiceTotal = booking.invoice?.total || booking.price || 0;
    const bookingFee = booking.status === 'confirmed' || booking.status === 'in-progress' || booking.status === 'completed' ? 49 : 0;
    const totalForBooking = invoiceTotal + bookingFee;
    console.log(`Today Booking ${booking.id}: invoice=${invoiceTotal}, fee=${bookingFee}, total=${totalForBooking}, status=${booking.status}`);
    return sum + totalForBooking;
  }, 0);
  
  console.log('AdminDashboard - Calculated today revenue:', todayRevenueCalculation);
  
  // Debug: Compare local vs backend calculations
  console.log('AdminDashboard - Local total revenue:', revenueCalculation);
  console.log('AdminDashboard - Backend total revenue:', analyticsData?.revenue?.totalRevenue || 0);
  console.log('AdminDashboard - Local today revenue:', todayRevenueCalculation);
  console.log('AdminDashboard - Backend today revenue:', realtimeData?.todayRevenue || 0);

  const stats = {
    totalBookings: bookings.length,
    activeBookings: bookings.filter(b => ['pending', 'confirmed', 'in-progress'].includes(b.status)).length,
    completedBookings: bookings.filter(b => b.status === 'completed').length,
    totalCustomers: customers.length,
    totalTechnicians: technicians.length,
    verifiedTechnicians: technicians.filter(t => t.verified).length,
    pendingVerifications: technicians.filter(t => !t.verified).length,
    // Use backend analytics data for consistent revenue calculation
    totalRevenue: analyticsData?.revenue?.totalRevenue || 0,
    todayRevenue: realtimeData?.todayRevenue || 0
  };

  const handleVerifyTechnician = async (id: string, verified: boolean) => {
    console.log('Verifying technician:', id, 'verified:', verified);
    try {
      await updateTechnicianVerification(id, verified);
      console.log('Technician verification successful');
      const action = verified ? 'verified' : 'rejected';
      addToast({
        type: verified ? 'success' : 'warning',
        title: 'Technician Updated',
        message: `Technician has been ${action} successfully`
      });

      // Optimistically update local users state
      setAllUsers((prev) => {
        const updated = prev.map((u: any) => (u._id === id ? { ...u, verified } : u));
        console.log('AdminDashboard - Updated allUsers:', updated.length);
        console.log('AdminDashboard - Updated technician:', updated.find(u => u._id === id));
        return updated;
      });

      // Clear cached technician data to force refresh
      sessionStorage.removeItem('trustserve_cached_technicians');
      sessionStorage.removeItem('trustserve_cached_verified_technicians');

      // Hide the row instantly in the verifications list
      setDismissedTechnicianIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

      // Force re-render by updating refresh key
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('Technician verification failed:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update technician verification status'
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-purple-100 text-purple-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Logo size="sm" showText={false} />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-2 text-gray-600 hover:text-red-600 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <nav className="bg-white rounded-lg shadow-sm p-4">
              <ul className="space-y-2">
                {[
                  { id: 'overview', label: 'Overview', icon: BarChart3 },
                  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                  { id: 'bookings', label: 'All Bookings', icon: Calendar },
                  { id: 'customers', label: 'Customers', icon: Users },
                  { id: 'technicians', label: 'Technicians', icon: Wrench },
                  { id: 'verifications', label: 'Verifications', icon: CheckCircle },
                  { id: 'reviews', label: 'Reviews & Ratings', icon: Star }
                ].map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        activeTab === item.id
                          ? 'bg-red-50 text-red-600'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <item.icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-6">
                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Total Bookings</p>
                        <p className="text-2xl font-bold text-gray-900">{stats.totalBookings}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-blue-600" />
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Active Bookings</p>
                        <p className="text-2xl font-bold text-yellow-600">{stats.activeBookings}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-yellow-600" />
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Customers</p>
                        <p className="text-2xl font-bold text-green-600">{stats.totalCustomers}</p>
                      </div>
                      <Users className="h-8 w-8 text-green-600" />
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Technicians</p>
                        <p className="text-2xl font-bold text-purple-600">{stats.verifiedTechnicians}/{stats.totalTechnicians}</p>
                      </div>
                      <Wrench className="h-8 w-8 text-purple-600" />
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Total Revenue (Razorpay)</p>
                        <p className="text-2xl font-bold text-green-600">₹{stats.totalRevenue.toLocaleString()}</p>
                      </div>
                      <Shield className="h-8 w-8 text-green-600" />
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Today's Revenue (Razorpay)</p>
                        <p className="text-2xl font-bold text-blue-600">₹{stats.todayRevenue.toLocaleString()}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-blue-600" />
                    </div>
                  </div>
                </div>

                {/* Recent Bookings */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Bookings</h3>
                  <div className="space-y-3">
                    {getRecentBookings().slice(0, 5).map((booking) => (
                      <div key={booking.id} className="flex justify-between items-center p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div>
                          <p className="font-medium text-gray-900 capitalize">
                            {booking.serviceType.replace('-', ' ')}
                          </p>
                          <p className="text-sm text-gray-600">
                            {booking.customerName} • {booking.date}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                            {booking.status}
                          </span>
                          <p className="text-sm font-semibold text-gray-900 mt-1">₹{booking.invoice?.total || booking.price}</p>
                        </div>
                      </div>
                    ))}
                    {getRecentBookings().length === 0 && (
                      <p className="text-gray-500 text-center py-4">No recent bookings</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Analytics Dashboard</h2>
                  <EnhancedAnalytics />
                </div>
              </div>
            )}

            {activeTab === 'bookings' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">All Bookings</h2>
                <div className="space-y-4">
                  {bookings && Array.isArray(bookings) ? bookings.map((booking) => (
                    <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold capitalize">{booking.serviceType.replace('-', ' ')}</h3>
                            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                              {booking.status}
                            </span>
                          </div>
                          <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-600">
                            <div>👤 {booking.customerName}</div>
                            <div>📅 {booking.date} at {booking.time}</div>
                            <div>📱 {booking.customerPhone}</div>
                            <div>📍 {booking.customerAddress}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-blue-600">₹{booking.invoice?.total || booking.price}</div>
                          <div className="text-xs text-gray-500">ID: {booking.id}</div>
                        </div>
                      </div>
                    </div>
                  )) : []}
                  {(!bookings || bookings.length === 0) && (
                    <p className="text-gray-500 text-center py-8">No bookings found</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'customers' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Customers</h2>
                <div className="space-y-4">
                  {customers.map((customer: any) => (
                    <div key={customer.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-gray-900">{customer.name}</h3>
                          <p className="text-gray-600 text-sm">{customer.email}</p>
                          <p className="text-gray-600 text-sm">{customer.phone}</p>
                          {customer.address && (
                            <p className="text-gray-600 text-sm mt-1">{customer.address}</p>
                          )}
                        </div>
                        <div className="text-right text-sm text-gray-500">
                          <div>Bookings: {bookings.filter(b => b.customerId === customer.id).length}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {customers.length === 0 && (
                    <p className="text-gray-500 text-center py-8">No customers found</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'technicians' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">All Technicians</h2>
                <div className="space-y-4">
                  {technicians.map((technician: any) => (
                    <div key={technician.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-gray-900">{technician.name}</h3>
                            {technician.verified ? (
                              <span className="bg-green-100 text-green-800 px-2 py-1 text-xs rounded-full">
                                Verified
                              </span>
                            ) : (
                              <span className="bg-yellow-100 text-yellow-800 px-2 py-1 text-xs rounded-full">
                                Pending
                              </span>
                            )}
                          </div>
                          <p className="text-gray-600 text-sm">{technician.email}</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {technician.skills?.map((skill: string) => (
                              <span
                                key={skill}
                                className="bg-blue-100 text-blue-800 px-2 py-1 text-xs rounded capitalize"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-600">
                            Rating: ⭐ {technician.rating?.toFixed(1) || 'New'}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            Jobs: {bookings.filter(b => b.technicianId === technician.id).length}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {technicians.length === 0 && (
                    <p className="text-gray-500 text-center py-8">No technicians found</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'verifications' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Technician Verifications</h2>
                <div className="space-y-4">
                  {allTechnicians
                    .filter((t: any) => !t.verified && !dismissedTechnicianIds.includes(t._id))
                    .map((technician: any) => (
                      <div key={technician._id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">{technician.name}</h3>
                            <p className="text-gray-600 text-sm mb-2">{technician.email}</p>
                            <div className="flex flex-wrap gap-2">
                              {technician.skills?.map((skill: string) => (
                                <span
                                  key={skill}
                                  className="bg-blue-100 text-blue-800 px-2 py-1 text-xs rounded capitalize"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleVerifyTechnician(technician._id, true)}
                              className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm flex items-center"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Verify
                            </button>
                            <button
                              onClick={() => handleVerifyTechnician(technician._id, false)}
                              className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm flex items-center"
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  {allTechnicians.filter((t: any) => !t.verified && !dismissedTechnicianIds.includes(t._id)).length === 0 && (
                    <p className="text-gray-500 text-center py-8">No pending verifications</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Customer Reviews & Ratings</h2>
                <div className="space-y-6">
                  {feedback.map((review) => {
                    const booking = bookings.find(b => b.id === review.bookingId);
                    
                    return (
                      <div key={review.id} className="border rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {booking?.serviceType ? `${booking.serviceType.replace('-', ' ')} Service` : 'Service'}
                              </h3>
                              <div className="flex items-center space-x-1">
                                {[...Array(5)].map((_, i) => (
                                  <span key={i} className={`text-lg ${i < review.rating ? 'text-yellow-400' : 'text-gray-300'}`}>
                                    ⭐
                                  </span>
                                ))}
                                <span className="text-sm text-gray-600 ml-2">({review.rating}/5)</span>
                              </div>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                              <div>👤 <strong>Customer:</strong> {review.customerName || 'Unknown'}</div>
                              <div>🔧 <strong>Technician:</strong> {review.technicianName || 'Unknown'}</div>
                              <div>📅 <strong>Date:</strong> {review.date}</div>
                              <div>🏠 <strong>Service:</strong> {booking?.serviceType?.replace('-', ' ') || 'Unknown'}</div>
                            </div>
                            
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <p className="text-gray-800">{review.review}</p>
                            </div>
                          </div>
                        </div>

                        {/* Media Attachments */}
                        <div className="border-t pt-4">
                          <h4 className="font-medium text-gray-900 mb-3">Attachments</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            {/* Images */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                                📷 Images ({review.images?.length || 0})
                              </h5>
                              {review.images && review.images.length > 0 ? (
                                <div className="grid grid-cols-3 gap-2">
                                  {review.images.map((image, index) => (
                                    <img
                                      key={index}
                                      src={image}
                                      alt={`Review image ${index + 1}`}
                                      className="w-full h-20 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                                      onClick={() => window.open(image, '_blank')}
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500">No images uploaded</p>
                              )}
                            </div>

                            {/* Videos */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                                🎥 Videos ({review.videos?.length || 0})
                              </h5>
                              {review.videos && review.videos.length > 0 ? (
                                <div className="grid grid-cols-2 gap-2">
                                  {review.videos.map((video, index) => (
                                    <video
                                      key={index}
                                      src={video}
                                      controls
                                      className="w-full h-20 object-cover rounded-lg border"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500">No videos uploaded</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {feedback.length === 0 && (
                    <div className="text-center py-12">
                      <Star className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews yet</h3>
                      <p className="text-gray-600">Customer reviews and ratings will appear here once they start leaving feedback.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;