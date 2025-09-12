import mongoose, { Document, Schema } from 'mongoose';

export interface IFeedback extends Document {
  _id: string;
  bookingId: string;
  customerId: string;
  technicianId: string;
  rating: number;
  review: string;
  images?: string[];
  videos?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>({
  bookingId: {
    type: Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  customerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  technicianId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating must be at most 5']
  },
  review: {
    type: String,
    required: true,
    maxlength: [1000, 'Review cannot be more than 1000 characters']
  },
  images: [{
    type: String
  }],
  videos: [{
    type: String
  }]
}, {
  timestamps: true
});

export default mongoose.model<IFeedback>('Feedback', FeedbackSchema);
