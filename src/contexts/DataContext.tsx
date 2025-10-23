import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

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
  customerName?: string;
  technicianName?: string;
}

interface DataContextType {
  services: Service[];
  bookings: Booking[];
  feedback: Feedback[];
  addBooking: (booking: Omit<Booking, 'id'>) => string;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  addFeedback: (feedback: Omit<Feedback, 'id'>) => void;
  updateFeedback: (feedbackId: string, feedback: Partial<Feedback>) => Promise<void>;
  getTechnicians: () => any[];
  getAllUsers: () => Promise<any[]>;
  updateTechnicianVerification: (id: string, verified: boolean) => void;
  createOrUpdateInvoice: (bookingId: string, invoice: Omit<Invoice, 'id' | 'createdAt' | 'paid'> & { id?: string }) => Promise<void>;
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
  const { addToast } = useToast();

  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    // Load services from API; fallback to defaults if API is unavailable
    (async () => {
      try {
        const apiServices = await api.getServices();
        if (Array.isArray(apiServices) && apiServices.length > 0) {
          const mapped: Service[] = apiServices.map((s: any) => ({
            id: (s.name || '').toLowerCase().replace(/\s+/g, '-'),
            name: s.name,
            icon: s.icon || '🔧',
            description: s.description,
            basePrice: s.basePrice
          }));
          setServices(mapped);
        } else {
          setServices([
            { id: 'electrician', name: 'Electrician', icon: '⚡', description: 'Electrical repairs, wiring, and installations', basePrice: 49 },
            { id: 'plumber', name: 'Plumber', icon: '🔧', description: 'Plumbing repairs, pipe fixing, and water solutions', basePrice: 49 },
            { id: 'carpenter', name: 'Carpenter', icon: '🪚', description: 'Furniture repair, wood work, and installations', basePrice: 49 },
            { id: 'housemaid', name: 'House Cleaning', icon: '🧹', description: 'Professional house cleaning and maintenance', basePrice: 49 },
            { id: 'painter', name: 'Painter', icon: '🎨', description: 'Wall painting, touch-ups, and color consultations', basePrice: 49 },
            { id: 'appliance', name: 'Appliance Repair', icon: '📱', description: 'AC, washing machine, refrigerator repairs', basePrice: 49 }
          ]);
        }
      } catch {
        setServices([
          { id: 'electrician', name: 'Electrician', icon: '⚡', description: 'Electrical repairs, wiring, and installations', basePrice: 49 },
          { id: 'plumber', name: 'Plumber', icon: '🔧', description: 'Plumbing repairs, pipe fixing, and water solutions', basePrice: 49 },
          { id: 'carpenter', name: 'Carpenter', icon: '🪚', description: 'Furniture repair, wood work, and installations', basePrice: 49 },
          { id: 'housemaid', name: 'House Cleaning', icon: '🧹', description: 'Professional house cleaning and maintenance', basePrice: 49 },
          { id: 'painter', name: 'Painter', icon: '🎨', description: 'Wall painting, touch-ups, and color consultations', basePrice: 49 },
          { id: 'appliance', name: 'Appliance Repair', icon: '📱', description: 'AC, washing machine, refrigerator repairs', basePrice: 49 }
        ]);
      }
    })();

    // Clear any existing cached data
    localStorage.removeItem('trustserve_bookings');
    localStorage.removeItem('trustserve_feedback');
    setBookings([]);
    setFeedback([]);
    
