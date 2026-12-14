// MADA DIGITAL - SUPABASE CLOUD CONNECTION

const SUPABASE_URL = "የእርስዎ_SUPABASE_PROJECT_URL";
const SUPABASE_KEY = "የእርስዎ_SUPABASE_PUBLISHABLE_KEY";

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
