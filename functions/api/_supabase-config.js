function requiredEnvValue(env, name) {
  const value = String(env?.[name] || '').trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function keyWithPrefix(env, name, prefix) {
  const key = requiredEnvValue(env, name);
  if (!key.startsWith(prefix)) {
    throw new Error(`${name} must start with ${prefix}`);
  }
  return key;
}

export function getPublishableSupabaseConfig(env) {
  return {
    url: requiredEnvValue(env, 'SUPABASE_URL').replace(/\/$/, ''),
    key: keyWithPrefix(env, 'SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_'),
  };
}

export function getSecretSupabaseConfig(env) {
  const supabaseUrl = requiredEnvValue(env, 'SUPABASE_URL').replace(/\/$/, '');
  const selfHosted = String(env?.WMS_DB_BACKEND || '').trim().toLowerCase() === 'selfhost';
  return {
    // url = database REST base (self-hosted API saat cutover, Supabase bila flag mati).
    url: selfHosted ? requiredEnvValue(env, 'WMS_DB_URL').replace(/\/$/, '') : supabaseUrl,
    // supabaseUrl = Auth/Storage/Edge Functions/users, tetap Supabase.
    supabaseUrl,
    key: keyWithPrefix(env, 'SUPABASE_SECRET_KEY', 'sb_secret_'),
  };
}
