/* Cross-device sync via Supabase (optional). Falls back to local-only if not configured. */
(function () {
  const TABLE = 'tracker_states';
  let client = null;
  let session = null;
  let channel = null;
  let pushTimer = null;
  let cb = { onState: () => {}, onStatus: () => {}, getState: () => null };

  function cfg() {
    // localStorage override wins, so a device can be set up without editing the repo.
    let url = '', key = '';
    try {
      const o = JSON.parse(localStorage.getItem('supa-cfg') || 'null');
      if (o) { url = o.url || ''; key = o.anonKey || ''; }
    } catch (e) {}
    if ((!url || !key) && window.SUPA) { url = url || window.SUPA.url; key = key || window.SUPA.anonKey; }
    return { url: (url || '').trim(), key: (key || '').trim() };
  }

  function appUrl() { return location.origin + location.pathname; }

  function status() {
    const c = cfg();
    if (!window.supabase) return 'nolib';
    if (!c.url || !c.key) return 'unconfigured';
    if (!session) return 'signedout';
    return 'synced';
  }
  function emitStatus() { cb.onStatus(status(), session && session.user ? session.user.email : ''); }

  async function init(callbacks) {
    cb = Object.assign(cb, callbacks || {});
    const c = cfg();
    if (!window.supabase || !c.url || !c.key) { emitStatus(); return; }
    try {
      client = window.supabase.createClient(c.url, c.key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      const { data } = await client.auth.getSession();
      session = data ? data.session : null;
      client.auth.onAuthStateChange((_ev, s) => {
        session = s;
        emitStatus();
        if (s) { pull().then(subscribe); }
        else if (channel) { client.removeChannel(channel); channel = null; }
      });
      emitStatus();
      if (session) { await pull(); subscribe(); }
    } catch (e) { emitStatus(); }
  }

  function subscribe() {
    if (!client || !session || channel) return;
    try {
      channel = client
        .channel('tracker-' + session.user.id)
        .on('postgres_changes',
          { event: '*', schema: 'public', table: TABLE, filter: 'user_id=eq.' + session.user.id },
          (payload) => {
            const row = payload.new;
            const local = cb.getState();
            if (row && row.data && (!local || (row.updated_at || 0) > (local.updatedAt || 0))) {
              cb.onState(row.data);
            }
          })
        .subscribe();
    } catch (e) {}
  }

  async function pull() {
    if (!client || !session) return;
    try {
      const { data, error } = await client.from(TABLE)
        .select('data,updated_at').eq('user_id', session.user.id).maybeSingle();
      if (error) return;
      const local = cb.getState();
      if (data && data.data) {
        if (!local || (data.updated_at || 0) > (local.updatedAt || 0)) cb.onState(data.data);
        else if ((local.updatedAt || 0) > (data.updated_at || 0)) await push(local);
      } else if (local) {
        await push(local); // first time: seed the cloud from this device
      }
      emitStatus();
    } catch (e) {}
  }

  async function push(state) {
    if (!client || !session || !state) return;
    try {
      await client.from(TABLE).upsert({
        user_id: session.user.id,
        data: state,
        updated_at: state.updatedAt || Date.now()
      }, { onConflict: 'user_id' });
    } catch (e) {}
  }

  function schedulePush(state) {
    if (!client || !session) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => push(state), 1200);
  }

  async function signIn(email) {
    if (!client) throw new Error('Sync is not configured yet.');
    const { error } = await client.auth.signInWithOtp({
      email: email,
      options: { emailRedirectTo: appUrl() }
    });
    if (error) throw error;
  }
  async function signOut() { if (client) { try { await client.auth.signOut(); } catch (e) {} } }

  function saveConfig(url, anonKey) {
    try { localStorage.setItem('supa-cfg', JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })); } catch (e) {}
  }

  // Read a page's title/description via your own Supabase Edge Function ("fetch-meta").
  // Returns {title, description} or null if the function isn't deployed / you're signed out.
  async function fetchMeta(url) {
    if (!client || !session) return null;
    try {
      const { data, error } = await client.functions.invoke('fetch-meta', { body: { url } });
      if (error || !data) return null;
      return { title: data.title || '', description: data.description || '' };
    } catch (e) { return null; }
  }

  window.Sync = { init, pull, schedulePush, signIn, signOut, saveConfig, fetchMeta, status, emailOf: () => session && session.user ? session.user.email : '' };
})();
