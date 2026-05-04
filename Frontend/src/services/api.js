// frontend/src/services/api.js

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_KEY = import.meta.env.VITE_API_KEY;

class APIService {
  async request(endpoint, options = {}) {
    const headers = {
      'x-api-key': API_KEY,
      ...options.headers,
    };

    // Only set Content-Type to JSON if body is NOT FormData
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let error;
      try {
        error = await response.json();
      } catch {
        error = {};
      }
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    const data = await response.json();
    return data.success ? data.data : data;
  }

  // =========================
  // ATTENDANCE
  // =========================
  getAttendanceByDate(date) {
    return this.request(`/api/attendance/${date}`);
  }

  getAttendanceByRange(startDate, endDate) {
    return this.request(`/api/attendance/range?start_date=${startDate}&end_date=${endDate}`);
  }

  getWeeklyTrends() {
    return this.request('/api/trends/week');
  }

  getAttendanceStats(date) {
    return this.request(`/api/attendance/stats/${date}`);
  }

  // =========================
  // EMPLOYEES
  // =========================
  getEmployees() {
    return this.request('/api/employees');
  }

  getEmployee(id) {
    return this.request(`/api/employees/${id}`);
  }

  createEmployee(employee) {
    return this.request('/api/employees', {
      method: 'POST',
      body: employee instanceof FormData ? employee : JSON.stringify(employee),
    });
  }

  updateEmployee(id, employee) {
    return this.request(`/api/employees/${id}`, {
      method: 'PUT',
      body: employee instanceof FormData ? employee : JSON.stringify(employee),
    });
  }

  getEmployeeAttendance(id) {
    return this.request(`/api/employees/${id}/attendance`);
  }

  uploadEmployeePhoto(id, formData) {
    return this.request(`/api/employees/${id}/photos`, {
      method: 'POST',
      body: formData
    });
  }

  deleteEmployee(id) {
    return this.request(`/api/employees/${id}`, {
      method: 'DELETE',
    });
  }

  // =========================
  // ALERTS
  // =========================
  getAlerts(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return this.request(`/api/alerts${params ? `?${params}` : ''}`);
  }

  resolveAlert(id) {
    return this.request(`/api/alerts/${id}/resolve`, {
      method: 'PUT',
    });
  }

  deleteAlert(id) {
    return this.request(`/api/alerts/${id}`, {
      method: 'DELETE',
    });
  }

  // =========================
  // CAMERAS
  // =========================
  getCameras() {
    return this.request('/api/cameras');
  }

  // =========================
  // UNKNOWN FACES
  // =========================
  getUnknownFaces() {
    return this.request('/api/unknown');
  }

  ignoreUnknownFace(id) {
    return this.request(`/api/unknown/${id}/ignore`, {
      method: 'PUT'
    });
  }

  markUnknownProcessed(id, employeeId) {
    return this.request(`/api/unknown/${id}/processed`, {
      method: 'PUT',
      body: JSON.stringify({ employee_id: employeeId })
    });
  }

  // =========================
  // SETTINGS
  // =========================
  getSettings() {
    return this.request('/api/settings');
  }

  updateSettings(settings) {
    return this.request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // =========================
  // HEALTH
  // =========================
  healthCheck() {
    return this.request('/health');
  }
}

export default new APIService();
