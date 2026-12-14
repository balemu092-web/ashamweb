const SUPABASE_URL = "https://bcwclxkufutprxbquidf.supabase.co";
const SUPABASE_KEY = "sb_publishable_DriMFF_fEXDPY-rjO4KQzg_EezutQPX";

const madaSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.madaSupabase = madaSupabase;

console.log("Mada Digital Supabase Connected");
madaSupabase
  .from("connection_test")
  .select("*")
  .limit(1)
  .then(({ data, error }) => {
    if (error) {
      alert("Connection Failed: " + error.message);
    } else {
      alert("Mada Digital Connected Successfully!");
    }
  });
