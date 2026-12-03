// Ψεύτικο Supabase για τους ελέγχους. Κρατάει τα δεδομένα στη μνήμη του περιηγητή,
// ώστε οι έλεγχοι να μην αγγίζουν ποτέ την πραγματική βάση.
const KINDS = ['cars', 'rentals', 'customers', 'logs', 'settings'];
window.supabase = { createClient() {
  const db = {}; window.__db = db; let sess = null; const cbs = [];
  const q = () => ({
    select() { return this; },
    range(a, b) { return Promise.resolve({ data: Object.values(db).slice(a, b + 1), error: null }); },
    upsert(r) {
      // Ίδιος περιορισμός με την πραγματική βάση (items_kind_check στο setup.sql)
      if (!KINDS.includes(r.kind)) return Promise.resolve({ error: { message: 'new row violates check constraint "items_kind_check"' } });
      db[r.id] = r; return Promise.resolve({ error: null });
    },
    delete() { return { eq: (k, v) => { delete db[v]; return Promise.resolve({ error: null }); } }; },
  });
  return {
    from: q,
    auth: {
      getSession: async () => ({ data: { session: sess } }),
      onAuthStateChange(cb) { cbs.push(cb); },
      async signInWithPassword({ email }) { sess = { user: { id: 'u1', email } }; cbs.forEach(c => c('SIGNED_IN', sess)); return { data: { session: sess }, error: null }; },
      async signUp(x) { return this.signInWithPassword(x); },
      async signOut() { sess = null; cbs.forEach(c => c('SIGNED_OUT', null)); },
      async resetPasswordForEmail() { return { error: null }; },
      async updateUser() { return { error: null }; },
    },
    storage: { from: () => ({
      upload: async (p, f) => { (window.__up = window.__up || []).push([f.name, f.size, f.type]); return { error: null }; },
      createSignedUrl: async () => ({ data: { signedUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' } }),
      createSignedUrls: async ps => ({ data: ps.map(p => ({ path: p, signedUrl: '#' })) }),
      remove: async () => ({}),
    }) },
  };
} };
