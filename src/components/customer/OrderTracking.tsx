import React from 'react';
import { CheckCircle, Clock, MapPin, Wrench, User, Truck, Receipt, IndianRupee } from 'lucide-react';
import { Booking, useData } from '../../contexts/DataContext';

interface OrderTrackingProps {
  booking: Booking;
}

const OrderTracking: React.FC<OrderTrackingProps> = ({ booking }) => {
  const { markInvoicePaid } = useData() as any;
  const getStatusSteps = () => {
    const steps = [
      {
        id: 'request-sent',
        title: 'Service request sent',
        description: 'Your service request has been submitted',
        icon: Clock,
        status: 'completed'
      },
      {
        id: 'technician-accepted',
        title: 'Technician accepted your request',
        description: 'A qualified technician has accepted your job',
        icon: User,
        status: booking.technicianId ? 'completed' : 'pending'
      },
      {
        id: 'technician-on-way',
        title: 'Technician on the way',
        description: 'Technician is traveling to your location',
        icon: Truck,
        status: booking.enRoute || booking.status === 'in-progress' || booking.status === 'completed' ? 'completed' : 'pending'
      },
      {
        id: 'technician-reached',
        title: 'Technician reached location',
        description: 'Technician has arrived at your location',
        icon: MapPin,
        status: booking.reached || booking.status === 'in-progress' || booking.status === 'completed' ? 'completed' : 'pending'
      },
      {
        id: 'service-completed',
        title: 'Service completed',
        description: 'Service has been successfully completed',
        icon: Wrench,
        status: booking.status === 'completed' ? 'completed' : 'pending'
      }
    ];

    return steps;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'pending':
        return 'text-gray-400 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-400 bg-gray-50 border-gray-200';
    }
  };

  const getIconColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'pending':
        return 'text-gray-400';
      default:
        return 'text-gray-400';
    }
  };

  const steps = getStatusSteps();

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Order Tracking</h3>
      
      <div className="space-y-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isLast = index === steps.length - 1;
          
          return (
            <div key={step.id} className="relative">
              <div className={`flex items-start space-x-4 p-4 rounded-lg border-2 transition-all duration-300 ${getStatusColor(step.status)}`}>
                <div className={`flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center ${getStatusColor(step.status)}`}>
                  {step.status === 'completed' ? (
                    <CheckCircle className={`h-5 w-5 ${getIconColor(step.status)}`} />
                  ) : (
                    <Icon className={`h-5 w-5 ${getIconColor(step.status)}`} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-medium ${step.status === 'completed' ? 'text-green-800' : 'text-gray-500'}`}>
                    {step.title}
                  </h4>
                  <p className={`text-xs mt-1 ${step.status === 'completed' ? 'text-green-600' : 'text-gray-400'}`}>
                    {step.description}
                  </p>
                  {step.status === 'completed' && (
                    <div className="mt-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Completed
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Connecting line */}
              {!isLast && (
                <div className="absolute left-5 top-14 w-0.5 h-8 bg-gray-200"></div>
              )}
            </div>
          );
        })}
      </div>

      {/* Current Status Summary */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h4 className="text-sm font-medium text-blue-900 mb-2">Current Status</h4>
        <p className="text-sm text-blue-700">
          {booking.status === 'pending' && 'Waiting for technician to accept your request'}
          {booking.status === 'confirmed' && 'Technician is on the way to your location'}
          {booking.status === 'in-progress' && 'Technician is currently working on your service'}
          {booking.status === 'completed' && 'Service has been successfully completed'}
          {booking.status === 'cancelled' && 'This booking has been cancelled'}
        </p>
      </div>

      {/* Invoice Summary */}
      {booking.invoice ? (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Receipt className="h-5 w-5 text-gray-700" />
              <h4 className="text-sm font-medium text-gray-900">Invoice</h4>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full ${booking.invoice.paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {booking.invoice.paid ? 'Paid' : 'Unpaid'}
            </span>
          </div>
          <div className="text-sm text-gray-700">
            <details>
              <summary className="flex justify-between cursor-pointer select-none py-1">
                <span>Subtotal</span>
                <span>₹{booking.invoice.subtotal.toLocaleString()}</span>
              </summary>
              <div className="mt-2 pl-2">
                {(booking.invoice.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs text-gray-600">
                    <span>{it.description} × {it.quantity}</span>
                    <span>₹{(it.unitPrice * it.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </details>
            <div className="flex justify-between"><span>Platform Fee</span><span>₹{booking.invoice.platformFee.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>₹{booking.invoice.tax.toLocaleString()}</span></div>
            <div className="flex justify-between font-semibold border-t pt-2 mt-2"><span>Total</span><span className="text-blue-600">₹{booking.invoice.total.toLocaleString()}</span></div>
          </div>
          {/* Payment buttons intentionally omitted in this summary section */}
        </div>
      ) : (
        <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <div className="flex items-center space-x-2">
            <Receipt className="h-5 w-5 text-yellow-600" />
            <h4 className="text-sm font-medium text-yellow-900">No Invoice Available</h4>
          </div>
          <p className="text-sm text-yellow-700 mt-1">
            Invoice has not been generated yet. Please wait for the technician to complete the service and generate an invoice.
          </p>
        </div>
      )}

      {/* Estimated Time */}
      {booking.status !== 'completed' && booking.status !== 'cancelled' && (
        <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <h4 className="text-sm font-medium text-yellow-900 mb-2">Estimated Time</h4>
          <p className="text-sm text-yellow-700">
            {booking.status === 'pending' && 'Technician will respond within 30 minutes'}
            {booking.status === 'confirmed' && 'Technician will arrive within 1-2 hours'}
            {booking.status === 'in-progress' && 'Service completion time depends on the work required'}
          </p>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;
