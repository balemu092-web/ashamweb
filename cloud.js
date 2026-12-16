
// =====================================================
// MADA DIGITAL - CENTRAL SUPABASE CLOUD CONNECTION
// =====================================================

const SUPABASE_URL = "https://bcwclxkufutprxbquidf.supabase.co";
const SUPABASE_KEY = "sb_publishable_DriMFF_fEXDPY-rjO4KQzg_EezutQPX";

if (!window.supabase) {
  throw new Error("Supabase library is not loaded. Check the Supabase CDN script.");
}

const madaSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.madaSupabase = madaSupabase;

console.log("MADA DIGITAL CLOUD INITIALIZED");

// =====================================================
// 1. CLOUD CONNECTION TEST
// =====================================================

window.testMadaCloud = async function () {
  try {
    const { data, error } = await madaSupabase
      .from("connection_test")
      .select("*")
      .limit(1);

    if (error) {
      console.warn("Connection test table unavailable:", error.message);
      return false;
    }

    console.log("MADA CLOUD CONNECTION SUCCESSFUL", data);
    return true;
  } catch (error) {
    console.error("Cloud test error:", error.message);
    return false;
  }
};

window.testMadaCloud();

// =====================================================
// 2. DRIVER AUTHENTICATION
// =====================================================

window.madaDriverAuth = {

  async register(fullName, phone, email, password) {
    const { data, error } = await madaSupabase.auth.signUp({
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
      await madaSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    const user = data.user;

    const { data: profile, error: profileReadError } =
      await madaSupabase
        .from("mada_driver_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (profileReadError) throw profileReadError;

    if (!profile) {
      const { error: profileError } = await madaSupabase
        .from("mada_driver_profiles")
        .insert({
          user_id: user.id,
          full_name: user.user_metadata?.full_name || "",
          phone: user.user_metadata?.phone || "",
          digital_id_status: "pending"
        });

      if (profileError) throw profileError;
    }

    return data;
  },

  async logout() {
    const { error } = await madaSupabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    return await madaSupabase.auth.getSession();
  }
};

console.log("MADA DRIVER AUTH READY");

// =====================================================
// 3. OPERATOR QUEUE CONTROL
// =====================================================

window.madaOperator = {

  async assignQueue(reservationId) {
    const { data, error } = await madaSupabase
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
    const { data, error } = await madaSupabase
      .rpc("mada_get_pending_reservations", {
        p_terminal_code: terminalCode
      });

    if (error) throw error;
    return data;
  }
};

console.log("MADA OPERATOR CONTROL READY");

// =====================================================
// 4. CONTROL OFFICER AUTHENTICATION
// =====================================================

window.madaOfficerAuth = {

  async login(email, password) {
    const { data, error } =
      await madaSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    const { data: officer, error: officerError } =
      await madaSupabase
        .from("mada_control_officers")
        .select("officer_role, active")
        .eq("user_id", data.user.id)
        .maybeSingle();

    if (officerError) throw officerError;

    if (
      !officer ||
      !officer.active ||
      !["recovery", "super_admin"].includes(officer.officer_role)
    ) {
      await madaSupabase.auth.signOut();
      throw new Error("የControl Officer ፈቃድ የለዎትም።");
    }

    return data;
  },

  async resetDriverPassword(driverUserId, reason) {
    const { data: sessionData } =
      await madaSupabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error("መጀመሪያ Login ያድርጉ።");
    }

    const { data, error } =
      await madaSupabase.functions.invoke(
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
    const { error } = await madaSupabase.auth.signOut();
    if (error) throw error;
  }
};

console.log("MADA CONTROL OFFICER AUTH READY");

// =====================================================
// 5. STAFF AUTHENTICATION
// =====================================================

window.madaStaffAuth = {

  async login(username, password) {
    if (!madaSupabase) {
      throw new Error("Supabase connection missing.");
    }

    const cleanUsername = username.trim().toLowerCase();

    if (!cleanUsername || !password) {
      throw new Error("Username እና Password ያስገቡ።");
    }

    const internalEmail =
      `${cleanUsername}@staff.mada.internal`;

    const { data, error } =
      await madaSupabase.auth.signInWithPassword({
        email: internalEmail,
        password
      });

    if (error) throw error;

    const { data: staff, error: staffError } =
      await madaSupabase
        .from("mada_staff_profiles")
        .select(
          "username, full_name, department_id, staff_status, must_change_password"
        )
        .eq("user_id", data.user.id)
        .maybeSingle();

    if (staffError || !staff || staff.staff_status !== "active") {
      await madaSupabase.auth.signOut();
      throw new Error("የሰራተኛ መለያ አልተፈቀደም።");
    }

    return {
      user: data.user,
      staff: staff,
      mustChangePassword:
        staff.must_change_password === true ||
        data.user.user_metadata?.must_change_password === true
    };
  },

  async changePassword(newPassword) {
    if (!newPassword || newPassword.length < 8) {
      throw new Error("Password ቢያንስ 8 ቁምፊዎች መሆን አለበት።");
    }

    const { data: sessionData } =
      await madaSupabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error("እባክዎ Login ያድርጉ።");
    }

    const { error } = await madaSupabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;

    const { data, error: functionError } =
      await madaSupabase.functions.invoke(
        "mada-complete-staff-password-change"
      );

    if (functionError) throw functionError;

    if (!data?.success) {
      throw new Error(
        data?.error || "Password change confirmation failed."
      );
    }

    return true;
  },

  async logout() {
    const { error } = await madaSupabase.auth.signOut();
    if (error) throw error;
  }
};

console.log("MADA STAFF AUTH READY");

// =====================================================
// 6. AUTH SESSION HELPER
// =====================================================

window.madaAuthSession = {

  async getCurrentSession() {
    const { data, error } =
      await madaSupabase.auth.getSession();

    if (error) throw error;
    return data.session;
  },

  async getCurrentUser() {
    const { data, error } =
      await madaSupabase.auth.getUser();

    if (error) throw error;
    return data.user;
  },

  async logoutAll() {
    const { error } =
      await madaSupabase.auth.signOut();

    if (error) throw error;
    return true;
  }
};

console.log("MADA DIGITAL ALL AUTH MODULES READY");
