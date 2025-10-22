import React, { useState } from 'react';
import { MapPin, CreditCard } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import api from '../../services/api';

interface ServiceBookingProps {
  onBookingSuccess?: () => void;
}

const ServiceBooking: React.FC<ServiceBookingProps> = ({ onBookingSuccess }) => {
  const [selectedService, setSelectedService] = useState('');
  const [selectedTechnician, setSelectedTechnician] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const { services, addBooking, getTechnicians, markInvoicePaid, createOrUpdateInvoice } = useData() as any;
  const { user } = useAuth();
  const { addToast } = useToast();

  const availableTechnicians = getTechnicians().filter(tech => 
    tech.verified && tech.skills?.includes(selectedService)
  );



  const validateBooking = () => {
    if (!selectedService) {
      addToast({
        type: 'error',
        title: 'Service Required',
        message: 'Please select a service'
      });
      return false;
    }



    if (!address.trim()) {
      addToast({
        type: 'error',
        title: 'Address Required',
        message: 'Please provide service address'
      });
      return false;
    }



    return true;
  };

  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (document.getElementById('razorpay-checkout-js')) return resolve(true);
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-js';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const openRazorpay = async (
    amountPaise: number,
    bookingId: string,
    description: string,
    onPaid?: () => void
  ) => {
    try {
      console.log('Loading Razorpay script...');
      const ok = await loadRazorpay();
      if (!ok) {
        addToast({ type: 'error', title: 'Payment Error', message: 'Failed to load payment SDK.' });
        return false;
      }
      
      console.log('Creating Razorpay order...');
      const order = await api.createRazorpayOrder(amountPaise, `booking_${bookingId}`, undefined, bookingId);
      console.log('Order created:', order);
      
      // Check if it's a mock order
      if (order.id.startsWith('order_mock_')) {
        console.log('Using mock payment flow - showing popup for testing');
        
        // For mock orders, show a custom payment modal instead of Razorpay
        // This avoids the 401 authentication error
        const showMockPaymentModal = () => {
          const modal = document.createElement('div');
          modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
          `;
          
          modal.innerHTML = `
            <div style="
              background: white;
              padding: 30px;
              border-radius: 10px;
              max-width: 400px;
              width: 90%;
              text-align: center;
              box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            ">
              <h3 style="margin: 0 0 20px 0; color: #333;">Payment Required</h3>
              <div style="margin: 20px 0;">
                <div style="font-size: 24px; font-weight: bold; color: #2563EB;">₹49</div>
                <div style="color: #666; margin-top: 5px;">Booking Confirmation Fee</div>
              </div>
              <div style="margin: 20px 0; padding: 15px; background: #f0f9ff; border-radius: 8px; border-left: 4px solid #2563EB;">
                <div style="font-weight: bold; color: #2563EB;">Mock Payment Mode</div>
                <div style="font-size: 14px; color: #666; margin-top: 5px;">
                  This is a test payment. In production, you would see real payment options.
                </div>
              </div>
              <div style="display: flex; gap: 10px; margin-top: 20px;">
                <button id="mock-pay-success" style="
                  flex: 1;
                  padding: 12px;
                  background: #10b981;
                  color: white;
                  border: none;
                  border-radius: 6px;
                  cursor: pointer;
                  font-weight: bold;
                ">Pay Now (Success)</button>
                <button id="mock-pay-cancel" style="
                  flex: 1;
                  padding: 12px;
                  background: #6b7280;
                  color: white;
                  border: none;
                  border-radius: 6px;
                  cursor: pointer;
                ">Cancel</button>
              </div>
            </div>
          `;
          
          document.body.appendChild(modal);
          
          // Handle success
          modal.querySelector('#mock-pay-success')?.addEventListener('click', async () => {
            try {
              await markInvoicePaid(bookingId, 'razorpay');
              addToast({ type: 'success', title: 'Payment Successful', message: 'Booking fee paid. Booking confirmed. (Mock Payment)' });
              if (onPaid) onPaid();
            } catch (e) {
              addToast({ type: 'error', title: 'Payment Update Failed', message: 'Could not update booking status.' });
            }
            document.body.removeChild(modal);
          });
          
          // Handle cancel
          modal.querySelector('#mock-pay-cancel')?.addEventListener('click', () => {
            addToast({ type: 'info', title: 'Payment Cancelled', message: 'Payment was cancelled. Booking remains pending.' });
            document.body.removeChild(modal);
          });
          
          // Handle backdrop click
          modal.addEventListener('click', (e) => {
            if (e.target === modal) {
              addToast({ type: 'info', title: 'Payment Cancelled', message: 'Payment was cancelled. Booking remains pending.' });
              document.body.removeChild(modal);
            }
          });
        };
        
        // Show the mock payment modal
        showMockPaymentModal();
        return true;
      }
      
      const envKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
      if (!envKey) {
        console.error('❌ VITE_RAZORPAY_KEY_ID not found in environment variables!');
        addToast({ type: 'error', title: 'Configuration Error', message: 'Payment system not configured. Please contact support.' });
        return false;
      }
      const key = envKey;
      
      // Check if Razorpay is available
      if (typeof (window as any).Razorpay === 'undefined') {
        console.error('Razorpay not available on window object');
        addToast({ type: 'error', title: 'Payment Error', message: 'Payment system not available. Please refresh and try again.' });
        return false;
      }
      
      const options: any = {
        key,
        amount: amountPaise,
        currency: 'INR',
        name: 'TrustServe',
        description,
        order_id: order.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        handler: async (response: any) => {
          console.log('Payment response:', response);
          try {
            // Verify signature on server
            const verify = await api.verifyRazorpaySignature(response);
            if (!verify?.valid) throw new Error('Signature invalid');
            
            // Payment verified, but don't mark as paid yet - wait for webhook
            addToast({ type: 'success', title: 'Payment Successful', message: 'Payment processed. Booking will be confirmed shortly.' });
            
            // Show success but don't mark as paid - webhook will handle that
            if (onPaid) onPaid();
          } catch (e) {
            console.error('Payment verification error:', e);
            addToast({ type: 'error', title: 'Payment Update Failed', message: 'Could not verify payment.' });
          }
        },
        modal: {
          ondismiss: () => {
            console.log('Payment modal dismissed');
            addToast({ type: 'info', title: 'Payment Cancelled', message: 'Payment was cancelled. Booking remains pending.' });
          }
        },
        theme: { color: '#2563EB' }
      };
      
      console.log('Opening Razorpay popup with options:', options);
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
      return true;
    } catch (error) {
      console.error('Razorpay error:', error);
      addToast({ type: 'error', title: 'Payment Error', message: 'Failed to open payment. Please try again.' });
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateBooking()) {
      return;
    }

    setLoading(true);

    const booking = {
      customerId: user!.id,
      technicianId: selectedTechnician,
      serviceType: selectedService,
      date: new Date().toISOString().split('T')[0],
      time: '09:00',
      status: 'pending' as const,
      customerName: user!.name,
      customerPhone: user!.phone || '',
      customerAddress: address,
      notes,
      price: services.find(s => s.id === selectedService)?.basePrice
    };

    try {
      // Create booking first
      const bookingId = await addBooking(booking);
      
      // Create invoice for booking fee
      await createOrUpdateInvoice(bookingId, [
        {
          description: 'Booking Confirmation Fee',
          quantity: 1,
          unitPrice: 49
        }
      ], 49, 49, 0, 49);

      // Open Razorpay for booking fee payment
      const paymentOpened = await openRazorpay(
        4900, // ₹49 in paise
        bookingId,
        'Booking Confirmation Fee',
        () => {
          // Payment successful callback
          setLoading(false);
          setSuccess(true);
          addToast({ type: 'success', title: 'Booking Confirmed', message: 'Your booking has been confirmed successfully!' });
          
          // Navigate to bookings after successful payment
          if (onBookingSuccess) onBookingSuccess();
          
          // Reset form
          setTimeout(() => {
            setSuccess(false);
            setSelectedService('');
            setSelectedTechnician('');
            setAddress('');
            setNotes('');
          }, 2000);
        }
      );

      // If payment popup didn't open, reset loading state
      if (!paymentOpened) {
        setLoading(false);
        addToast({ 
          type: 'error', 
          title: 'Payment Failed', 
          message: 'Could not open payment. Please try again.' 
        });
      }
    } catch (error) {
      console.error('Booking creation error:', error);
      setLoading(false);
      addToast({ 
        type: 'error', 
        title: 'Booking Failed', 
        message: 'Failed to create booking. Please try again.' 
      });
    }
  };

  if (success) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Booking Confirmed!</h3>
        <p className="text-gray-600">We'll assign a technician and send you confirmation details shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Service Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Select Service
        </label>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((service) => (
            <button
              key={service.id}
              type="button"
              onClick={() => setSelectedService(service.id)}
              className={`p-4 rounded-lg border-2 transition-all text-left hover:shadow-md ${
                selectedService === service.id
                  ? 'border-blue-600 bg-blue-50 shadow-md'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-2xl mb-2">{service.icon}</div>
              <h3 className="font-semibold text-gray-900">{service.name}</h3>
              <p className="text-sm text-gray-600 mb-2">{service.description}</p>
              <p className="text-lg font-bold text-blue-600">₹{service.basePrice}</p>
            </button>
          ))}
        </div>
      </div>

      {selectedService && (
        <>
          {/* Technician Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Technician
            </label>
            {availableTechnicians.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableTechnicians.map((technician) => (
                  <button
                    key={technician.id}
                    type="button"
                    onClick={() => setSelectedTechnician(technician.id)}
                    className={`p-4 rounded-lg border-2 transition-all text-left hover:shadow-md ${
                      selectedTechnician === technician.id
                        ? 'border-blue-600 bg-blue-50 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-lg font-semibold text-blue-600">
                          {technician.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{technician.name}</h4>
                        <div className="flex items-center space-x-1">
                          <span className="text-yellow-400">⭐</span>
                          <span className="text-sm text-gray-600">
                            {technician.rating?.toFixed(1) || 'New'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      <p className="mb-2">Skills: {technician.skills?.join(', ')}</p>
                      <p className="text-green-600 font-medium">✓ Verified Professional</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-lg">
                <p className="text-gray-600 mb-2">No verified technicians available for this service</p>
                <p className="text-sm text-gray-500">Please try a different service or check back later</p>
              </div>
            )}
          </div>

          {selectedTechnician && (
            <>
              {/* Address */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="inline h-4 w-4 mr-2" />
                  Service Address
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your service address"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              {/* Additional Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any specific requirements or details..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Price Summary */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-2">Booking Summary</h4>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Service</span>
                  <span className="font-medium capitalize">{selectedService.replace('-', ' ')}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Technician</span>
                  <span className="font-medium">{availableTechnicians.find(t => t.id === selectedTechnician)?.name}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Service Fee</span>
                  <span className="font-medium">₹{services.find(s => s.id === selectedService)?.basePrice}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Booking Fee</span>
                  <span className="font-medium">₹49</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="font-semibold text-gray-900">Pay Now</span>
                  <span className="font-bold text-blue-600 text-lg">₹49</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Service fee will be paid after completion</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                title="Pay ₹49 to confirm booking"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Pay ₹49 & Confirm Booking
                  </>
                )}
              </button>
            </>
          )}
        </>
      )}
    </form>
  );
};

export default ServiceBooking;