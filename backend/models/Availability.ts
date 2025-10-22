import mongoose, { Document, Schema } from 'mongoose';

export interface IAvailability extends Document {
  _id: string;
  technicianId: string;
  date: string; // YYYY-MM-DD format
  timeSlots: ITimeSlot[];
  isAvailable: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITimeSlot {
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
  isBooked: boolean;
  bookingId?: string;
}

const TimeSlotSchema = new Schema<ITimeSlot>({
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  isBooked: {
    type: Boolean,
    default: false
  },
  bookingId: {
    type: Schema.Types.ObjectId,
    ref: 'Booking'
  }
});

const AvailabilitySchema = new Schema<IAvailability>({
  technicianId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true
  },
  timeSlots: [TimeSlotSchema],
  isAvailable: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Ensure unique combination of technician and date
AvailabilitySchema.index({ technicianId: 1, date: 1 }, { unique: true });

export default mongoose.model<IAvailability>('Availability', AvailabilitySchema);
