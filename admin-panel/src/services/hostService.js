import api from './api';

const hostService = {
  getAllHosts: async (options = {}) => {
    const { params = {}, signal, forceRefresh = false } = options;
    const response = await api.getCached('/users', { params, signal, forceRefresh, ttlMs: 20000 });
    const allUsers = response.data?.data || response.data || [];
    const hosts = allUsers.filter(u => u.accountType === 'host' || (u.listedCars && u.listedCars > 0));
    return { data: hosts };
  },

  getHostDetails: async (hostId, options = {}) => {
    const { forceRefresh = false } = options;

    // 1. Fetch users, vehicles, and bookings in parallel
    const [usersRes, vehiclesRes, bookingsRes] = await Promise.all([
      api.getCached('/users', { forceRefresh, ttlMs: 20000 }),
      api.getCached('/vehicles', { params: { admin: true }, forceRefresh, ttlMs: 20000 }),
      api.getCached('/bookings', { forceRefresh, ttlMs: 15000 })
    ]);

    const allUsers = usersRes.data?.data || usersRes.data || [];
    const allVehicles = Array.isArray(vehiclesRes.data?.data) ? vehiclesRes.data.data : (Array.isArray(vehiclesRes.data) ? vehiclesRes.data : []);
    const allBookings = bookingsRes.data?.data || bookingsRes.data || [];

    // 2. Identify Host Profile
    const host = allUsers.find(u => String(u.id) === String(hostId)) || {
      id: hostId,
      name: 'Host User',
      phone: '',
      email: '',
      city: 'India',
      status: 'active',
      created_at: new Date().toISOString()
    };

    // 3. Find Host's Vehicles
    const hostVehicles = allVehicles.filter(v => {
      const ownerId = v.owner_id || v.owner?.id;
      const ownerPhone = v.owner?.phone_number || v.owner?.phone;
      return String(ownerId) === String(hostId) || (host.phone && ownerPhone === host.phone);
    });

    const hostVehicleIdSet = new Set(hostVehicles.map(v => v.id));

    // 4. Find Bookings for Host's Vehicles
    const hostBookings = allBookings.filter(b => {
      const vId = b.vehicle_id || b.vehicle?.id;
      const ownerId = b.vehicle?.owner_id || b.vehicle?.owner?.id;
      return hostVehicleIdSet.has(vId) || String(ownerId) === String(hostId);
    });

    // 5. Compute Real Host Performance Stats
    const totalCars = hostVehicles.length;
    const totalBookings = hostBookings.length;
    const activeRentals = hostBookings.filter(b => b.status === 'active' || b.status === 'confirmed').length;
    const completedRentals = hostBookings.filter(b => b.status === 'completed').length;
    const cancelledRentals = hostBookings.filter(b => b.status === 'cancelled').length;

    const totalRevenue = hostBookings
      .filter(b => b.status === 'completed' || b.status === 'confirmed' || b.status === 'active')
      .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyRevenue = hostBookings
      .filter(b => {
        if (b.status === 'cancelled') return false;
        const d = new Date(b.created_at || b.start_date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    const validRevenueBookingsCount = activeRentals + completedRentals;
    const avgBookingValue = validRevenueBookingsCount > 0 
      ? Math.round(totalRevenue / validRevenueBookingsCount) 
      : 0;

    const stats = {
      totalCars,
      totalBookings,
      activeRentals,
      completedRentals,
      cancelledRentals,
      totalRevenue,
      monthlyRevenue,
      avgBookingValue
    };

    // 6. Compute Financial Breakdown
    const completedEarnings = hostBookings
      .filter(b => b.status === 'completed')
      .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    const pendingPayments = hostBookings
      .filter(b => b.payment_status === 'unpaid' && b.status !== 'cancelled')
      .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    const refundAmount = hostBookings
      .filter(b => b.payment_status === 'refunded' || b.refund_amount)
      .reduce((sum, b) => sum + Number(b.refund_amount || b.total_price || 0), 0);

    const revenueBreakdown = {
      totalEarnings: totalRevenue,
      currentMonthEarnings: monthlyRevenue,
      completedEarnings,
      pendingPayments,
      refundAmount
    };

    // 7. Format Host's Listed Vehicles with Performance
    const cars = hostVehicles.map(v => {
      const brand = v.brand || v.make || '';
      const model = v.model || '';
      const carName = v.name || `${brand} ${model}`.trim() || 'Vehicle';
      
      const vehicleBookings = hostBookings.filter(b => (b.vehicle_id || b.vehicle?.id) === v.id);
      const vehicleEarnings = vehicleBookings
        .filter(b => b.status !== 'cancelled')
        .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

      return {
        id: v.id,
        name: carName,
        brand,
        model,
        registrationNumber: v.registration_number || v.rc_number || '—',
        pricePerDay: Number(v.price_per_day || 0),
        isAvailable: Boolean(v.is_available),
        availability: v.is_available ? 'available' : 'unavailable',
        status: v.status || 'active',
        approvalStatus: v.status === 'active' ? 'approved' : (v.status === 'rejected' ? 'rejected' : 'pending'),
        image: v.image_url || v.images?.[0] || null,
        images: v.images || [],
        city: v.city || v.pickup_location || 'India',
        pickupLocation: v.pickup_location || v.city || 'India',
        totalBookings: vehicleBookings.length,
        totalEarnings: vehicleEarnings
      };
    });

    // 8. Format Host's Rental History
    const rentalHistory = hostBookings.map((b, idx) => {
      const brand = b.vehicle?.brand || '';
      const model = b.vehicle?.model || '';
      const carName = `${brand} ${model}`.trim() || 'Vehicle';
      return {
        id: b.id,
        visualId: `bk-${idx + 1}`,
        customerName: b.renter?.full_name || 'Customer',
        customerPhone: b.renter?.phone_number || '',
        customerAvatar: b.renter?.full_name?.charAt(0) || 'C',
        carName,
        brand,
        model,
        carImage: b.vehicle?.image_url || b.vehicle?.images?.[0] || null,
        startDate: b.start_date,
        endDate: b.end_date,
        amount: Number(b.total_price || 0),
        paymentStatus: b.payment_status || 'unpaid',
        status: b.status || 'pending',
        createdAt: b.created_at || b.start_date
      };
    });

    return {
      success: true,
      data: {
        host,
        stats,
        revenueBreakdown,
        cars,
        rentalHistory
      }
    };
  },

  createHost: async (hostData) => {
    api.clearCache('/users');
    const response = await api.post('/users', {
      ...hostData,
      accountType: 'host'
    });
    return {
      success: true,
      data: response.data?.data || response.data,
      message: 'Host registered successfully'
    };
  }
};

export default hostService;

