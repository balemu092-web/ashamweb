// MADA DIGITAL - SUPABASE CLOUD CONNECTION

const SUPABASE_URL = "https://bcwclxkufutprxbquidf.supabase.co";
const SUPABASE_KEY = "sb_publishable_DriMFF_fEXDPY-rjO4KQzg_EezutQPX";

const madaSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.madaSupabase = madaSupabase;

console.log("Mada Digital Cloud Connected");

// Connection Test
async function testMadaCloud() {
  const { data, error } = await madaSupabase
    .from("connection_test")
    .select("*")
    .limit(1);

  if (error) {
    console.error("Cloud Error:", error.message);
    return false;
  }

  console.log("Mada Digital Cloud Connected Successfully!", data);
  return true;
}

testMadaCloud();

// MADA DIGITAL - DRIVER AUTHENTICATION

window.madaDriverAuth = {
  async register(fullName, phone, email, password) {
    const { data, error } = await window.madaSupabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone
        }
      }
    });

    if (error) throw error;
    return data;
  },

  async login(email, password) {
    const { data, error } =
      await window.madaSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    const user = data.user;

    const { data: profile } = await window.madaSupabase
      .from("mada_driver_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile) {
      const { error: profileError } = await window.madaSupabase
        .from("mada_driver_profiles")
        .insert({
          user_id: user.id,
          full_name: user.user_metadata.full_name || "",
          phone: user.user_metadata.phone || "",
          digital_id_status: "pending"
        });

      if (profileError) throw profileError;
    }

    return data;
  },

  async logout() {
    const { error } = await window.madaSupabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    return await window.madaSupabase.auth.getSession();
  }
};

console.log("MADA DRIVER AUTH READY");

// MADA DIGITAL - OPERATOR QUEUE CONTROL

window.madaOperator = {
  async assignQueue(reservationId) {
    const { data, error } = await window.madaSupabase
      .rpc("mada_assign_queue", {
        p_reservation_id: reservationId
      });

    if (error) throw error;

    return {
      success: true,
      queueNumber: data
    };
  },

  
  
  async getPendingReservations(terminalCode) {
    const { data, error } = await window.madaSupabase
      .rpc("mada_get_pending_reservations", {
        p_terminal_code: terminalCode
      });

    if (error) throw error;
    return data;
  }
};

console.log("MADA OPERATOR CONTROL READY");

// MADA DIGITAL - CONTROL OFFICER AUTH
window.madaOfficerAuth = {
  async login(email, password) {
    const { data, error } =
      await window.madaSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    const { data: officer, error: officerError } =
      await window.madaSupabase
        .from("mada_control_officers")
        .select("officer_role, active")
        .eq("user_id", data.user.id)
        .maybeSingle();

    if (officerError) throw officerError;

    if (!officer || !officer.active ||
        !["recovery", "super_admin"].includes(officer.officer_role)) {
      await window.madaSupabase.auth.signOut();
      throw new Error("የRecovery Officer ፈቃድ የለዎትም።");
    }

    return data;
  },

  async resetDriverPassword(driverUserId, reason) {
    const { data: { session } } =
      await window.madaSupabase.auth.getSession();

    if (!session) throw new Error("መጀመሪያ Login አድርግ።");

    const { data, error } =
      await window.madaSupabase.functions.invoke(
        "mada-reset-driver-password",
        {
          body: {
            driver_user_id: driverUserId,
            recovery_reason: reason
          }
        }
      );

    if (error) throw error;
    return data;
  },

  async logout() {
    const { error } = await window.madaSupabase.auth.signOut();
    if (error) throw error;
  }
};

console.log("MADA CONTROL OFFICER AUTH READY");
// MADA DIGITAL - STAFF AUTHENTICATION
window.madaStaffAuth = {
  async login(username, password) {
    const supabase = window.madaSupabase;
    if (!supabase) throw new Error("Supabase connection missing.");

    const cleanUsername = username.trim().toLowerCase();
    const internalEmail = `${cleanUsername}@staff.mada.internal`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password
    });

    if (error) throw error;

    const { data: staff, error: staffError } = await supabase
      .from("mada_staff_profiles")
      .select("username, full_name, department_id, staff_status, must_change_password")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (staffError || !staff || staff.staff_status !== "active") {
      await supabase.auth.signOut();
      throw new Error("የሰራተኛ መለያ አልተፈቀደም።");
    }

    return {
      user: data.user,
      staff,
      mustChangePassword:
        staff.must_change_password === true ||
        data.user.user_metadata?.must_change_password === true
    };
  },

  async changePassword(newPassword) {
    if (newPassword.length < 8) {
      throw new Error("Password ቢያንስ 8 ፊደላት መሆን አለበት።");
    }

    const supabase = window.madaSupabase;

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw new Error("እባክዎ Login ያድርጉ።");

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });
    if (error) throw error;

    const { data, error: functionError } =
      await supabase.functions.invoke(
        "mada-complete-staff-password-change"
      );

    if (functionError) throw functionError;
    if (!data?.success) {
      throw new Error(data?.error || "Password change confirmation failed.");
    }

    return true;
  },

  async logout() {
    const { error } = await window.madaSupabase.auth.signOut();
    if (error) throw error;
  }
};
