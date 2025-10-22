import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

interface TimeSlot {
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

interface Availability {
  _id: string;
  date: string;
  timeSlots: TimeSlot[];
  isAvailable: boolean;
  notes?: string;
}

const AvailabilityManager: React.FC = () => {
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { user } = useAuth();
  const { addToast } = useToast();

  // Generate next 30 days
  const generateDateOptions = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push(date.toISOString().split('T')[0]);
    }
    return dates;
  };

  const dateOptions = generateDateOptions();

  // Default time slots
  const defaultTimeSlots = [
    { startTime: '09:00', endTime: '10:00', isBooked: false },
    { startTime: '10:00', endTime: '11:00', isBooked: false },
    { startTime: '11:00', endTime: '12:00', isBooked: false },
    { startTime: '14:00', endTime: '15:00', isBooked: false },
    { startTime: '15:00', endTime: '16:00', isBooked: false },
    { startTime: '16:00', endTime: '17:00', isBooked: false },
    { startTime: '17:00', endTime: '18:00', isBooked: false }
  ];

  useEffect(() => {
    fetchAvailabilities();
  }, []);

  const fetchAvailabilities = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/availability/my-availability', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAvailabilities(data);
      }
    } catch (error) {
      console.error('Error fetching availabilities:', error);
    }
  };

  const handleAddTimeSlot = () => {
    setTimeSlots([...timeSlots, { startTime: '09:00', endTime: '10:00', isBooked: false }]);
  };

  const handleRemoveTimeSlot = (index: number) => {
    setTimeSlots(timeSlots.filter((_, i) => i !== index));
  };

  const handleTimeSlotChange = (index: number, field: 'startTime' | 'endTime', value: string) => {
    const updatedSlots = [...timeSlots];
    updatedSlots[index][field] = value;
    setTimeSlots(updatedSlots);
  };

  const handleSaveAvailability = async () => {
    if (!selectedDate || timeSlots.length === 0) {
      addToast({
        type: 'error',
        title: 'Missing Information',
        message: 'Please select a date and add at least one time slot.'
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/availability/set-availability', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        },
        body: JSON.stringify({
          date: selectedDate,
          timeSlots,
          isAvailable,
          notes
        })
      });

      const result = await response.json();

      if (response.ok) {
        addToast({
          type: 'success',
          title: 'Availability Set',
          message: 'Your availability has been saved successfully.'
        });
        
        setSelectedDate('');
        setTimeSlots([]);
        setNotes('');
        setIsAvailable(true);
        fetchAvailabilities();
      } else {
        addToast({
          type: 'error',
          title: 'Save Failed',
          message: result.message || 'Failed to save availability.'
        });
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An error occurred while saving availability.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditAvailability = (availability: Availability) => {
    setEditingId(availability._id);
    setSelectedDate(availability.date);
    setTimeSlots(availability.timeSlots);
    setNotes(availability.notes || '');
    setIsAvailable(availability.isAvailable);
  };

  const handleUpdateAvailability = async () => {
    if (!editingId) return;

    setLoading(true);

    try {
      const response = await fetch(`http://localhost:5000/api/availability/${editingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        },
        body: JSON.stringify({
          timeSlots,
          isAvailable,
          notes
        })
      });

      const result = await response.json();

      if (response.ok) {
        addToast({
          type: 'success',
          title: 'Availability Updated',
          message: 'Your availability has been updated successfully.'
        });
        
        setEditingId(null);
        setSelectedDate('');
        setTimeSlots([]);
        setNotes('');
        setIsAvailable(true);
        fetchAvailabilities();
      } else {
        addToast({
          type: 'error',
          title: 'Update Failed',
          message: result.message || 'Failed to update availability.'
        });
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An error occurred while updating availability.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAvailability = async (id: string) => {
    if (!confirm('Are you sure you want to delete this availability?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/availability/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trustserve_token')}`
        }
      });

      if (response.ok) {
        addToast({
          type: 'success',
          title: 'Availability Deleted',
          message: 'Your availability has been deleted successfully.'
        });
        fetchAvailabilities();
      } else {
        addToast({
          type: 'error',
          title: 'Delete Failed',
          message: 'Failed to delete availability.'
        });
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An error occurred while deleting availability.'
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Add/Edit Availability */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {editingId ? 'Edit Availability' : 'Set Availability'}
        </h3>
        
        <div className="space-y-4">
          {/* Date Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Date
            </label>
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              disabled={!!editingId}
            >
              <option value="">Choose a date</option>
              {dateOptions.map((date) => (
                <option key={date} value={date}>
                  {formatDate(date)}
                </option>
              ))}
            </select>
          </div>

          {/* Availability Toggle */}
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              id="isAvailable"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="isAvailable" className="text-sm font-medium text-gray-700">
              Available on this date
            </label>
          </div>

          {/* Time Slots */}
          {isAvailable && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Available Time Slots
                </label>
                <button
                  onClick={handleAddTimeSlot}
                  className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Slot</span>
                </button>
              </div>

              {timeSlots.length === 0 && (
                <div className="text-center py-4 text-gray-500">
                  <Clock className="h-8 w-8 mx-auto mb-2" />
                  <p>No time slots added yet</p>
                  <p className="text-sm">Click "Add Slot" to add your available times</p>
                </div>
              )}

              <div className="space-y-2">
                {timeSlots.map((slot, index) => (
                  <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => handleTimeSlotChange(index, 'startTime', e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <span className="text-gray-500">to</span>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => handleTimeSlotChange(index, 'endTime', e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <button
                      onClick={() => handleRemoveTimeSlot(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special notes for this day..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            {editingId ? (
              <>
                <button
                  onClick={handleUpdateAvailability}
                  disabled={loading}
                  className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>Update</span>
                </button>
                <button
                  onClick={() => {
                    setEditingId(null);
                    setSelectedDate('');
                    setTimeSlots([]);
                    setNotes('');
                    setIsAvailable(true);
                  }}
                  className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <X className="h-4 w-4" />
                  <span>Cancel</span>
                </button>
              </>
            ) : (
              <button
                onClick={handleSaveAvailability}
                disabled={loading || !selectedDate || (isAvailable && timeSlots.length === 0)}
                className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Calendar className="h-4 w-4" />
                <span>Save Availability</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Existing Availabilities */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Availability</h3>
        
        {availabilities.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="h-12 w-12 mx-auto mb-4" />
            <p>No availability set yet</p>
            <p className="text-sm">Set your availability to start receiving job requests</p>
          </div>
        ) : (
          <div className="space-y-3">
            {availabilities.map((availability) => (
              <div key={availability._id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">
                      {formatDate(availability.date)}
                    </h4>
                    <div className="mt-2">
                      {availability.isAvailable ? (
                        <div>
                          <span className="text-sm text-green-600 font-medium">Available</span>
                          <div className="mt-1 text-sm text-gray-600">
                            {availability.timeSlots.length} time slot(s)
                          </div>
                          {availability.notes && (
                            <div className="mt-1 text-sm text-gray-500">
                              <strong>Notes:</strong> {availability.notes}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-red-600 font-medium">Not Available</span>
                      )}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditAvailability(availability)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAvailability(availability._id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AvailabilityManager;
