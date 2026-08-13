const { supabase } = require('../../config/supabase');
const whatsappService = require('../../services/whatsappService');

const getAllUsers = async (req, res, next) => {
  try {
    const includeDeleted = req.query.includeDeleted === 'true';

    let query = supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: users, error: usersError } = await query;

    if (usersError) throw usersError;

    // Fetch all bookings to compute stats
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('id, renter_id, total_price, status');

    // Fetch all vehicles to get user cities and list of owners
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('id, owner_id, city, status');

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

    const mappedUsers = (users || [])
      .filter(user => includeDeleted || (user.is_deleted !== true && user.status !== 'deleted'))
      .map(user => {
        const isDeleted = user.is_deleted === true || user.status === 'deleted';
        const isBlocked = user.is_blocked === true || user.status === 'blocked' || Number(user.trust_score ?? 100) < 20;
        const listedCars = vehicleCountMap[user.id] || 0;

        let derivedStatus = 'active';
        if (isDeleted) derivedStatus = 'deleted';
        else if (isBlocked) derivedStatus = 'blocked';
        else if (user.status) derivedStatus = user.status;

        return {
          id: user.id,
          name: user.full_name || 'User ' + (user.phone_number ? user.phone_number.slice(-4) : 'N/A'),
          email: user.email || '',
          phone: user.phone_number || '',
          city: user.city || vehicleCities[user.id] || 'India',
          created_at: user.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
          bookingCount: statsMap[user.id]?.count || 0,
          totalSpent: statsMap[user.id]?.spent || 0,
          status: derivedStatus,
          is_blocked: isBlocked,
          is_deleted: isDeleted,
          block_reason: user.block_reason || null,
          deleted_at: user.deleted_at || null,
          trust_score: user.trust_score,
          listedCars,
          accountType: listedCars > 0 || user.account_type === 'host' ? 'host' : 'customer'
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
    const { name, phone, email, city, status = 'active', accountType = 'user' } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }
    if (!name) {
      return res.status(400).json({ success: false, message: 'Full name is required' });
    }

    // 1. Check if user already exists in public.users
    const { data: existingProfile } = await supabase
      .from('users')
      .select('id, phone_number, is_deleted')
      .eq('phone_number', phone)
      .maybeSingle();

    if (existingProfile && !existingProfile.is_deleted) {
      return res.status(409).json({
        success: false,
        message: 'A user with this phone number already exists.'
      });
    }

    // 2. Create/Find user in auth.users
    const { data: authUsers } = await supabase.auth.admin.listUsers();
    let authUserId;
    const matchedAuthUser = authUsers?.users?.find(u => u.phone === phone);

    if (matchedAuthUser) {
      authUserId = matchedAuthUser.id;
    } else {
      const { data: newAuthUser, error: createUserError } = await supabase.auth.admin.createUser({
        phone: phone,
        phone_confirm: true,
        user_metadata: { full_name: name, email: email || '', account_type: accountType }
      });
      if (createUserError) throw createUserError;
      authUserId = newAuthUser.user.id;
    }

    // 3. Create or update record in public.users
    const isBlocked = status === 'blocked';
    const trustScore = isBlocked ? 0 : 100;

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .upsert({
        id: authUserId,
        phone_number: phone,
        full_name: name,
        email: email || '',
        city: city || 'India',
        status: status || 'active',
        is_blocked: isBlocked,
        is_deleted: false,
        deleted_at: null,
        trust_score: trustScore,
        is_dl_verified: false,
        cancellation_count: 0
      })
      .select()
      .single();

    if (profileError) throw profileError;

    return res.status(201).json({
      success: true,
      message: `${accountType === 'host' ? 'Host' : 'User'} created successfully`,
      data: {
        id: profile.id,
        name: profile.full_name || name,
        email: profile.email || email || '',
        phone: profile.phone_number,
        city: profile.city || city || 'India',
        created_at: profile.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
        bookingCount: 0,
        totalSpent: 0,
        status: status || 'active',
        is_blocked: isBlocked,
        is_deleted: false,
        accountType: accountType === 'host' ? 'host' : 'customer',
        listedCars: 0
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email, city, status } = req.body;

    const updates = {};
    if (name !== undefined) updates.full_name = name;
    if (phone !== undefined) updates.phone_number = phone;
    if (email !== undefined) updates.email = email;
    if (city !== undefined) updates.city = city;
    if (status !== undefined) {
      updates.status = status;
      updates.is_blocked = status === 'blocked';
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

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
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

    // 2. Perform Safe Soft Deletion in Database (Preserves historical foreign keys)
    const { error: profileError } = await supabase
      .from('users')
      .update({
        status: 'deleted',
        is_deleted: true,
        deleted_at: new Date().toISOString(),
        block_reason: reason
      })
      .eq('id', id);

    if (profileError) throw profileError;

    // 3. Deactivate associated vehicles if host
    if (isHost) {
      await supabase
        .from('vehicles')
        .update({ status: 'inactive' })
        .eq('owner_id', id);
    }

    // 4. Invalidate Supabase Auth account if possible
    try {
      await supabase.auth.admin.deleteUser(id);
    } catch (_) {
      // Soft delete in profiles is primary guard
    }

    // 5. Dispatch WhatsApp Notification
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

    // 6. Audit Log
    const auditRecord = {
      adminId: req.user?.id || 'admin',
      targetId: id,
      targetName: recipientName,
      targetPhone: recipientPhone || 'N/A',
      accountType,
      action: 'DELETE',
      reason,
      whatsappStatus: whatsappResult.sent ? 'SENT' : 'FAILED',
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
      .update({
        status: 'blocked',
        is_blocked: true,
        block_reason: reason,
        trust_score: 0
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 3. If Host, temporarily suspend listings so they are not bookable while blocked
    if (isHost) {
      await supabase
        .from('vehicles')
        .update({ status: 'under_review' })
        .eq('owner_id', id)
        .eq('status', 'active');
    }

    // 4. Dispatch WhatsApp Notification
    const whatsappResult = await whatsappService.sendAccountStatusNotification({
      phone: recipientPhone,
      name: recipientName,
      accountType,
      action: 'block',
      reason
    });

    // 5. Audit Log
    const auditRecord = {
      adminId: req.user?.id || 'admin',
      targetId: id,
      targetName: recipientName,
      targetPhone: recipientPhone,
      accountType,
      action: 'BLOCK',
      reason,
      whatsappStatus: whatsappResult.sent ? 'SENT' : 'FAILED',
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

    // 1. Fetch user profile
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

    // 2. Perform Account Unblock Operation
    const { data: profile, error } = await supabase
      .from('users')
      .update({
        status: 'active',
        is_blocked: false,
        block_reason: null,
        trust_score: 100
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 3. Restore vehicles if host
    if (isHost) {
      await supabase
        .from('vehicles')
        .update({ status: 'active' })
        .eq('owner_id', id)
        .eq('status', 'under_review');
    }

    // 4. Dispatch WhatsApp Notification
    const whatsappResult = await whatsappService.sendAccountStatusNotification({
      phone: recipientPhone,
      name: recipientName,
      accountType,
      action: 'activate',
      reason: ''
    });

    const entityLabel = isHost ? 'Host' : 'User';
    return res.status(200).json({
      success: true,
      message: `${entityLabel} account activated successfully`,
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

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser
};
