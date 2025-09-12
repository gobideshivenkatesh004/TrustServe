import mongoose, { Document, Schema } from 'mongoose';

export interface IBooking extends Document {
  _id: string;
  customerId: string;
  technicianId?: string;
  serviceType: string;
  date: string;
  time: string;
  status: 'pending' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled';
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  price?: number;
  notes?: string;
  trackingUpdates: ITrackingUpdate[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ITrackingUpdate {
  status: string;
  message: string;
  timestamp: Date;
  location?: string;
  updatedBy: 'customer' | 'technician' | 'admin' | 'system';
}

const TrackingUpdateSchema = new Schema<ITrackingUpdate>({
  status: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  location: {
    type: String
  },
  updatedBy: {
    type: String,
    enum: ['customer', 'technician', 'admin', 'system'],
    required: true
  }
});

const BookingSchema = new Schema<IBooking>({
  customerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  technicianId: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  serviceType: {
    type: String,
    required: true,
    enum: ['electrician', 'plumber', 'carpenter', 'painter', 'housemaid', 'appliance']
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  customerName: {
    type: String,
    required: true
  },
  customerPhone: {
    type: String,
    required: true
  },
  customerAddress: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    min: 0
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  trackingUpdates: [TrackingUpdateSchema]
}, {
  timestamps: true
});

// Add initial tracking update when booking is created
BookingSchema.pre('save', function(next) {
  if (this.isNew && this.trackingUpdates.length === 0) {
    this.trackingUpdates.push({
      status: 'pending',
      message: 'Service request submitted',
      timestamp: new Date(),
      updatedBy: 'system'
    });
  }
  next();
});

export default mongoose.model<IBooking>('Booking', BookingSchema);
