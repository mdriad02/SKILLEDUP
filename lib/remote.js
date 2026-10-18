// Supabase connection, used when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set
// (e.g. on Vercel, where the filesystem is read-only). Without them the app uses local files.
const ENABLED = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const TABLE = 'site_content';
const ROW_ID = 'main';
const BUCKET = 'uploads';

let client = null;
function supabase() {
  if (!client) {
    const { createClient } = require('@supabase/supabase-js');
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

module.exports = { ENABLED, TABLE, ROW_ID, BUCKET, supabase };