    // Try loading real bookings from backend when authenticated (customer + technician views)
    (async () => {
      try {
        const token = localStorage.getItem('trustserve_token');
        const currentUserRaw = localStorage.getItem('trustserve_user');
        if (!token || !currentUserRaw) return;
        const user = JSON.parse(currentUserRaw);
        const customerBookings = await api.getMyBookings();
        const toBooking = (b: any): Booking => ({
            id: b._id,
            customerId: typeof b.customerId === 'object' ? b.customerId._id || String(b.customerId) : String(b.customerId),
            technicianId: typeof b.technicianId === 'object' ? b.technicianId?._id || undefined : b.technicianId,
            serviceType: b.serviceType,
            date: b.date,
            time: b.time,
            status: b.status,
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            customerAddress: b.customerAddress,
            price: b.price,
            notes: b.notes
          });
        const merged: Record<string, Booking> = {};
        if (Array.isArray(customerBookings)) {
          for (const b of customerBookings) merged[b._id] = toBooking(b);
        }
        // If technician, also load technician bookings (assigned + available)
        if (user?.role === 'technician') {
          const techBookings = await api.getTechnicianBookings();
          if (Array.isArray(techBookings)) {
            for (const b of techBookings) merged[b._id] = toBooking(b);
          }
        }
        
        // If admin, load all bookings and feedback
        console.log('DataContext - User role check:', user?.role, 'is admin:', user?.role === 'admin');
        if (user?.role === 'admin') {
          console.log('DataContext - Loading all bookings for admin...');
          try {
            const allBookings = await api.getAllBookings();
            console.log('DataContext - Loaded bookings from API:', allBookings.length, allBookings);
            console.log('DataContext - Sample booking:', allBookings[0]);
            if (Array.isArray(allBookings)) {
              for (const b of allBookings) merged[b._id] = toBooking(b);
            }
            console.log('DataContext - Merged bookings count:', Object.keys(merged).length);
          } catch (error) {
            console.error('DataContext - Error loading bookings:', error);
          }
        } else {
          console.log('DataContext - Not admin user, skipping booking load. User role:', user?.role);
        }
          
        // Load all invoices for admin and merge with bookings
        if (user?.role === 'admin') {
          const allInvoices = await api.getAllInvoices();
          console.log('DataContext - Loaded invoices from API:', allInvoices.length, allInvoices);
          console.log('DataContext - Sample invoice:', allInvoices[0]);
          if (Array.isArray(allInvoices)) {
            // Create a map of bookingId -> invoice
            const invoiceMap = new Map();
            allInvoices.forEach((invoice: any) => {
              invoiceMap.set(invoice.bookingId, {
                id: invoice._id,
                items: invoice.items,
                subtotal: invoice.subtotal,
                platformFee: invoice.platformFee,
                tax: invoice.tax,
                total: invoice.total,
                currency: invoice.currency,
                paid: invoice.paid,
                paidAt: invoice.paidAt,
                paymentMethod: invoice.paymentMethod,
                createdAt: invoice.createdAt
              });
            });
            
            // Merge invoices with bookings
            let mergedCount = 0;
            Object.keys(merged).forEach(bookingId => {
              if (invoiceMap.has(bookingId)) {
                merged[bookingId].invoice = invoiceMap.get(bookingId);
                mergedCount++;
              }
            });
            console.log('DataContext - Merged invoices with bookings:', mergedCount, 'out of', Object.keys(merged).length, 'bookings');
          }
          
          // Load all feedback for admin
          const allFeedback = await api.getAllFeedback();
          console.log('DataContext - Loaded feedback from API:', allFeedback.length, allFeedback);
          console.log('DataContext - Sample feedback structure:', allFeedback[0]);
          if (Array.isArray(allFeedback)) {
            const mappedFeedback = allFeedback.map((f: any) => ({
              id: f._id,
              bookingId: f.bookingId,
              customerId: f.customerId,
              technicianId: f.technicianId,
              rating: f.rating,
              review: f.review,
              images: f.images || [],
              videos: f.videos || [],
              // Preserve populated user data
              customerName: f.customerId?.name || 'Unknown',
              technicianName: f.technicianId?.name || 'Unknown'
            }));
            setFeedback(mappedFeedback);
          }
        }
        
        // Load invoices and payment status for all bookings
        const mergedIds = Object.keys(merged);
        for (const id of mergedIds) {
          try {
            console.log('DataContext - Loading invoice for booking:', id);
            // Load invoice from backend
            const invoice = await api.getInvoiceForBooking(id);
            if (invoice) {
              console.log('DataContext - Loaded invoice for booking', id, ':', {
                id: invoice._id,
                paid: invoice.paid,
                paidAt: invoice.paidAt,
                paymentMethod: invoice.paymentMethod,
                total: invoice.total
              });
              const mb = merged[id];
              if (mb) {
                mb.invoice = {
                  id: invoice._id,
                  items: invoice.items,
                  subtotal: invoice.subtotal,
                  platformFee: invoice.platformFee,
                  tax: invoice.tax,
                  total: invoice.total,
                  currency: invoice.currency,
                  createdAt: new Date(invoice.createdAt).toISOString(),
                  paid: invoice.paid,
                  paidAt: invoice.paidAt ? new Date(invoice.paidAt).toISOString() : undefined,
                  paymentMethod: invoice.paymentMethod
                };
                console.log('DataContext - Set invoice on booking:', {
                  bookingId: id,
                  invoicePaid: mb.invoice.paid,
                  invoicePaidAt: mb.invoice.paidAt,
                  invoicePaymentMethod: mb.invoice.paymentMethod
                });
              }
            } else {
              console.log('DataContext - No invoice found for booking', id);
            }
            
            // Also check for payment status
            console.log('DataContext - Loading payment for booking:', id);
            const p = await api.getPaymentForBooking(id);
            if (p && p.status === 'paid') {
              console.log('DataContext - Found paid payment for booking', id, ':', {
                status: p.status,
                amount: p.amount,
                method: p.method,
                createdAt: p.createdAt
              });
              const mb = merged[id];
              if (mb) {
                if (!mb.invoice) {
                  mb.invoice = {
                    id: `inv-${Date.now()}`,
                    items: [],
                    subtotal: 0,
                    platformFee: 0,
                    tax: 0,
                    total: p.amount,
                    currency: p.currency || 'INR',
                    createdAt: new Date().toISOString(),
                    paid: true,
                  } as any;
                }
                mb.invoice.paid = true;
                mb.invoice.paidAt = new Date(p.createdAt || Date.now()).toISOString();
                mb.invoice.paymentMethod = p.method;
                console.log('DataContext - Updated booking with payment status:', {
                  bookingId: id,
                  invoicePaid: mb.invoice.paid,
                  invoicePaidAt: mb.invoice.paidAt,
                  invoicePaymentMethod: mb.invoice.paymentMethod
                });
              }
            } else {
              console.log('DataContext - No paid payment found for booking', id, 'Payment data:', p);
            }
          } catch (error) {
            console.error('DataContext - Error loading invoice/payment for booking', id, ':', error);
          }
        }
        const list = Object.values(merged);
        console.log('DataContext - Final merged bookings:', list.length, list);
        console.log('DataContext - User role:', user?.role);
        console.log('DataContext - Setting bookings with:', list.length, 'bookings');
        setBookings(list);
        // Don't save to localStorage to avoid caching issues
      } catch (e) {
        // Keep local fallback
      }
    })();

