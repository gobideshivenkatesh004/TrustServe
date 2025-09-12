import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Service {
  id: string;
  name: string;
  icon: string;
  description: string;
  basePrice: number;
}

export interface Booking {
  id: string;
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
  invoice?: Invoice;
  enRoute?: boolean; // technician on the way
  reached?: boolean; // technician reached location
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  items: InvoiceItem[];
  subtotal: number;
  platformFee: number;
  tax: number;
  total: number;
  currency: 'INR' | 'USD';
  createdAt: string;
  paid: boolean;
  paidAt?: string;
  paymentMethod?: 'card' | 'upi' | 'netbanking' | 'cash';
}

export interface Feedback {
  id: string;
  bookingId: string;
  customerId: string;
  technicianId: string;
  rating: number;
  review: string;
  date: string;
  images?: string[];
  videos?: string[];
}

interface DataContextType {
  services: Service[];
  bookings: Booking[];
  feedback: Feedback[];
  addBooking: (booking: Omit<Booking, 'id'>) => string;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  addFeedback: (feedback: Omit<Feedback, 'id'>) => void;
  getTechnicians: () => any[];
  updateTechnicianVerification: (id: string, verified: boolean) => void;
  createOrUpdateInvoice: (bookingId: string, invoice: Omit<Invoice, 'id' | 'createdAt' | 'paid'> & { id?: string }) => void;
  markInvoicePaid: (bookingId: string, method: Invoice['paymentMethod']) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);

  const services: Service[] = [
    {
      id: 'electrician',
      name: 'Electrician',
      icon: '⚡',
      description: 'Electrical repairs, wiring, and installations',
      basePrice: 49
    },
    {
      id: 'plumber',
      name: 'Plumber',
      icon: '🔧',
      description: 'Plumbing repairs, pipe fixing, and water solutions',
      basePrice: 49
    },
    {
      id: 'carpenter',
      name: 'Carpenter',
      icon: '🪚',
      description: 'Furniture repair, wood work, and installations',
      basePrice: 49
    },
    {
      id: 'housemaid',
      name: 'House Cleaning',
      icon: '🧹',
      description: 'Professional house cleaning and maintenance',
      basePrice: 49
    },
    {
      id: 'painter',
      name: 'Painter',
      icon: '🎨',
      description: 'Wall painting, touch-ups, and color consultations',
      basePrice: 49
    },
    {
      id: 'appliance',
      name: 'Appliance Repair',
      icon: '📱',
      description: 'AC, washing machine, refrigerator repairs',
      basePrice: 49
    }
  ];

  useEffect(() => {
    const savedBookings = localStorage.getItem('trustserve_bookings');
    if (savedBookings) {
      setBookings(JSON.parse(savedBookings));
    } else {
      // Add sample bookings for demonstration
      const sampleBookings: Booking[] = [
        {
          id: 'booking-1',
          customerId: '1',
          technicianId: '2',
          serviceType: 'electrician',
          date: '2025-01-15',
          time: '14:00',
          status: 'completed',
          customerName: 'John Doe',
          customerPhone: '9876543210',
          customerAddress: '123 Main St, City',
          price: services.find(s => s.id === 'electrician')?.basePrice,
          notes: 'Need electrical repair for kitchen outlet'
        },
        {
          id: 'booking-2',
          customerId: '1',
          technicianId: '2',
          serviceType: 'plumber',
          date: '2025-01-20',
          time: '10:00',
          status: 'in-progress',
          customerName: 'John Doe',
          customerPhone: '9876543210',
          customerAddress: '123 Main St, City',
          price: services.find(s => s.id === 'plumber')?.basePrice,
          notes: 'Leaking pipe in bathroom'
        },
        {
          id: 'booking-3',
          customerId: '1',
          serviceType: 'carpenter',
          date: '2025-01-25',
          time: '16:00',
          status: 'pending',
          customerName: 'John Doe',
          customerPhone: '9876543210',
          customerAddress: '123 Main St, City',
          price: services.find(s => s.id === 'carpenter')?.basePrice,
          notes: 'Furniture assembly required'
        }
      ];
      setBookings(sampleBookings);
      localStorage.setItem('trustserve_bookings', JSON.stringify(sampleBookings));
    }

    const savedFeedback = localStorage.getItem('trustserve_feedback');
    if (savedFeedback) {
      setFeedback(JSON.parse(savedFeedback));
    }
  }, []);

  const addBooking = (booking: Omit<Booking, 'id'>) => {
    const newBooking: Booking = {
      ...booking,
      id: Date.now().toString()
    };
    const updatedBookings = [...bookings, newBooking];
    setBookings(updatedBookings);
    localStorage.setItem('trustserve_bookings', JSON.stringify(updatedBookings));
    return newBooking.id;
  };

  const updateBooking = (id: string, updates: Partial<Booking>) => {
    const updatedBookings = bookings.map(booking => 
      booking.id === id ? { ...booking, ...updates } : booking
    );
    setBookings(updatedBookings);
    localStorage.setItem('trustserve_bookings', JSON.stringify(updatedBookings));
  };

  const addFeedback = (feedbackData: Omit<Feedback, 'id'>) => {
    const newFeedback: Feedback = {
      ...feedbackData,
      id: Date.now().toString()
    };
    const updatedFeedback = [...feedback, newFeedback];
    setFeedback(updatedFeedback);
    localStorage.setItem('trustserve_feedback', JSON.stringify(updatedFeedback));
  };

  const getTechnicians = () => {
    const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
    const techs = users.filter((user: any) => user.role === 'technician');
    // Compute average rating from feedback state
    const byTech = feedback.reduce((acc: Record<string, { total: number; count: number }>, f) => {
      acc[f.technicianId] = acc[f.technicianId] || { total: 0, count: 0 };
      acc[f.technicianId].total += f.rating;
      acc[f.technicianId].count += 1;
      return acc;
    }, {});
    return techs.map((t: any) => {
      const agg = byTech[t.id];
      const avg = agg && agg.count > 0 ? agg.total / agg.count : t.rating;
      return { ...t, rating: avg };
    });
  };

  const updateTechnicianVerification = (id: string, verified: boolean) => {
    const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
    const updatedUsers = users.map((user: any) => 
      user.id === id ? { ...user, verified } : user
    );
    localStorage.setItem('trustserve_users', JSON.stringify(updatedUsers));
  };

  const persistBookings = (next: Booking[]) => {
    setBookings(next);
    localStorage.setItem('trustserve_bookings', JSON.stringify(next));
  };

  const createOrUpdateInvoice: DataContextType['createOrUpdateInvoice'] = (bookingId, invoiceInput) => {
    const next = bookings.map(b => {
      if (b.id !== bookingId) return b;
      const existing = b.invoice;
      const newInvoice: Invoice = {
        id: existing?.id || `inv-${Date.now()}`,
        createdAt: existing?.createdAt || new Date().toISOString(),
        paid: existing?.paid || false,
        currency: (invoiceInput as any).currency || existing?.currency || 'INR',
        items: invoiceInput.items,
        subtotal: invoiceInput.subtotal,
        platformFee: invoiceInput.platformFee,
        tax: invoiceInput.tax,
        total: invoiceInput.total,
        paidAt: existing?.paidAt,
        paymentMethod: existing?.paymentMethod
      };
      return { ...b, invoice: newInvoice };
    });
    persistBookings(next);
  };

  const markInvoicePaid: DataContextType['markInvoicePaid'] = (bookingId, method) => {
    const next = bookings.map(b => {
      if (b.id !== bookingId) return b;
      if (!b.invoice) return b;
      return {
        ...b,
        invoice: {
          ...b.invoice,
          paid: true,
          paidAt: new Date().toISOString(),
          paymentMethod: method
        },
        status: b.status === 'in-progress' ? 'completed' : b.status
      };
    });
    persistBookings(next);
  };

  return (
    <DataContext.Provider value={{
      services,
      bookings,
      feedback,
      addBooking,
      updateBooking,
      addFeedback,
      getTechnicians,
      updateTechnicianVerification,
      createOrUpdateInvoice,
      markInvoicePaid
    }}>
      {children}
    </DataContext.Provider>
  );
};