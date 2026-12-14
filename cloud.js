// MADA DIGITAL - SUPABASE CLOUD CONNECTION

const SUPABASE_URL = "MADA-Digital Project";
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
      .from("mada_online_reservations")
      .select("id, vehicle_id, reservation_date, status")
      .eq("terminal_code", terminalCode)
      .eq("status", "pending")
      .order("reservation_date");

    if (error) throw error;
    return data;
  }
};

console.log("MADA OPERATOR CONTROL READY");
