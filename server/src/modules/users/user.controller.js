const { supabase } = require('../../config/supabase');
const whatsappService = require('../../services/whatsappService');

const getAllUsers = async (req, res, next) => {
  try {
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (usersError) throw usersError;

    // Fetch all bookings to compute stats
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('id, renter_id, total_price, status');

    // Fetch all vehicles to get user cities and list of owners
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('owner_id, city');

    const statsMap = {};
    if (!bookingsError && bookings) {
      bookings.forEach(b => {
        if (!statsMap[b.renter_id]) {
          statsMap[b.renter_id] = { count: 0, spent: 0 };
        }
        if (b.status !== 'cancelled') {
          statsMap[b.renter_id].count += 1;
          statsMap[b.renter_id].spent += Number(b.total_price || 0);
        }
      });
    }

    const vehicleCities = {};
    const vehicleCountMap = {};
    if (vehicles) {
      vehicles.forEach(v => {
        if (v.city && !vehicleCities[v.owner_id]) {
          vehicleCities[v.owner_id] = v.city;
        }
        if (!vehicleCountMap[v.owner_id]) {
          vehicleCountMap[v.owner_id] = 0;
        }
        vehicleCountMap[v.owner_id] += 1;
      });
    }

    const mappedUsers = users.map(user => {
      const isBlocked = Number(user.trust_score || 0) < 20;
      const listedCars = vehicleCountMap[user.id] || 0;
      return {
        id: user.id,
        name: user.full_name || 'User ' + user.phone_number.slice(-4),
        email: '',
        phone: user.phone_number,
        city: vehicleCities[user.id] || 'India',
        created_at: user.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
        bookingCount: statsMap[user.id]?.count || 0,
        totalSpent: statsMap[user.id]?.spent || 0,
        status: isBlocked ? 'blocked' : 'active',
        trust_score: user.trust_score,
        listedCars,
        accountType: listedCars > 0 ? 'host' : 'customer'
      };
    });

    return res.status(200).json({
      success: true,
      data: mappedUsers
    });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, phone, email, city, status } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }

    // 1. Create user in auth.users
    const { data: authUsers } = await supabase.auth.admin.listUsers();
    let authUserId;
    const matchedAuthUser = authUsers?.users?.find(u => u.phone === phone);

    if (matchedAuthUser) {
      authUserId = matchedAuthUser.id;
    } else {
      const { data: newAuthUser, error: createUserError } = await supabase.auth.admin.createUser({
        phone: phone,
        phone_confirm: true
      });
      if (createUserError) throw createUserError;
      authUserId = newAuthUser.user.id;
    }

    // 2. Create profile user in public.users
    const trustScore = status === 'blocked' ? 0 : 100;
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .upsert({
        id: authUserId,
        phone_number: phone,
        full_name: name || null,
        trust_score: trustScore,
        is_dl_verified: false,
        cancellation_count: 0
      })
      .select()
      .single();

    if (profileError) throw profileError;

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: profile.id,
        name: profile.full_name || name,
        email: email || '',
        phone: profile.phone_number,
        city: city || 'India',
        created_at: profile.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
        bookingCount: 0,
        totalSpent: 0,
        status: status || 'active'
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, status } = req.body;

    const updates = {};
    if (name !== undefined) updates.full_name = name;
    if (phone !== undefined) updates.phone_number = phone;
    if (status !== undefined) {
      updates.trust_score = status === 'blocked' ? 0 : 100;
    }

    const { data: profile, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reason = (req.body?.reason || req.query?.reason || '')?.trim();

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Reason is required for deleting an account'
      });
    }

    // 1. Fetch user profile and vehicle ownership before deletion
    const { data: targetUser } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    const { data: userVehicles } = await supabase
      .from('vehicles')
      .select('id')
      .eq('owner_id', id);

    const isHost = Array.isArray(userVehicles) && userVehicles.length > 0;
    const accountType = isHost ? 'host' : 'user';
    const recipientPhone = targetUser?.phone_number;
    const recipientName = targetUser?.full_name || (isHost ? 'Host' : 'User');

    // 2. Perform Account Deletion
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) {
      // Fallback: if auth deletion fails or role issue, try deleting profile directly
      const { error: profileError } = await supabase
        .from('users')
        .delete()
        .eq('id', id);
      if (profileError) throw profileError;
    }

    // 3. Dispatch WhatsApp Notification
    let whatsappResult = { sent: false, message: 'No registered phone number found' };
    if (recipientPhone) {
      whatsappResult = await whatsappService.sendAccountStatusNotification({
        phone: recipientPhone,
        name: recipientName,
        accountType,
        action: 'delete',
        reason
      });
    }

    // 4. Audit Log
    const auditRecord = {
      adminId: req.user?.id || 'admin',
      targetId: id,
      targetName: recipientName,
      targetPhone: recipientPhone || 'N/A',
      accountType,
      action: 'DELETE',
      reason,
      whatsappStatus: whatsappResult.sent ? 'SENT' : 'FAILED',
      whatsappMessage: whatsappResult.message,
      timestamp: new Date().toISOString()
    };
    console.log(`[AUDIT LOG] ${JSON.stringify(auditRecord)}`);

    const entityLabel = isHost ? 'Host' : 'User';
    const mainMessage = `${entityLabel} deleted successfully`;

    return res.status(200).json({
      success: true,
      message: mainMessage,
      whatsappNotification: {
        sent: whatsappResult.sent,
        message: whatsappResult.message || (whatsappResult.sent ? 'Notification sent successfully' : 'Notification delivery failed')
      }
    });
  } catch (error) {
    next(error);
  }
};

const blockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reason = (req.body?.reason || '')?.trim();

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Reason is required for blocking an account'
      });
    }

    // 1. Fetch user profile and vehicle status
    const { data: targetUser, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const { data: userVehicles } = await supabase
      .from('vehicles')
      .select('id')
      .eq('owner_id', id);

    const isHost = Array.isArray(userVehicles) && userVehicles.length > 0;
    const accountType = isHost ? 'host' : 'user';
    const recipientPhone = targetUser.phone_number;
    const recipientName = targetUser.full_name || (isHost ? 'Host' : 'User');

    // 2. Perform Account Block Operation
    const { data: profile, error } = await supabase
      .from('users')
      .update({ trust_score: 0 })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 3. Dispatch WhatsApp Notification
    const whatsappResult = await whatsappService.sendAccountStatusNotification({
      phone: recipientPhone,
      name: recipientName,
      accountType,
      action: 'block',
      reason
    });

    // 4. Audit Log
    const auditRecord = {
      adminId: req.user?.id || 'admin',
      targetId: id,
      targetName: recipientName,
      targetPhone: recipientPhone,
      accountType,
      action: 'BLOCK',
      reason,
      whatsappStatus: whatsappResult.sent ? 'SENT' : 'FAILED',
      whatsappMessage: whatsappResult.message,
      timestamp: new Date().toISOString()
    };
    console.log(`[AUDIT LOG] ${JSON.stringify(auditRecord)}`);

    const entityLabel = isHost ? 'Host' : 'User';
    const mainMessage = `${entityLabel} blocked successfully`;

    return res.status(200).json({
      success: true,
      message: mainMessage,
      data: profile,
      whatsappNotification: {
        sent: whatsappResult.sent,
        message: whatsappResult.message || (whatsappResult.sent ? 'Notification sent successfully' : 'Notification delivery failed')
      }
    });
  } catch (error) {
    next(error);
  }
};

const unblockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: profile, error } = await supabase
      .from('users')
      .update({ trust_score: 100 })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: 'User unblocked successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser
};
