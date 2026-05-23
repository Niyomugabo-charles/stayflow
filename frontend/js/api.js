const API_BASE = window.location.origin;

const api = {
    _getHeaders() {
        const headers = { 'Content-Type': 'application/json' };
        const token = localStorage.getItem('token');
        if (token) headers['Authorization'] = `Bearer ${token}`;
        return headers;
    },

    async _request(method, url, body) {
        const options = { method, headers: this._getHeaders() };
        if (body) options.body = JSON.stringify(body);

        const response = await fetch(`${API_BASE}${url}`, options);
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    options.headers = this._getHeaders();
                    const retryResponse = await fetch(`${API_BASE}${url}`, options);
                    return retryResponse.json();
                }
                Auth.logout();
            }
            throw new Error(data.error || 'Request failed');
        }
        return data;
    },

    // Auth
    async login(email, password) { return this._request('POST', '/api/auth/login', { email, password }); },
    async register(data) { return this._request('POST', '/api/auth/register', data); },
    async logout() { return this._request('POST', '/api/auth/logout'); },
    async getMe() { return this._request('GET', '/api/auth/me'); },
    async updateProfile(data) { return this._request('PUT', '/api/auth/profile', data); },
    async changePassword(data) { return this._request('PUT', '/api/auth/change-password', data); },
    async forgotPassword(email) { return this._request('POST', '/api/auth/forgot-password', { email }); },
    async resetPassword(data) { return this._request('POST', '/api/auth/reset-password', data); },
    async refreshToken() {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) return false;
        try {
            const data = await this._request('POST', '/api/auth/refresh-token', { refreshToken });
            if (data.token) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('refreshToken', data.refreshToken);
                return true;
            }
        } catch { return false; }
        return false;
    },

    // Rooms
    async getRooms(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/rooms${qs ? '?' + qs : ''}`); },
    async getRoom(id) { return this._request('GET', `/api/rooms/${id}`); },
    async createRoom(data) { return this._request('POST', '/api/rooms', data); },
    async updateRoom(id, data) { return this._request('PUT', `/api/rooms/${id}`, data); },
    async deleteRoom(id) { return this._request('DELETE', `/api/rooms/${id}`); },
    async getRoomStats() { return this._request('GET', '/api/rooms/stats'); },

    // Bookings
    async getBookings(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/bookings${qs ? '?' + qs : ''}`); },
    async getBooking(id) { return this._request('GET', `/api/bookings/${id}`); },
    async createBooking(data) { return this._request('POST', '/api/bookings', data); },
    async checkIn(id) { return this._request('PUT', `/api/bookings/${id}/check-in`); },
    async checkOut(id) { return this._request('PUT', `/api/bookings/${id}/check-out`); },
    async cancelBooking(id, reason) { return this._request('PUT', `/api/bookings/${id}/cancel`, { reason }); },

    // Guests
    async getGuests(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/guests${qs ? '?' + qs : ''}`); },
    async getGuest(id) { return this._request('GET', `/api/guests/${id}`); },
    async createGuest(data) { return this._request('POST', '/api/guests', data); },
    async updateGuest(id, data) { return this._request('PUT', `/api/guests/${id}`, data); },
    async deleteGuest(id) { return this._request('DELETE', `/api/guests/${id}`); },
    async searchGuests(q) { return this._request('GET', `/api/guests/search?q=${encodeURIComponent(q)}`); },

    // Orders
    async getOrders(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/orders${qs ? '?' + qs : ''}`); },
    async createOrder(data) { return this._request('POST', '/api/orders', data); },
    async markOrderDelivered(orderId) { return this._request('POST', '/api/orders/delivered', { order_id: orderId }); },

    // Admin
    async getDashboardStats() { return this._request('GET', '/api/admin/dashboard'); },
    async getUsers(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/admin/users${qs ? '?' + qs : ''}`); },
    async getUserById(id) { return this._request('GET', `/api/admin/users/${id}`); },
    async updateUserRole(id, role) { return this._request('PUT', `/api/admin/users/${id}/role`, { role }); },
    async suspendUser(id) { return this._request('PUT', `/api/admin/users/${id}/suspend`); },
    async unsuspendUser(id) { return this._request('PUT', `/api/admin/users/${id}/unsuspend`); },
    async deleteUser(id) { return this._request('DELETE', `/api/admin/users/${id}`); },
    async getTransactions(params) { const qs = new URLSearchParams(params || {}).toString(); return this._request('GET', `/api/admin/transactions${qs ? '?' + qs : ''}`); },
    async getLogs() { return this._request('GET', '/api/admin/logs'); },
    async getRecentActivities() { return this._request('GET', '/api/admin/activities'); },

    // Admin room management
    async addRoom(data) { return this._request('POST', '/api/admin/add-room', data); },
    async adminDeleteRoom(id) { return this._request('DELETE', `/api/admin/delete-room/${id}`); },
    async toggleRoomStatus(roomId, status) { return this._request('POST', '/api/admin/toggle-status', { room_id: roomId, status }); },
    async toggleRoomOnline(roomId, isOnline) { return this._request('POST', '/api/admin/toggle-online', { room_id: roomId, is_online: isOnline }); },
    async adminUpdateRoom(data) { return this._request('POST', '/api/admin/update-room', data); },
};
