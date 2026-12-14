const MADA_SUPABASE_URL = 'https://bcwclxkufutprxbquidf.supabase.co';
const MADA_SUPABASE_KEY = 'sb_publishable_DriMFF_fEXDPY-rjO4KQzg_EezutQPX';

let madaClient = null;

function getMadaClient() {
  if (madaClient) return madaClient;
  if (!window.supabase || !window.supabase.createClient) {
    console.error('Supabase SDK is not loaded yet.');
    return null;
  }
  madaClient = window.supabase.createClient(MADA_SUPABASE_URL, MADA_SUPABASE_KEY);
  return madaClient;
}

window.MadaCloud = {
  url: MADA_SUPABASE_URL,
  client: getMadaClient
};
