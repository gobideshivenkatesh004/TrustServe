const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('trustserve_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return response.json();
  }

  async register(userData: any) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return response.json();
  }

  async getCurrentUser() {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async updateProfile(profileData: any) {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(profileData)
    });
    return response.json();
  }

  // Booking endpoints
  async createBooking(bookingData: any) {
    const response = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(bookingData)
    });
    return response.json();
  }

  async getMyBookings() {
    const response = await fetch(`${API_BASE_URL}/bookings/my-bookings`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async getTechnicianBookings(status?: string) {
    const url = status ? `${API_BASE_URL}/bookings/technician-bookings?status=${status}` : `${API_BASE_URL}/bookings/technician-bookings`;
    const response = await fetch(url, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async getAllBookings() {
    console.log('API - Fetching all bookings...');
    const response = await fetch(`${API_BASE_URL}/bookings/all`, {
      headers: this.getAuthHeaders()
    });
    console.log('API - Bookings response status:', response.status);
    if (!response.ok) {
      console.error('API - Bookings fetch failed:', response.status, response.statusText);
      throw new Error(`Failed to fetch bookings: ${response.status}`);
    }
    const data = await response.json();
    console.log('API - Bookings data received:', data.length, data);
    return data;
  }

  async getAllInvoices() {
    const response = await fetch(`${API_BASE_URL}/invoices/all`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async updateBookingStatus(bookingId: string, status: string, message?: string, location?: string) {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/status`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ status, message, location })
    });
    return response.json();
  }

  async acceptBooking(bookingId: string) {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/accept`, {
      method: 'PUT',
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async getBooking(bookingId: string) {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  // User endpoints
  async getTechnicians() {
    const response = await fetch(`${API_BASE_URL}/users/technicians`);
    return response.json();
  }

  async getAllUsers(role?: string) {
    const url = role ? `${API_BASE_URL}/users?role=${role}` : `${API_BASE_URL}/users`;
    const response = await fetch(url, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async verifyTechnician(userId: string, verified: boolean) {
    console.log('API: Verifying technician', userId, verified);
    const response = await fetch(`${API_BASE_URL}/users/${userId}/verify`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ verified })
    });
    console.log('API: Verification response status', response.status);
    const result = await response.json();
    console.log('API: Verification response data', result);
    return result;
  }

  // Feedback endpoints
  async createFeedback(feedbackData: any) {
    const response = await fetch(`${API_BASE_URL}/feedback`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(feedbackData)
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Feedback creation failed: ${errorData.message || response.statusText}`);
    }
    return response.json();
  }

  async getFeedback(bookingId: string) {
    const response = await fetch(`${API_BASE_URL}/feedback/booking/${bookingId}`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async getAllFeedback() {
    const response = await fetch(`${API_BASE_URL}/feedback/all`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  async updateFeedback(feedbackId: string, feedbackData: any) {
    const response = await fetch(`${API_BASE_URL}/feedback/${feedbackId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(feedbackData)
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Feedback update failed: ${errorData.message || response.statusText}`);
    }
    return response.json();
  }

  // Service endpoints
  async getServices() {
    const response = await fetch(`${API_BASE_URL}/services`);
    return response.json();
  }

  // Payments (analytics rely on paid records)
  async createRazorpayOrder(amountPaise: number, receipt?: string, notes?: any, bookingId?: string) {
    const response = await fetch(`${API_BASE_URL}/payments/create-order`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes, bookingId })
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Create Razorpay order failed: ${errorData.error || response.statusText}`);
    }
    return response.json();
  }

  async verifyRazorpaySignature(response: any) {
    const res = await fetch(`${API_BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ response })
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(`Razorpay verify failed: ${errorData.error || res.statusText}`);
    }
    return res.json();
  }
  async createPayment(paymentData: any) {
    const response = await fetch(`${API_BASE_URL}/payments/record`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(paymentData)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Payment creation failed: ${errorData.message || response.statusText}`);
    }
    
    return response.json();
  }

  async getPaymentForBooking(bookingId: string) {
    const response = await fetch(`${API_BASE_URL}/payments/booking/${bookingId}`, {
      headers: this.getAuthHeaders()
    });
    return response.json();
  }

  // Invoice endpoints
  async saveInvoice(invoiceData: any) {
    const response = await fetch(`${API_BASE_URL}/invoices`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(invoiceData)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Invoice save failed: ${errorData.message || response.statusText}`);
    }
    
    return response.json();
  }

  async getInvoiceForBooking(bookingId: string) {
    const response = await fetch(`${API_BASE_URL}/invoices/booking/${bookingId}`, {
      headers: this.getAuthHeaders()
    });
    
    if (response.status === 404) {
      return null; // No invoice found
    }
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Invoice fetch failed: ${errorData.message || response.statusText}`);
    }
    
    return response.json();
  }

  async createService(serviceData: any) {
    const response = await fetch(`${API_BASE_URL}/services`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(serviceData)
    });
    return response.json();
  }

  async updateService(serviceId: string, serviceData: any) {
    const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(serviceData)
    });
    return response.json();
  }
}

export default new ApiService();
