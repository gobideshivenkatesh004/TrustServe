import React, { useState } from 'react';
import { ArrowLeft, Star, Eye, Calendar, Clock, MapPin, User, Image, Video, Upload, Edit, IndianRupee } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import api from '../../services/api';
import OrderTracking from './OrderTracking';

interface OrderDetailsProps {
  bookingId: string;
  onBack: () => void;
}

const OrderDetails: React.FC<OrderDetailsProps> = ({ bookingId, onBack }) => {
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [uploadedVideos, setUploadedVideos] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const [videoPreviewUrls, setVideoPreviewUrls] = useState<string[]>([]);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const { user } = useAuth();
  const { bookings, addFeedback, updateFeedback, getTechnicians, feedback: feedbackList, markInvoicePaid } = useData() as any;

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

  const openRazorpay = async (amountPaise: number, orderLabel: string) => {
    const ok = await loadRazorpay();
    if (!ok) return false;
    const order = await api.createRazorpayOrder(amountPaise, orderLabel, undefined, booking!.id);
    
    // Check if it's a mock order
    if (order.id.startsWith('order_mock_')) {
      console.log('Using mock payment flow for invoice');
      // For mock orders, simulate successful payment
      setTimeout(async () => {
        await markInvoicePaid(booking!.id, 'card');
      }, 1000);
      return true;
    }
    
    const envKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
    if (!envKey) {
      console.error('❌ VITE_RAZORPAY_KEY_ID not found in environment variables!');
      addToast({ type: 'error', title: 'Configuration Error', message: 'Payment system not configured. Please contact support.' });
      return false;
    }
    const key = envKey;
    console.log('Razorpay key (OrderDetails):', key, 'env:', envKey ? 'present' : 'missing');
    const rzp = new (window as any).Razorpay({
      key,
      amount: amountPaise,
      currency: 'INR',
      name: 'TrustServe',
      description: 'Invoice Payment',
      order_id: order.id,
      handler: async (response: any) => {
        const verify = await api.verifyRazorpaySignature(response);
        if (!verify?.valid) return;
        await markInvoicePaid(booking!.id, 'card');
      },
      theme: { color: '#2563EB' }
    });
    rzp.open();
    return true;
  };

  const booking = bookings.find(b => b.id === bookingId);
  
  // Debug logging
  console.log('OrderDetails - Booking found:', booking?.id);
  console.log('OrderDetails - Booking invoice:', booking?.invoice);
  console.log('OrderDetails - Invoice paid status:', booking?.invoice?.paid);
  console.log('OrderDetails - Payment method:', booking?.invoice?.paymentMethod);
  
  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h2>
          <button
            onClick={onBack}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const getTechnicianName = (technicianId: string) => {
    const technicians = getTechnicians();
    const technician = technicians.find(t => t.id === technicianId);
    return technician ? technician.name : 'Unknown Technician';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length + uploadedImages.length > 5) {
      alert('Maximum 5 images allowed');
      return;
    }

    const oversizedFiles = imageFiles.filter(file => file.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      alert('Some images are too large. Maximum size is 5MB per image.');
      return;
    }

    const newImages = [...uploadedImages, ...imageFiles];
    setUploadedImages(newImages);

    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImagePreviewUrls(prev => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const videoFiles = files.filter(file => file.type.startsWith('video/'));
    
    if (videoFiles.length + uploadedVideos.length > 3) {
      alert('Maximum 3 videos allowed');
      return;
    }

    const oversizedFiles = videoFiles.filter(file => file.size > 50 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      alert('Some videos are too large. Maximum size is 50MB per video.');
      return;
    }

    const newVideos = [...uploadedVideos, ...videoFiles];
    setUploadedVideos(newVideos);

    videoFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setVideoPreviewUrls(prev => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    const newImages = uploadedImages.filter((_, i) => i !== index);
    const newPreviewUrls = imagePreviewUrls.filter((_, i) => i !== index);
    setUploadedImages(newImages);
    setImagePreviewUrls(newPreviewUrls);
  };

  const removeVideo = (index: number) => {
    const newVideos = uploadedVideos.filter((_, i) => i !== index);
    const newPreviewUrls = videoPreviewUrls.filter((_, i) => i !== index);
    setUploadedVideos(newVideos);
    setVideoPreviewUrls(newPreviewUrls);
  };

  const handleSubmitReview = () => {
    const feedbackData = {
      bookingId,
      technicianId: booking.technicianId || '',
      rating,
      review,
      images: imagePreviewUrls,
      videos: videoPreviewUrls
    };
    
    addFeedback(feedbackData);
    setRating(5);
    setReview('');
    setUploadedImages([]);
    setUploadedVideos([]);
    setImagePreviewUrls([]);
    setVideoPreviewUrls([]);
  };

  const handleEditReview = () => {
    const existingFeedback = feedbackList.find(f => f.bookingId === bookingId);
    if (existingFeedback) {
      setRating(existingFeedback.rating);
      setReview(existingFeedback.review || '');
      setImagePreviewUrls(existingFeedback.images || []);
      setVideoPreviewUrls(existingFeedback.videos || []);
      setIsEditingReview(true);
    }
  };

  const handleUpdateReview = async () => {
    const existingFeedback = feedbackList.find(f => f.bookingId === bookingId);
    if (!existingFeedback) return;

    try {
      await updateFeedback(existingFeedback.id, {
        rating,
        review,
        images: imagePreviewUrls,
        videos: videoPreviewUrls
      });
      
      addToast({
        type: 'success',
        title: 'Review Updated',
        message: 'Your review has been updated successfully!'
      });
      
      setIsEditingReview(false);
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Failed to update your review. Please try again.'
      });
    }
  };

  const handleCancelEdit = () => {
    setIsEditingReview(false);
    setRating(5);
    setReview('');
    setUploadedImages([]);
    setUploadedVideos([]);
    setImagePreviewUrls([]);
    setVideoPreviewUrls([]);
  };

  const existingFeedback = feedbackList.find(f => f.bookingId === bookingId);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={onBack}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Orders</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Order Summary Card */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-2xl font-bold capitalize text-gray-900">
                  {booking.serviceType.replace('-', ' ')}
                </h1>
                <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(booking.status)}`}>
                  {booking.status}
                </span>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <span>{booking.date}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>{booking.time}</span>
                </div>
                <div className="flex items-center space-x-2 md:col-span-2">
                  <MapPin className="h-4 w-4" />
                  <span>{booking.customerAddress}</span>
                </div>
                {booking.technicianId && (
                  <div className="flex items-center space-x-2 md:col-span-2">
                    <User className="h-4 w-4" />
                    <span><span className="font-medium">Technician:</span> {getTechnicianName(booking.technicianId)}</span>
                  </div>
                )}
              </div>

              {booking.notes && (
                <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
                  <strong>Notes:</strong> {booking.notes}
                </div>
              )}
            </div>

            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600 mb-2">
                ₹{booking.invoice ? Math.max(Number(booking.invoice.total || 0) - 49, 0) : (booking.price || 0)}
              </div>
            </div>
          </div>
        </div>

        {/* Order Tracking Section */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h2 className="text-xl font-semibold text-blue-900 mb-4 flex items-center">
            <Eye className="h-5 w-5 mr-2" />
            Order Tracking
          </h2>
          <OrderTracking booking={booking} />
        </div>

        {/* Invoice Section - show only when unpaid */}
        {(() => {
          console.log('OrderDetails - Invoice section check:', {
            hasInvoice: !!booking.invoice,
            invoicePaid: booking.invoice?.paid,
            shouldShow: booking.invoice && !booking.invoice.paid
          });
          return booking.invoice && !booking.invoice.paid;
        })() && (
          <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <Eye className="h-5 w-5 mr-2" />
              Invoice Details
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 font-semibold text-lg">
                <span>Total:</span>
                <span>₹{Math.max(Number(booking.invoice.total || 0) - 49, 0)}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Booking Fee Paid:</span>
                <span>-₹49</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Platform Fee:</span>
                <span>₹{booking.invoice.platformFee}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Subtotal:</span>
                <span>₹{booking.invoice.subtotal}</span>
              </div>
              {booking.invoice.paid && (
                <div className="text-green-600 text-sm mt-3 p-3 bg-green-50 rounded">
                  ✓ Paid on {booking.invoice.paidAt ? new Date(booking.invoice.paidAt).toLocaleDateString() : 'N/A'}
                </div>
              )}
            </div>
            {!booking.invoice.paid && (
              <div className="mt-4 flex flex-wrap gap-3 items-center">
                <button onClick={() => markInvoicePaid(booking.id, 'cash')} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm">Cash</button>
                <button onClick={() => openRazorpay(Math.max(Number(booking.invoice.total || 0) - 49, 0) * 100, `invoice_${booking.id}`)} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm flex items-center"><IndianRupee className="h-4 w-4 mr-2" />Pay through UPI</button>
              </div>
            )}
          </div>
        )}

        {/* Paid Invoice Section - show when paid */}
        {booking.invoice && booking.invoice.paid && (
          <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
            <h2 className="text-xl font-semibold text-green-900 mb-4 flex items-center">
              <Eye className="h-5 w-5 mr-2" />
              Payment Confirmed
            </h2>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 text-green-800">
                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">✓</span>
                </div>
                <div>
                  <p className="font-semibold">Payment Successful</p>
                  <p className="text-sm">
                    Paid on {booking.invoice.paidAt ? new Date(booking.invoice.paidAt).toLocaleDateString() : 'N/A'} 
                    {booking.invoice.paymentMethod && ` via ${booking.invoice.paymentMethod.toUpperCase()}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Review Section for Completed Bookings */}
        {booking.status === 'completed' && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-green-900 mb-4 flex items-center">
              <Star className="h-5 w-5 mr-2" />
              Leave Review
            </h2>
            
            {existingFeedback && !isEditingReview ? (
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-green-900">Your Review</h3>
                  <button
                    onClick={handleEditReview}
                    className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 transition-colors text-sm"
                  >
                    <Edit className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="flex items-center mb-2">
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star} className={`text-xl ${star <= existingFeedback.rating ? 'text-yellow-400' : 'text-gray-300'}`}>
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="ml-2 text-sm text-gray-600">({existingFeedback.rating}/5)</span>
                </div>
                <p className="text-gray-700 mb-3">{existingFeedback.review}</p>
                {existingFeedback.images && existingFeedback.images.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                    {existingFeedback.images.map((img, index) => (
                      <img key={index} src={img} alt={`Review ${index + 1}`} className="w-full h-20 object-cover rounded" />
                    ))}
                  </div>
                )}
                {existingFeedback.videos && existingFeedback.videos.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {existingFeedback.videos.map((video, index) => (
                      <video key={index} src={video} controls className="w-full h-32 rounded" />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRating(star)}
                        className={`text-3xl ${star <= rating ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400 transition-colors`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Review</label>
                  <textarea
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Share your experience..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    rows={4}
                  />
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Upload Images (Optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                  {imagePreviewUrls.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                      {imagePreviewUrls.map((url, index) => (
                        <div key={index} className="relative">
                          <img src={url} alt={`Preview ${index + 1}`} className="w-full h-20 object-cover rounded" />
                          <button
                            onClick={() => removeImage(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Video Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Upload Videos (Optional)</label>
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    onChange={handleVideoUpload}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                  {videoPreviewUrls.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                      {videoPreviewUrls.map((url, index) => (
                        <div key={index} className="relative">
                          <video src={url} controls className="w-full h-32 rounded" />
                          <button
                            onClick={() => removeVideo(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={isEditingReview ? handleUpdateReview : handleSubmitReview}
                    className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    {isEditingReview ? 'Update Review' : 'Submit Review'}
                  </button>
                  {isEditingReview && (
                    <button
                      onClick={handleCancelEdit}
                      className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetails;
