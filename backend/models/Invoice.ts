import mongoose, { Document, Schema } from 'mongoose';

export interface IInvoice extends Document {
  _id: string;
  bookingId: string;
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  platformFee: number;
  tax: number;
  total: number;
  currency: 'INR' | 'USD';
  paid: boolean;
  paidAt?: Date;
  paymentMethod?: 'card' | 'upi' | 'netbanking' | 'cash';
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>({
  bookingId: {
    type: String,
    required: true,
    unique: true
  },
  items: [{
    description: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }
  }],
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  platformFee: {
    type: Number,
    required: true,
    min: [0, 'Platform fee cannot be negative']
  },
  tax: {
    type: Number,
    required: true,
    min: [0, 'Tax cannot be negative']
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cannot be negative']
  },
  currency: {
    type: String,
    enum: ['INR', 'USD'],
    default: 'INR'
  },
  paid: {
    type: Boolean,
    default: false
  },
  paidAt: {
    type: Date
  },
  paymentMethod: {
    type: String,
    enum: ['card', 'upi', 'netbanking', 'cash']
  }
}, {
  timestamps: true
});

export default mongoose.model<IInvoice>('Invoice', InvoiceSchema);