    // Feedback will be loaded from API when needed
  }, []);

  const addBooking = async (booking: Omit<Booking, 'id'>) => {
    try {
      const response = await api.createBooking({
        serviceType: booking.serviceType,
        date: booking.date,
        time: booking.time,
        customerAddress: booking.customerAddress,
        notes: booking.notes,
        price: booking.price
      });
      if (response && response.booking && response.booking._id) {
        const b = response.booking;
        const mapped: Booking = {
          id: b._id,
          customerId: typeof b.customerId === 'object' ? b.customerId._id || String(b.customerId) : String(b.customerId),
          technicianId: typeof b.technicianId === 'object' ? b.technicianId?._id || undefined : b.technicianId,
          serviceType: b.serviceType,
          date: b.date,
          time: b.time,
          status: b.status,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          customerAddress: b.customerAddress,
          price: b.price,
          notes: b.notes
        };
        const updated = [...bookings, mapped];
        setBookings(updated);
        localStorage.setItem('trustserve_bookings', JSON.stringify(updated));
        return mapped.id;
      }
      // Fallback to local if API failed shape
      const newBooking: Booking = { ...booking, id: Date.now().toString() };
      const updatedBookings = [...bookings, newBooking];
      setBookings(updatedBookings);
      localStorage.setItem('trustserve_bookings', JSON.stringify(updatedBookings));
      return newBooking.id;
    } catch (e) {
      const newBooking: Booking = { ...booking, id: Date.now().toString() };
      const updatedBookings = [...bookings, newBooking];
      setBookings(updatedBookings);
      localStorage.setItem('trustserve_bookings', JSON.stringify(updatedBookings));
      return newBooking.id;
    }
  };

  const updateBooking = async (id: string, updates: Partial<Booking>) => {
    // Try persisting status updates to backend; local-only fields (enRoute/reached) remain client-side
    try {
      if (updates.status) {
        await api.updateBookingStatus(id, updates.status);
      }
    } catch {}
    const updatedBookings = bookings.map(booking => booking.id === id ? { ...booking, ...updates } : booking);
    setBookings(updatedBookings);
    localStorage.setItem('trustserve_bookings', JSON.stringify(updatedBookings));
  };

  const addFeedback = async (feedbackData: Omit<Feedback, 'id'>) => {
    try {
      console.log('Creating feedback:', feedbackData);
      const result = await api.createFeedback({
        bookingId: feedbackData.bookingId,
        technicianId: feedbackData.technicianId,
        rating: feedbackData.rating,
        review: feedbackData.review,
        images: feedbackData.images,
        videos: feedbackData.videos
      });
      console.log('Feedback created successfully:', result);
    } catch (error) {
      console.error('Failed to create feedback:', error);
      addToast({
        type: 'error',
        title: 'Feedback Error',
        message: 'Failed to save feedback. Please try again.'
      });
    }
    
    // Get user names for the feedback
    const currentUser = JSON.parse(localStorage.getItem('trustserve_user') || '{}');
    const technicians = getTechnicians();
    const technician = technicians.find(t => t.id === feedbackData.technicianId);
    
    const newFeedback: Feedback = { 
      ...feedbackData, 
      id: Date.now().toString(),
      customerName: currentUser.name || 'Unknown',
      technicianName: technician?.name || 'Unknown'
    };
    const updatedFeedback = [...feedback, newFeedback];
    setFeedback(updatedFeedback);
    // Don't save to localStorage to avoid caching issues
  };

  const updateFeedback = async (feedbackId: string, feedbackData: Partial<Feedback>) => {
    try {
      await api.updateFeedback(feedbackId, feedbackData);
      // Update local state
      setFeedback(prev => prev.map(f => f.id === feedbackId ? { ...f, ...feedbackData } : f));
    } catch (error) {
      console.error('Failed to update feedback:', error);
      throw error;
    }
  };

  const getTechnicians = () => {
    // Prefer live data from backend.
    // If current user is admin and has a token, fetch ALL technicians (verified and pending).
    // Otherwise fetch only verified technicians.
    const currentUserRaw = localStorage.getItem('trustserve_user');
    const token = localStorage.getItem('trustserve_token');
    try {
      const currentUser = currentUserRaw ? JSON.parse(currentUserRaw) : null;
      if (token && currentUser?.role === 'admin') {
        // Admin view - all technicians
        // NOTE: This is a synchronous API in the previous design; we can't await here without changing call sites.
        // So return last cached list from session (if any), and schedule async refresh that will reflect on next render.
        (async () => {
          try {
            const list = await api.getAllUsers('technician');
            if (Array.isArray(list)) {
              const mapped = list.map((u: any) => ({
                id: u._id,
                name: u.name,
                email: u.email,
                phone: u.phone,
                skills: u.skills,
                verified: u.verified,
                rating: u.rating
              }));
              sessionStorage.setItem('trustserve_cached_technicians', JSON.stringify(mapped));
            }
          } catch {}
        })();
        const cached = sessionStorage.getItem('trustserve_cached_technicians');
        if (cached) return JSON.parse(cached);
      } else {
        // Public/technician/customer view - verified technicians only
        (async () => {
          try {
            const list = await api.getTechnicians();
            if (Array.isArray(list)) {
              const mapped = list.map((u: any) => ({
                id: u._id,
                name: u.name,
                email: u.email,
                phone: u.phone,
                skills: u.skills,
                verified: u.verified,
                rating: u.rating
              }));
              sessionStorage.setItem('trustserve_cached_verified_technicians', JSON.stringify(mapped));
            }
          } catch {}
        })();
        const cached = sessionStorage.getItem('trustserve_cached_verified_technicians');
        if (cached) return JSON.parse(cached);
      }
    } catch {}

    // Fallback to local users (legacy)
    const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
    const techs = users.filter((user: any) => user.role === 'technician');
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

  const getAllUsers = async () => {
    try {
      const list = await api.getAllUsers();
      if (Array.isArray(list)) {
        return list.map((u: any) => ({
          id: u._id,
          _id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          phone: u.phone,
          address: u.address,
          skills: u.skills,
          verified: u.verified,
          rating: u.rating
        }));
      }
    } catch (error) {
      console.error('Failed to fetch all users:', error);
    }
    
    // Fallback to local storage
    return JSON.parse(localStorage.getItem('trustserve_users') || '[]');
  };

  const updateTechnicianVerification = async (id: string, verified: boolean) => {
    console.log('DataContext: Updating technician verification', id, verified);
    try {
      const result = await api.verifyTechnician(id, verified);
      console.log('DataContext: API verification result', result);
      
      // Refresh cached technician list for admin view
      const list = await api.getAllUsers('technician');
      console.log('DataContext: Refreshed technician list', list);
      
      if (Array.isArray(list)) {
        const mapped = list.map((u: any) => ({
          id: u._id,
          _id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          phone: u.phone,
          address: u.address,
          skills: u.skills,
          verified: u.verified,
          rating: u.rating
        }));
        sessionStorage.setItem('trustserve_cached_technicians', JSON.stringify(mapped));
        console.log('DataContext: Updated cached technicians', mapped);
      }
    } catch (error) {
      console.error('DataContext: Failed to update technician verification:', error);
      // Best-effort local fallback
      const users = JSON.parse(localStorage.getItem('trustserve_users') || '[]');
      const updatedUsers = users.map((user: any) => user.id === id ? { ...user, verified } : user);
      localStorage.setItem('trustserve_users', JSON.stringify(updatedUsers));
      throw error; // Re-throw to trigger error handling in AdminDashboard
    }
  };

  const persistBookings = (next: Booking[]) => {
    console.log('DataContext - persistBookings called with:', next.length, 'bookings');
    setBookings(next);
    console.log('DataContext - setBookings called, state should update');
    // Don't save to localStorage to avoid caching issues
  };

  const createOrUpdateInvoice: DataContextType['createOrUpdateInvoice'] = async (bookingId, invoiceInput) => {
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
    
    // Save invoice to backend
    try {
      console.log('Saving invoice to backend for booking:', bookingId);
      console.log('Invoice data:', {
        bookingId,
        items: invoiceInput.items,
        subtotal: invoiceInput.subtotal,
        platformFee: invoiceInput.platformFee,
        tax: invoiceInput.tax,
        total: invoiceInput.total,
        currency: invoiceInput.currency || 'INR'
      });
      const result = await api.saveInvoice({
        bookingId,
        items: invoiceInput.items,
        subtotal: invoiceInput.subtotal,
        platformFee: invoiceInput.platformFee,
        tax: invoiceInput.tax,
        total: invoiceInput.total,
        currency: invoiceInput.currency || 'INR'
      });
      console.log('Invoice saved successfully:', result);
    } catch (error) {
      console.error('Failed to save invoice to backend:', error);
    }
  };

  const markInvoicePaid: DataContextType['markInvoicePaid'] = async (bookingId, method) => {
    console.log('DataContext - markInvoicePaid called:', { bookingId, method });
    
    // Show success toast
    addToast({ 
      type: 'success', 
      title: 'Payment Successful', 
      message: `Payment of ₹${bookings.find(b => b.id === bookingId)?.invoice?.total || 0} confirmed via ${method.toUpperCase()}` 
    });
    const next = bookings.map(b => {
      if (b.id !== bookingId) return b;
      if (!b.invoice) return b;
      console.log('DataContext - Updating booking invoice status:', {
        bookingId: b.id,
        currentPaid: b.invoice.paid,
        newPaid: true,
        paymentMethod: method
      });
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
    console.log('DataContext - Updated bookings with payment status:', next.length);
    console.log('DataContext - Updated booking details:', next.find(b => b.id === bookingId));
    persistBookings(next);
    
    // Force a re-render by updating the state again after a short delay
    setTimeout(() => {
      console.log('DataContext - Force refresh after payment update');
      setBookings([...next]);
    }, 100);
    // Persist payment to backend for analytics
    try {
      const paid = next.find(b => b.id === bookingId);
      if (paid && paid.invoice) {
        console.log('DataContext - Found paid booking for backend save:', {
          bookingId: paid.id,
          invoicePaid: paid.invoice.paid,
          invoiceTotal: paid.invoice.total,
          paymentMethod: method
        });
        
        // Check if the booking ID is a valid MongoDB ObjectId (24 hex characters)
        const isValidObjectId = (id: string) => /^[0-9a-fA-F]{24}$/.test(id);
        
        if (!isValidObjectId(bookingId)) {
          console.log('DataContext - Skipping payment record - invalid ObjectId format:', bookingId);
          return;
        }
        
        if (!isValidObjectId(paid.customerId)) {
          console.log('DataContext - Skipping payment record - invalid customerId format:', paid.customerId);
          return;
        }
        
        if (paid.technicianId && !isValidObjectId(paid.technicianId)) {
          console.log('DataContext - Skipping payment record - invalid technicianId format:', paid.technicianId);
          return;
        }
        
        console.log('DataContext - Creating payment record:', {
          bookingId,
          customerId: paid.customerId,
          technicianId: paid.technicianId,
          amount: paid.invoice.total,
          currency: paid.invoice.currency || 'INR',
          method
        });
        
        // Validate method before sending
        const validMethods = ['card', 'upi', 'netbanking', 'cash'];
        if (!validMethods.includes(method)) {
          console.error('DataContext - Invalid payment method:', method, 'Valid methods:', validMethods);
          throw new Error(`Invalid payment method: ${method}. Valid methods are: ${validMethods.join(', ')}`);
        }
        const result = await api.createPayment({
          bookingId,
          customerId: paid.customerId,
          technicianId: paid.technicianId,
          amount: paid.invoice.total,
          currency: paid.invoice.currency || 'INR',
          method
        });
        console.log('DataContext - Payment created successfully:', result);
      } else {
        console.log('DataContext - No paid booking found for backend save');
      }
    } catch (error) {
      console.error('DataContext - Failed to save payment to backend:', error);
    }
  };

  return (
    <DataContext.Provider value={{
      services,
      bookings,
      feedback,
      addBooking,
      updateBooking,
      addFeedback,
      updateFeedback,
      getTechnicians,
      getAllUsers,
      updateTechnicianVerification,
      createOrUpdateInvoice,
      markInvoicePaid
    }}>
      {children}
    </DataContext.Provider>
  );
};