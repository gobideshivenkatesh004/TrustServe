import React, { useState } from 'react';
import { MapPin, CreditCard } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

const ServiceBooking = () => {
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

    // Simulate API call and create booking
    setTimeout(() => {
      const bookingId = addBooking(booking);
      const total = booking.price || 49;
      // Create initial invoice for ₹49
      createOrUpdateInvoice(bookingId, {
        items: [{ description: `${selectedService} booking fee`, quantity: 1, unitPrice: total }],
        subtotal: total,
        platformFee: 0,
        tax: 0,
        total,
        currency: 'INR'
      });
      setLoading(false);
      setSuccess(true);
      
      addToast({
        type: 'success',
        title: 'Booking Confirmed!',
        message: 'Pay ₹49 to confirm your booking or complete later.'
      });
      
      // Reset form
      setTimeout(() => {
        setSuccess(false);
        setSelectedService('');
        setSelectedTechnician('');
        setAddress('');
        setNotes('');
      }, 2000);
    }, 800);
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
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="font-bold text-blue-600 text-lg">
                    ₹{services.find(s => s.id === selectedService)?.basePrice}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                title="Pay ₹49 service charge and confirm your booking"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-5 w-5 mr-2" />
                    Pay ₹49 & Confirm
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