import React, { useState } from 'react';
import { Wrench, Calendar, Star, Settings, LogOut, CheckCircle, Clock, AlertCircle, Edit, Save, X, Receipt, Plus, IndianRupee } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import DocumentUpload from './DocumentUpload';
import AvailabilityManager from './AvailabilityManager';
import { useToast } from '../../contexts/ToastContext';
import api from '../../services/api';
import Logo from '../ui/Logo';

const TechnicianDashboard = () => {
  const [activeTab, setActiveTab] = useState('jobs');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    skills: [] as string[]
  });
  const { user, logout, updateUser } = useAuth();
  const { bookings, updateBooking, createOrUpdateInvoice, markInvoicePaid } = useData();
  const [invoiceDraft, setInvoiceDraft] = useState<{[id: string]: { items: { description: string; quantity: number; unitPrice: number }[]; platformFee: number; taxPct: number; editing?: boolean }}>({});
  const [paidJustSetByBookingId, setPaidJustSetByBookingId] = useState<Record<string, boolean>>({});
  const { addToast } = useToast();

  const technicianBookings = bookings.filter(booking => 
    booking.technicianId === user?.id || 
    (booking.status === 'pending' && user?.skills?.includes(booking.serviceType))
  );

  const pendingJobs = technicianBookings.filter(b => b.status === 'pending');
  const activeJobs = technicianBookings.filter(b => b.status === 'confirmed' || b.status === 'in-progress');
  const completedJobs = technicianBookings.filter(b => b.status === 'completed');

  const availableSkills = ['electrician', 'plumber', 'carpenter', 'painter', 'housemaid', 'appliance'];

  const handleAcceptJob = async (bookingId: string) => {
    try {
      await api.acceptBooking(bookingId);
      updateBooking(bookingId, { technicianId: user!.id, status: 'confirmed' });
      addToast({ type: 'success', title: 'Job Accepted', message: 'You have successfully accepted this job' });
      // Navigate to Active Jobs section
      setActiveTab('active');
    } catch (error) {
      addToast({ type: 'error', title: 'Error', message: 'Failed to accept job. Please try again.' });
    }
  };

  const handleUpdateStatus = (bookingId: string, status: 'in-progress' | 'completed') => {
    try {
      updateBooking(bookingId, { status });
      const statusMessage = status === 'in-progress' ? 'Work started' : 'Job completed';
      addToast({
        type: 'success',
        title: 'Status Updated',
        message: statusMessage
      });
      
      // Navigate to Completed Jobs section when job is completed
      if (status === 'completed') {
        setActiveTab('completed');
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update status. Please try again.'
      });
    }
  };

  const ensureDraft = (bookingId: string) => {
    if (!invoiceDraft[bookingId]) {
      const booking = bookings.find(b => b.id === bookingId);
      const existingInvoice = booking?.invoice;
      
      setInvoiceDraft(prev => ({
        ...prev,
        [bookingId]: { 
          items: existingInvoice?.items || [{ description: 'Service Charge', quantity: 1, unitPrice: 0 }], 
          platformFee: existingInvoice?.platformFee || 49, 
          taxPct: 0 
        }
      }));
    }
  };

  const computeTotals = (draft: { items: { description: string; quantity: number; unitPrice: number }[]; platformFee: number; taxPct: number }) => {
    const subtotal = draft.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
    const platformFee = draft.platformFee || 49;
    const tax = 0; // GST removed
    const total = subtotal + platformFee + tax;
    return { subtotal, platformFee, tax, total };
  };

  const getDisplayTotal = (booking: any) => {
    const draft = invoiceDraft[booking.id];
    if (draft && draft.items && draft.items.length > 0) {
      const totals = computeTotals(draft);
      return totals.total;
    }
    if (booking.invoice?.total) return booking.invoice.total;
    return (booking.price || 0); // Original service price without platform fee
  };

  const saveInvoice = async (bookingId: string) => {
    const draft = invoiceDraft[bookingId] || { items: [{ description: 'Service Charge', quantity: 1, unitPrice: 0 }], platformFee: 49, taxPct: 0 };
    const totals = computeTotals(draft);
    await createOrUpdateInvoice(bookingId, {
      items: draft.items,
      subtotal: totals.subtotal,
      platformFee: totals.platformFee,
      tax: totals.tax,
      total: totals.total,
      currency: 'INR'
    });
    
    // Exit edit mode after successful save
    setInvoiceDraft(prev => ({
      ...prev,
      [bookingId]: { 
        ...prev[bookingId],
        editing: false
      }
    }));
    
    addToast({ type: 'success', title: 'Invoice Updated', message: 'Invoice has been updated successfully' });
  };

  const handleEditProfile = () => {
    setProfileForm({
      name: user?.name || '',
      phone: user?.phone || '',
      skills: user?.skills || []
    });
    setIsEditingProfile(true);
  };

  const handleCancelEdit = () => {
    setIsEditingProfile(false);
    setProfileForm({
      name: '',
      phone: '',
      skills: []
    });
  };

  const handleSaveProfile = () => {
    try {
      updateUser({
        name: profileForm.name,
        phone: profileForm.phone,
        skills: profileForm.skills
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSkillChange = (skill: string) => {
    const updatedSkills = profileForm.skills.includes(skill)
      ? profileForm.skills.filter(s => s !== skill)
      : [...profileForm.skills, skill];
    
    setProfileForm(prev => ({
      ...prev,
      skills: updatedSkills
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-purple-100 text-purple-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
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
                <h1 className="text-xl font-bold text-gray-900">Welcome, {user?.name}</h1>
                <p className="text-gray-500 text-sm">
                  Rating: ⭐ {user?.rating?.toFixed(1) || 'New'}
                  {!user?.verified && <span className="ml-2 text-red-500">(Verification Pending)</span>}
                </p>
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
        {!user?.verified && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-yellow-600 mr-3" />
              <div>
                <h3 className="font-medium text-yellow-800">Account Verification Pending</h3>
                <p className="text-yellow-700 text-sm">
                  Your account is under review. You'll be able to receive job requests once verified by our admin team.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <nav className="bg-white rounded-lg shadow-sm p-4">
              <ul className="space-y-2">
                {[
                  { id: 'jobs', label: 'Available Jobs', icon: Calendar },
                  { id: 'active', label: 'Active Jobs', icon: Clock },
                  { id: 'completed', label: 'Completed', icon: CheckCircle },
                  { id: 'availability', label: 'Availability', icon: Calendar },
                  { id: 'documents', label: 'Documents', icon: Settings },
                  { id: 'profile', label: 'Profile', icon: Settings }
                ].map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        activeTab === item.id
                          ? 'bg-green-50 text-green-600'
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
                  <span className="text-gray-600 text-sm">Pending Jobs</span>
                  <span className="font-semibold text-yellow-600">{pendingJobs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Active Jobs</span>
                  <span className="font-semibold text-blue-600">{activeJobs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Completed</span>
                  <span className="font-semibold text-green-600">{completedJobs.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeTab === 'jobs' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Jobs</h2>
                  <div className="space-y-4">
                    {pendingJobs.map((booking) => (
                      <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold capitalize text-gray-900 mb-2">
                              {booking.serviceType.replace('-', ' ')}
                            </h3>
                            <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                              <div>📅 {booking.date} at {booking.time}</div>
                              <div>📱 {booking.customerPhone}</div>
                              <div className="md:col-span-2">📍 {booking.customerAddress}</div>
                            </div>
                            {booking.notes && (
                              <div className="bg-gray-50 p-3 rounded text-sm">
                                <strong>Notes:</strong> {booking.notes}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-green-600 mb-2">
                              ₹{booking.price}
                            </div>
                            {user?.verified && (
                              <button
                                onClick={() => handleAcceptJob(booking.id)}
                                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
                              >
                                Accept Job
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {pendingJobs.length === 0 && (
                      <p className="text-gray-500 text-center py-8">No jobs available at the moment</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'active' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Active Jobs</h2>
                  <div className="space-y-4">
                    {activeJobs.map((booking) => (
                      <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold capitalize text-gray-900">
                                {booking.serviceType.replace('-', ' ')}
                              </h3>
                              <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                                {booking.status}
                              </span>
                              {booking.invoice && (
                                <span className={`px-2 py-1 text-xs rounded-full ${booking.invoice.paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                  {booking.invoice.paid ? 'Invoice Paid' : 'Invoice Unpaid'}
                                </span>
                              )}
                            </div>
                            <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                              <div>📅 {booking.date} at {booking.time}</div>
                              <div>👤 {booking.customerName}</div>
                              <div>📱 {booking.customerPhone}</div>
                              <div className="md:col-span-2">📍 {booking.customerAddress}</div>
                            </div>
                          </div>
                          <div className="text-right space-y-2">
                            <div className="text-xl font-bold text-green-600">
                              ₹{getDisplayTotal(booking).toLocaleString()}
                            </div>
                            {booking.status === 'confirmed' && !booking.enRoute && (
                              <button
                                onClick={() => {
                                  updateBooking(booking.id, { enRoute: true });
                                  addToast({ type: 'info', title: 'On the way', message: 'Technician is on the way to customer location' });
                                }}
                                className="block bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-900 transition-colors text-sm mb-2"
                              >
                                Way To Destination
                              </button>
                            )}
                            {booking.enRoute && !booking.reached && (
                              <button
                                onClick={() => {
                                  updateBooking(booking.id, { reached: true, status: 'in-progress' });
                                  addToast({ type: 'success', title: 'Destination Reached', message: 'Technician has reached the customer location' });
                                }}
                                className="block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                              >
                                Destination Reached
                              </button>
                            )}
                            {booking.status === 'in-progress' && (
                              <button
                                onClick={() => handleUpdateStatus(booking.id, 'completed')}
                                className="block bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
                              >
                                Complete Job
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {activeJobs.length === 0 && (
                      <p className="text-gray-500 text-center py-8">No active jobs</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Completed Jobs</h2>
                  <div className="space-y-4">
                    {completedJobs.map((booking) => (
                      <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold capitalize text-gray-900 mb-2">
                              {booking.serviceType.replace('-', ' ')}
                            </h3>
                            <div className="text-sm text-gray-600 mb-2">
                              📅 {booking.date} | 👤 {booking.customerName}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-green-600">
                              ₹{getDisplayTotal(booking).toLocaleString()}
                            </div>
                            <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">
                              Completed
                            </span>
                          </div>
                        </div>

                        {/* Invoice area after completion */}
                        {booking.invoice?.paid || paidJustSetByBookingId[booking.id] ? (
                          <div className="bg-green-50 border border-green-200 rounded p-3 mt-3 text-green-800 text-sm">
                            Invoice Paid • {booking.invoice?.paidAt ? new Date(booking.invoice.paidAt).toLocaleString() : ''}
                          </div>
                        ) : (
                          <div className="bg-gray-50 rounded p-3 mt-3">
                            {/* Show invoice items if invoice exists, otherwise show draft */}
                            {booking.invoice ? (
                              <div className="space-y-2">
                                <div className="flex justify-between items-center mb-2">
                                  <div className="font-medium text-gray-800">Invoice Details</div>
                                  <button
                                    onClick={() => {
                                      ensureDraft(booking.id);
                                      // Toggle between view and edit mode
                                      setInvoiceDraft(prev => ({
                                        ...prev,
                                        [booking.id]: { 
                                          ...prev[booking.id],
                                          editing: !prev[booking.id]?.editing
                                        }
                                      }));
                                    }}
                                    className="text-blue-600 hover:text-blue-700 text-sm flex items-center"
                                  >
                                    <Edit className="h-4 w-4 mr-1" />
                                    {invoiceDraft[booking.id]?.editing ? 'View' : 'Edit'}
                                  </button>
                                </div>
                                
                                {invoiceDraft[booking.id]?.editing ? (
                                  // Edit mode - show editable fields
                                  <>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="text-sm text-gray-600">Items</div>
                                      <button
                                        onClick={() => {
                                          const currentItems = invoiceDraft[booking.id]?.items || [];
                                          if (currentItems.length < 5) {
                                            setInvoiceDraft(prev => ({
                                              ...prev,
                                              [booking.id]: { 
                                                ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), 
                                                items: [...currentItems, { description: 'Service Charge', quantity: 1, unitPrice: 0 }] 
                                              }
                                            }));
                                          }
                                        }}
                                        disabled={(invoiceDraft[booking.id]?.items || []).length >= 5}
                                        className={`text-sm flex items-center ${(invoiceDraft[booking.id]?.items || []).length >= 5 ? 'text-gray-400 cursor-not-allowed' : 'text-blue-600 hover:text-blue-700'}`}
                                      >
                                        <Plus className="h-4 w-4 mr-1" /> Add Item
                                      </button>
                                    </div>
                                    {(invoiceDraft[booking.id]?.items || []).map((it, idx) => (
                                      <div key={idx} className="grid grid-cols-12 gap-2 items-center mb-2">
                                        <input className="col-span-6 px-2 py-1 border rounded" value={it.description} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, description: e.target.value } : x) }}))} />
                                        <input type="number" className="col-span-2 px-2 py-1 border rounded" value={it.quantity} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, quantity: Number(e.target.value) } : x) }}))} />
                                        <input type="number" className="col-span-3 px-2 py-1 border rounded" value={it.unitPrice} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, unitPrice: Number(e.target.value) } : x) }}))} />
                                        <div className="col-span-1 text-right text-sm text-gray-600">₹{(it.quantity * it.unitPrice).toLocaleString()}</div>
                                      </div>
                                    ))}
                                    <div className="grid grid-cols-12 gap-2 mt-2 text-sm">
                                      <div className="col-span-8 text-right text-gray-700">Platform Fee</div>
                                      <input type="number" className="col-span-4 px-2 py-1 border rounded" value={invoiceDraft[booking.id]?.platformFee ?? 49} onChange={e => setInvoiceDraft(prev => ({ ...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), platformFee: Number(e.target.value) } }))} />
                                    </div>
                                    <div className="flex justify-end mt-3">
                                      <button onClick={() => saveInvoice(booking.id)} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm inline-flex items-center">
                                        <Receipt className="h-4 w-4 mr-2"/>Update Invoice
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  // View mode - show read-only invoice details
                                  <>
                                {booking.invoice.items.map((item, idx) => (
                                  <div key={idx} className="flex justify-between text-sm">
                                    <span>{item.description} (Qty: {item.quantity})</span>
                                    <span>₹{(item.quantity * item.unitPrice).toLocaleString()}</span>
                                  </div>
                                ))}
                                <div className="flex justify-between text-sm border-t pt-2">
                                  <span>Platform Fee:</span>
                                  <span>₹{booking.invoice.platformFee}</span>
                                </div>
                                <div className="flex justify-between text-sm font-semibold">
                                  <span>Total:</span>
                                  <span>₹{booking.invoice.total}</span>
                                </div>
                                <div className="text-center text-sm text-gray-600 mt-2">
                                  Waiting for customer payment...
                                </div>
                                  </>
                                )}
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between mb-2">
                                  <div className="font-medium text-gray-800 flex items-center"><IndianRupee className="h-4 w-4 mr-1" /> Invoice Items</div>
                              <button
                                onClick={() => {
                                  ensureDraft(booking.id);
                                  const currentItems = invoiceDraft[booking.id]?.items || [];
                                  if (currentItems.length < 5) {
                                    setInvoiceDraft(prev => ({
                                      ...prev,
                                      [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: [...currentItems, { description: 'Service Charge', quantity: 1, unitPrice: 0 }] }
                                    }));
                                  }
                                }}
                                disabled={(invoiceDraft[booking.id]?.items || []).length >= 5}
                                className={`text-sm flex items-center ${(invoiceDraft[booking.id]?.items || []).length >= 5 ? 'text-gray-400 cursor-not-allowed' : 'text-blue-600 hover:text-blue-700'}`}
                              >
                                <Plus className="h-4 w-4 mr-1" /> Add Item
                              </button>
                            </div>
                            {(invoiceDraft[booking.id]?.items || []).map((it, idx) => (
                              <div key={idx} className="grid grid-cols-12 gap-2 items-center mb-2">
                                <input className="col-span-6 px-2 py-1 border rounded" value={it.description} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, description: e.target.value } : x) }}))} />
                                <input type="number" className="col-span-2 px-2 py-1 border rounded" value={it.quantity} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, quantity: Number(e.target.value) } : x) }}))} />
                                <input type="number" className="col-span-3 px-2 py-1 border rounded" value={it.unitPrice} onChange={e => setInvoiceDraft(prev => ({...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), items: prev[booking.id].items.map((x,i)=> i===idx ? { ...x, unitPrice: Number(e.target.value) } : x) }}))} />
                                <div className="col-span-1 text-right text-sm text-gray-600">₹{(it.quantity * it.unitPrice).toLocaleString()}</div>
                              </div>
                            ))}
                            <div className="grid grid-cols-12 gap-2 mt-2 text-sm">
                              <div className="col-span-8 text-right text-gray-700">Platform Fee</div>
                              <input type="number" className="col-span-4 px-2 py-1 border rounded" value={invoiceDraft[booking.id]?.platformFee ?? 49} onChange={e => setInvoiceDraft(prev => ({ ...prev, [booking.id]: { ...(prev[booking.id] || { items: [], platformFee: 49, taxPct: 0 }), platformFee: Number(e.target.value) } }))} />
                            </div>
                            <div className="flex justify-end mt-3 space-x-2">
                              {/* Show Save/Update Invoice button */}
                                <button onClick={() => saveInvoice(booking.id)} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm inline-flex items-center">
                                <Receipt className="h-4 w-4 mr-2"/>{booking.invoice ? 'Update Invoice' : 'Save Invoice'}
                                </button>
                              
                              {/* Show Payment Successful button only if invoice exists and is paid */}
                              {booking.invoice && (booking.invoice.paid || paidJustSetByBookingId[booking.id]) && (
                                <button
                                  onClick={async () => {
                                    const draft = invoiceDraft[booking.id] || { items: [{ description: 'Service Charge', quantity: 1, unitPrice: 0 }], platformFee: 49, taxPct: 0 };
                                    const totals = computeTotals(draft);
                                    await createOrUpdateInvoice(booking.id, {
                                      items: draft.items,
                                      subtotal: totals.subtotal,
                                      platformFee: totals.platformFee,
                                      tax: totals.tax,
                                      total: totals.total,
                                      currency: 'INR'
                                    });
                                    await markInvoicePaid(booking.id, 'cash');
                                    setPaidJustSetByBookingId(prev => ({ ...prev, [booking.id]: true }));
                                  }}
                                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm"
                                >
                                  Payment Successful
                                </button>
                              )}
                            </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {completedJobs.length === 0 && (
                      <p className="text-gray-500 text-center py-8">No completed jobs yet</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'availability' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Manage Availability</h2>
                  <AvailabilityManager />
                </div>
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Document Verification</h2>
                  <DocumentUpload />
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Profile</h2>
                    {!isEditingProfile ? (
                      <button
                        onClick={handleEditProfile}
                        className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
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
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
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
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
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
                      <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
                      {isEditingProfile ? (
                        <div className="grid grid-cols-2 gap-2">
                          {availableSkills.map((skill) => (
                            <label key={skill} className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={profileForm.skills.includes(skill)}
                                onChange={() => handleSkillChange(skill)}
                                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                              />
                              <span className="text-sm capitalize">{skill}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {user?.skills?.map((skill) => (
                            <span
                              key={skill}
                              className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm capitalize"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                      <div className="flex items-center space-x-2">
                        <Star className="h-5 w-5 text-yellow-400 fill-current" />
                        <span className="text-lg font-semibold">
                          {user?.rating?.toFixed(1) || 'New Technician'}
                        </span>
                      </div>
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

export default TechnicianDashboard;