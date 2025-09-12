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
    const response = await fetch(`${API_BASE_URL}/bookings/all`, {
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
    const response = await fetch(`${API_BASE_URL}/users/${userId}/verify`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ verified })
    });
    return response.json();
  }

  // Feedback endpoints
  async createFeedback(feedbackData: any) {
    const response = await fetch(`${API_BASE_URL}/feedback`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(feedbackData)
    });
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

  // Service endpoints
  async getServices() {
    const response = await fetch(`${API_BASE_URL}/services`);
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
