import React, { useState } from 'react';
import { Star, Calendar, MapPin, Eye, User, Image, Video, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import OrderTracking from './OrderTracking';
import OrderDetails from './OrderDetails';

const BookingHistory = () => {
  const [selectedBooking, setSelectedBooking] = useState<string | null>(null);
  const [selectedBookingForTracking, setSelectedBookingForTracking] = useState<string | null>(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [uploadedVideos, setUploadedVideos] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const [videoPreviewUrls, setVideoPreviewUrls] = useState<string[]>([]);
  const { user } = useAuth();
  const { bookings, addFeedback, getTechnicians, feedback: feedbackList } = useData();
  
  const getCustomerDisplayAmount = (booking: any) => {
    if (booking.invoice) {
      return Number(booking.invoice.total || 0);
    }
    return Number(booking.price || 0);
  };

  const formatDateDDMMYYYY = (dateString: string) => {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getTechnicianName = (technicianId: string) => {
    const technicians = getTechnicians();
    const technician = technicians.find(t => t.id === technicianId);
    return technician ? technician.name : 'Unknown Technician';
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length + uploadedImages.length > 5) {
      alert('Maximum 5 images allowed');
      return;
    }

    // Check file sizes (5MB limit)
    const oversizedFiles = imageFiles.filter(file => file.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      alert('Some images are too large. Maximum size is 5MB per image.');
      return;
    }

    const newImages = [...uploadedImages, ...imageFiles];
    setUploadedImages(newImages);

    // Convert files to base64 for permanent storage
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
    
    if (videoFiles.length + uploadedVideos.length > 2) {
      alert('Maximum 2 videos allowed');
      return;
    }

    // Check file sizes (50MB limit)
    const oversizedFiles = videoFiles.filter(file => file.size > 50 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      alert('Some videos are too large. Maximum size is 50MB per video.');
      return;
    }

    const newVideos = [...uploadedVideos, ...videoFiles];
    setUploadedVideos(newVideos);

    // Convert files to base64 for permanent storage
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

  const userBookings = bookings
    .filter(booking => booking.customerId === user?.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSubmitReview = (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    const feedbackData = {
      bookingId,
      technicianId: booking?.technicianId || '',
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

  const handleSubmitFeedback = (bookingId: string) => {
    // Convert uploaded files to URLs for storage
    const imageUrls = imagePreviewUrls;
    const videoUrls = videoPreviewUrls;
    
    addFeedback({
      bookingId,
      customerId: user!.id,
      technicianId: bookings.find(b => b.id === bookingId)?.technicianId || '',
      rating,
      review,
      date: new Date().toISOString().split('T')[0],
      images: imageUrls,
      videos: videoUrls
    });
    setSelectedBooking(null);
    setRating(5);
    setReview('');
    setUploadedImages([]);
    setUploadedVideos([]);
    setImagePreviewUrls([]);
    setVideoPreviewUrls([]);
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
    <div className="space-y-4">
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

      {userBookings.map((booking) => (
        <div key={booking.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
          <div 
            className="flex justify-between items-start mb-4 cursor-pointer"
            onClick={() => setSelectedOrderDetails(booking.id)}
          >
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h3 className="text-lg font-semibold capitalize text-gray-900">
                  {booking.serviceType.replace('-', ' ')}
                </h3>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                  {booking.status}
                </span>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDateDDMMYYYY(booking.date)}</span>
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
              <div className="text-lg font-bold text-blue-600 mb-2">
                ₹{getCustomerDisplayAmount(booking)}
              </div>
              <div className="text-xs text-gray-500">
                Click to view details
              </div>
            </div>
          </div>

          {/* Existing Feedback (if any) */}
          {feedbackList.find(f => f.bookingId === booking.id) && (
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium text-gray-900 mb-2">Your Review</h4>
              {(() => {
                const fb = feedbackList.find(f => f.bookingId === booking.id)!;
                return (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-1">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className={`text-lg ${i <= fb.rating ? 'text-yellow-400' : 'text-gray-300'}`}>⭐</span>
                      ))}
                      <span className="text-sm text-gray-600">({fb.rating}/5)</span>
                    </div>
                    <p className="text-gray-700 text-sm">{fb.review}</p>
                    {(fb.images && fb.images.length > 0) && (
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {fb.images.map((url, idx) => (
                          <img key={idx} src={url} alt={`Image ${idx+1}`} className="w-full h-20 object-cover rounded border" onError={(e)=>{(e.currentTarget as HTMLImageElement).style.display='none';}} />
                        ))}
                      </div>
                    )}
                    {(fb.videos && fb.videos.length > 0) && (
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {fb.videos.map((url, idx) => (
                          <video key={idx} src={url} controls className="w-full h-20 object-cover rounded border" onError={(e)=>{(e.currentTarget as HTMLVideoElement).style.display='none';}} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Feedback Form */}
          {selectedBooking === booking.id && (
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium text-gray-900 mb-3">Rate your experience</h4>
              
              {/* Rating Stars */}
              <div className="flex items-center space-x-1 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className={`p-1 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
                  >
                    <Star className="h-6 w-6 fill-current" />
                  </button>
                ))}
                <span className="ml-2 text-sm text-gray-600">({rating}/5)</span>
              </div>

              {/* Review Text */}
              <div className="mb-4">
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share your experience with this service..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Image Upload */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Image className="h-4 w-4 mr-2" />
                  Upload Images (Max 5)
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Supported formats: JPG, PNG, GIF. Max file size: 5MB per image.
                </p>
                
                {/* Image Previews */}
                {imagePreviewUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {imagePreviewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg border"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video Upload */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Video className="h-4 w-4 mr-2" />
                  Upload Videos (Max 2)
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    onChange={handleVideoUpload}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Supported formats: MP4, MOV, AVI. Max file size: 50MB per video.
                </p>
                
                {/* Video Previews */}
                {videoPreviewUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {videoPreviewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <video
                          src={url}
                          controls
                          className="w-full h-32 object-cover rounded-lg border"
                        />
                        <button
                          type="button"
                          onClick={() => removeVideo(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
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
                  onClick={() => handleSubmitFeedback(booking.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  Submit Review
                </button>
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      {userBookings.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings yet</h3>
          <p className="text-gray-600">Your booking history will appear here once you book a service.</p>
        </div>
      )}
    </div>
  );
};

export default BookingHistory;