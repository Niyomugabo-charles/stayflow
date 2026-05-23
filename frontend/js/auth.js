const Auth = {
    isAuthenticated() {
        return !!localStorage.getItem('token');
    },

    getToken() {
        return localStorage.getItem('token');
    },

    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    isAdmin() {
        const user = this.getUser();
        return user && user.role === 'admin';
    },

    isReceptionist() {
        const user = this.getUser();
        return user && (user.role === 'receptionist' || user.role === 'admin' || user.role === 'manager');
    },

    isManager() {
        const user = this.getUser();
        return user && (user.role === 'manager' || user.role === 'admin');
    },

    async login(email, password) {
        const data = await api.login(email, password);
        if (data.success && data.token) {
            localStorage.setItem('token', data.token);
            if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
            localStorage.setItem('user', JSON.stringify(data.user));
            return data;
        }
        throw new Error(data.error || 'Login failed');
    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
    },

    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = '/login';
            return false;
        }
        return true;
    },

    requireAdmin() {
        if (!this.isAuthenticated() || !this.isAdmin()) {
            window.location.href = '/login';
            return false;
        }
        return true;
    }
};
