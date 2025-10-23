import React, { useState, useEffect } from 'react';
import { User, Calendar, Clock, Star, Settings, LogOut, Plus, Eye, Edit, Save, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import ServiceBooking from './ServiceBooking';
import BookingHistory from './BookingHistory';
import OrderTracking from './OrderTracking';
import OrderDetails from './OrderDetails';
import { useToast } from '../../contexts/ToastContext';
import Logo from '../ui/Logo';

const CustomerDashboard = () => {
  const [activeTab, setActiveTab] = useState('book-service');
  const [showBooking, setShowBooking] = useState(false);
  const [selectedBookingForTracking, setSelectedBookingForTracking] = useState<string | null>(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    address: ''
  });
  const { user, logout, updateUser } = useAuth();
  const { bookings, getTechnicians } = useData();
  const { addToast } = useToast();

  const getCustomerDisplayAmount = (booking: any) => {
    if (booking.invoice) {
      return Number(booking.invoice.total || 0);
    }
    return Number(booking.price || 0);
  };

  const getTechnicianName = (technicianId: string) => {
    const technicians = getTechnicians();
    const technician = technicians.find(t => t.id === technicianId);
    return technician ? technician.name : 'Unknown Technician';
  };

  const userBookings = bookings.filter(booking => booking.customerId === user?.id);
  const recentBookings = userBookings.slice(-3);
  
  // Debug logging
  console.log('CustomerDashboard - Total bookings:', bookings.length);
  console.log('CustomerDashboard - User bookings:', userBookings.length);
  console.log('CustomerDashboard - Sample booking:', userBookings[0]);
  console.log('CustomerDashboard - Bookings with invoices:', userBookings.filter(b => b.invoice));
  console.log('CustomerDashboard - Paid invoices:', userBookings.filter(b => b.invoice?.paid));
  
  // Track bookings changes
  useEffect(() => {
    console.log('CustomerDashboard - Bookings state changed:', bookings.length, 'bookings');
    console.log('CustomerDashboard - User bookings updated:', userBookings.length);
  }, [bookings, userBookings]);

  const stats = {
    totalBookings: userBookings.length,
    completedBookings: userBookings.filter(b => b.status === 'completed').length,
    pendingBookings: userBookings.filter(b => b.status === 'pending').length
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

  const handleEditProfile = () => {
    setProfileForm({
      name: user?.name || '',
      phone: user?.phone || '',
              address: ''
    });
    setIsEditingProfile(true);
  };

  const handleCancelEdit = () => {
    setIsEditingProfile(false);
    setProfileForm({
      name: '',
      phone: '',
      address: ''
    });
  };

  const handleSaveProfile = () => {
    try {
      updateUser({
        name: profileForm.name,
        phone: profileForm.phone,
        address: profileForm.address
      });
      
      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your profile has been successfully updated'
      });
      
      setIsEditingProfile(false);
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Failed to update profile. Please try again.'
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBookingSuccess = () => {
    // Navigate to My Bookings section after successful booking
    setActiveTab('my-bookings');
  };

  // Show OrderDetails page if an order is selected
  if (selectedOrderDetails) {
    return (
      <OrderDetails 
        bookingId={selectedOrderDetails} 
        onBack={() => setSelectedOrderDetails(null)} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Logo size="sm" showText={false} />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Welcome, {user?.name}</h1>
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
                  { id: 'book-service', label: 'Book Service', icon: Plus },
                  { id: 'my-bookings', label: 'My Bookings', icon: Calendar },
                  { id: 'history', label: 'History', icon: Clock },
                  { id: 'profile', label: 'Profile', icon: Settings }
                ].map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        activeTab === item.id
                          ? 'bg-blue-50 text-blue-600'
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

            {/* Quick Stats */}
            <div className="bg-white rounded-lg shadow-sm p-4 mt-6">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Total Bookings</span>
                  <span className="font-semibold text-gray-900">{stats.totalBookings}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Completed</span>
                  <span className="font-semibold text-green-600">{stats.completedBookings}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Pending</span>
                  <span className="font-semibold text-yellow-600">{stats.pendingBookings}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeTab === 'book-service' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Book a Service</h2>
                  <ServiceBooking onBookingSuccess={handleBookingSuccess} />
                </div>
              </div>
            )}

            {activeTab === 'my-bookings' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Active Bookings</h2>
                  
                  {/* Order Tracking for Selected Booking */}
                  {selectedBookingForTracking && (
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Order Tracking</h3>
                        <button
                          onClick={() => setSelectedBookingForTracking(null)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          Close Tracking
                        </button>
                      </div>
                      <OrderTracking 
                        booking={userBookings.find(b => b.id === selectedBookingForTracking)!} 
                      />
                    </div>
                  )}

                  <div className="space-y-4">
                    {userBookings.filter(b => b.status !== 'completed').map((booking) => (
                      <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div 
                          className="flex justify-between items-start mb-4 cursor-pointer"
                          onClick={() => setSelectedOrderDetails(booking.id)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-semibold capitalize">{booking.serviceType}</h3>
                              <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                                {booking.status}
                              </span>
                            </div>
                            <p className="text-gray-600 text-sm mb-2">
                              {booking.date} at {booking.time}
                            </p>
                            <p className="text-gray-600 text-sm">{booking.customerAddress}</p>
                            {booking.technicianId && (
                              <p className="text-gray-600 text-sm">
                                <span className="font-medium">Technician:</span> {getTechnicianName(booking.technicianId)}
                              </p>
                            )}
                            {booking.notes && (
                              <p className="text-gray-500 text-sm mt-2">
                                <strong>Notes:</strong> {booking.notes}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-blue-600 mb-2">
                              ₹{getCustomerDisplayAmount(booking)}
                            </div>
                            <div className="text-xs text-gray-500">
                              Click to view details
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {userBookings.filter(b => b.status !== 'completed').length === 0 && (
                      <p className="text-gray-500 text-center py-8">No active bookings</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Booking History</h2>
                  <BookingHistory />
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Profile Settings</h2>
                    {!isEditingProfile ? (
                      <button
                        onClick={handleEditProfile}
                        className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                        <span>Edit Profile</span>
                      </button>
                    ) : (
                      <div className="flex space-x-2">
                        <button
                          onClick={handleSaveProfile}
                          className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <Save className="h-4 w-4" />
                          <span>Save</span>
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                        >
                          <X className="h-4 w-4" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          name="name"
                          value={profileForm.name}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                          required
                        />
                      ) : (
                        <input
                          type="text"
                          value={user?.name}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                        />
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                      <input
                        type="email"
                        value={user?.email}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                      />
                      <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                      {isEditingProfile ? (
                        <input
                          type="tel"
                          name="phone"
                          value={profileForm.phone}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter your phone number"
                        />
                      ) : (
                        <input
                          type="tel"
                          value={user?.phone || 'Not provided'}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                        />
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                      {isEditingProfile ? (
                        <textarea
                          name="address"
                          value={profileForm.address}
                          onChange={handleInputChange}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter your address"
                        />
                      ) : (
                        <textarea
                          value="Address not provided during registration"
                          readOnly
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;