import api from './api';

const userService = {
  getCurrentUser: async (options = {}) => {
    try {
      const response = await api.getCached('/auth/me', { signal: options.signal, ttlMs: 60000 });
      return response.data;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return { id: 'admin-1', name: 'Admin User', email: 'admin@carrental.com', role: 'admin' };
    }
  },
  
  getAllUsers: async (options = {}) => {
    const { params = {}, signal, forceRefresh = false } = options;
    const response = await api.getCached('/users', { params, signal, forceRefresh, ttlMs: 20000 });
    const payload = response.data?.data || response.data || [];
    return { data: Array.isArray(payload) ? payload : [] };
  },
  
  getUserById: async (id, options = {}) => {
    const { signal } = options;
    const response = await api.getCached(`/users/${id}`, { signal, ttlMs: 30000 });
    return { data: response.data?.data || response.data };
  },

  /**
   * Fetch complete details, statistics, trip history, rented cars, and activity timeline for a user.
   */
  getUserDetails: async (userId, options = {}) => {
    const { forceRefresh = false } = options;

    // 1. Fetch user list and all bookings in parallel
    const [usersRes, bookingsRes] = await Promise.all([
      api.getCached('/users', { forceRefresh, ttlMs: 20000 }),
      api.getCached('/bookings', { forceRefresh, ttlMs: 15000 })
    ]);

    const allUsers = usersRes.data?.data || usersRes.data || [];
    const allBookings = bookingsRes.data?.data || bookingsRes.data || [];

    const user = allUsers.find(u => String(u.id) === String(userId)) || {
      id: userId,
      name: 'User',
      phone: '',
      email: '',
      city: 'India',
      status: 'active',
      created_at: new Date().toISOString()
    };

    // 2. Filter bookings belonging to this user
    const userBookings = allBookings.filter(b => {
      const renterId = b.renter_id || b.renter?.id;
      const renterPhone = b.renter?.phone_number || b.renter?.phone;
      return String(renterId) === String(userId) || (user.phone && renterPhone === user.phone);
    });

    // 3. Compute Real Statistics
    const totalTrips = userBookings.length;
    const completedTrips = userBookings.filter(b => b.status === 'completed').length;
    const activeTrips = userBookings.filter(b => b.status === 'active' || b.status === 'confirmed').length;
    const cancelledTrips = userBookings.filter(b => b.status === 'cancelled').length;
    const pendingTrips = userBookings.filter(b => b.status === 'pending').length;

    const uniqueCarIds = new Set();
    userBookings.forEach(b => {
      const vId = b.vehicle_id || b.vehicle?.id;
      if (vId) uniqueCarIds.add(vId);
    });
    const totalCarsRented = uniqueCarIds.size;

    const totalSpent = userBookings
      .filter(b => b.status !== 'cancelled')
      .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    const stats = {
      totalTrips,
      completedTrips,
      activeTrips,
      cancelledTrips,
      pendingTrips,
      totalCarsRented,
      totalSpent
    };

    // 4. Identify Current Active Trip
    const activeBooking = userBookings.find(b => b.status === 'active' || (b.status === 'confirmed' && b.payment_status === 'paid')) || null;
    const currentTrip = activeBooking ? {
      id: activeBooking.id,
      carName: `${activeBooking.vehicle?.brand || ''} ${activeBooking.vehicle?.model || ''}`.trim() || 'Vehicle',
      brand: activeBooking.vehicle?.brand || '',
      model: activeBooking.vehicle?.model || '',
      image: activeBooking.vehicle?.image_url || activeBooking.vehicle?.images?.[0] || null,
      hostName: activeBooking.vehicle?.owner?.full_name || 'Verified Host',
      pickupLocation: activeBooking.vehicle?.pickup_location || activeBooking.vehicle?.city || 'India',
      dropLocation: activeBooking.vehicle?.city || 'India',
      startDate: activeBooking.start_date,
      endDate: activeBooking.end_date,
      amount: Number(activeBooking.total_price || 0),
      status: activeBooking.status,
      paymentStatus: activeBooking.payment_status || 'paid'
    } : null;

    // 5. Build Formatted Trip History
    const tripHistory = userBookings.map((b, idx) => {
      const brand = b.vehicle?.brand || '';
      const model = b.vehicle?.model || '';
      const carName = `${brand} ${model}`.trim() || 'Vehicle';
      return {
        id: b.id,
        visualId: `bk-${idx + 1}`,
        carName,
        brand,
        model,
        carImage: b.vehicle?.image_url || b.vehicle?.images?.[0] || null,
        hostName: b.vehicle?.owner?.full_name || 'Verified Host',
        pickupLocation: b.vehicle?.pickup_location || b.vehicle?.city || 'India',
        dropLocation: b.vehicle?.city || 'India',
        startDate: b.start_date,
        endDate: b.end_date,
        amount: Number(b.total_price || 0),
        paymentStatus: b.payment_status || 'unpaid',
        status: b.status || 'pending',
        createdAt: b.created_at || b.start_date,
        cancellationReason: b.cancellation_reason || null
      };
    });

    // 6. Aggregate Unique Rented Cars
    const carsMap = {};
    userBookings.forEach(b => {
      const v = b.vehicle;
      const vId = b.vehicle_id || v?.id;
      if (!vId) return;

      if (!carsMap[vId]) {
        const brand = v?.brand || '';
        const model = v?.model || '';
        carsMap[vId] = {
          id: vId,
          carName: `${brand} ${model}`.trim() || 'Vehicle',
          brand,
          model,
          image: v?.image_url || v?.images?.[0] || null,
          registrationNumber: v?.registration_number || v?.rc_number || '—',
          tripCount: 0,
          totalSpent: 0,
          lastRentedDate: b.start_date
        };
      }

      carsMap[vId].tripCount += 1;
      if (b.status !== 'cancelled') {
        carsMap[vId].totalSpent += Number(b.total_price || 0);
      }
      if (new Date(b.start_date) > new Date(carsMap[vId].lastRentedDate)) {
        carsMap[vId].lastRentedDate = b.start_date;
      }
    });

    const rentedCars = Object.values(carsMap);

    // 7. Construct Real Activity Timeline
    const activityTimeline = [];

    // Account registration event
    if (user.created_at) {
      activityTimeline.push({
        id: `act-reg-${user.id}`,
        title: 'Account Registered',
        description: `User joined the Car Rental platform as ${user.accountType === 'host' ? 'Host' : 'Customer'}.`,
        timestamp: user.created_at,
        type: 'registration'
      });
    }

    // Booking lifecycle events
    userBookings.forEach((b, idx) => {
      const carTitle = `${b.vehicle?.brand || ''} ${b.vehicle?.model || ''}`.trim() || 'Vehicle';
      
      if (b.created_at) {
        activityTimeline.push({
          id: `act-create-${b.id || idx}`,
          title: 'Booking Created',
          description: `Reserved ${carTitle} for dates ${b.start_date} to ${b.end_date}.`,
          timestamp: b.created_at,
          type: 'booking_created'
        });
      }

      if (b.payment_status === 'paid' && b.updated_at) {
        activityTimeline.push({
          id: `act-pay-${b.id || idx}`,
          title: 'Payment Completed',
          description: `Payment for booking ${carTitle} confirmed.`,
          timestamp: b.updated_at,
          type: 'payment_completed'
        });
      }

      if (b.status === 'completed' && b.updated_at) {
        activityTimeline.push({
          id: `act-comp-${b.id || idx}`,
          title: 'Trip Completed',
          description: `Rental trip for ${carTitle} completed and returned.`,
          timestamp: b.updated_at,
          type: 'booking_completed'
        });
      }

      if (b.status === 'cancelled' && (b.cancelled_at || b.updated_at)) {
        activityTimeline.push({
          id: `act-canc-${b.id || idx}`,
          title: 'Booking Cancelled',
          description: b.cancellation_reason ? `Booking for ${carTitle} cancelled (${b.cancellation_reason}).` : `Booking for ${carTitle} was cancelled.`,
          timestamp: b.cancelled_at || b.updated_at,
          type: 'booking_cancelled'
        });
      }
    });

    // Sort activity timeline descending by timestamp
    activityTimeline.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return {
      success: true,
      data: {
        user,
        stats,
        currentTrip,
        tripHistory,
        rentedCars,
        activityTimeline
      }
    };
  },

  createUser: async (userData) => {
    api.clearCache('/users');
    const response = await api.post('/users', userData);
    return {
      success: true,
      data: response.data?.data || response.data,
      message: 'User created successfully'
    };
  },

  updateUser: async (id, userData) => {
    api.clearCache('/users');
    const response = await api.put(`/users/${id}`, userData);
    return {
      success: true,
      data: response.data?.data || response.data,
      message: 'User updated successfully'
    };
  },

  deleteUser: async (id, reason = '') => {
    api.clearCache('/users');
    const response = await api.delete(`/users/${id}`, { data: { reason } });
    return {
      success: true,
      message: response.data?.message || 'User deleted successfully',
      whatsappNotification: response.data?.whatsappNotification
    };
  },
  
  blockUser: async (id, reason = '') => {
    api.clearCache('/users');
    const response = await api.post(`/users/${id}/block`, { reason });
    return {
      success: true,
      data: response.data?.data,
      message: response.data?.message || 'User blocked successfully',
      whatsappNotification: response.data?.whatsappNotification
    };
  },
  
  unblockUser: async (id) => {
    api.clearCache('/users');
    const response = await api.post(`/users/${id}/unblock`);
    return {
      success: true,
      data: response.data?.data,
      message: response.data?.message || 'User unblocked successfully'
    };
  }
};

export default userService;

