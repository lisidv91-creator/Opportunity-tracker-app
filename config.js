// Supabase connection for cross-device sync.
// Fill these in from your Supabase project: Settings -> API.
// Both values are safe to commit — the "anon" key is a public client key,
// and Row Level Security keeps each account's data private.
// Leave them empty and the app still works fully (local-only, offline).
window.SUPA = {
  url: "",      // e.g. https://abcdefghijkl.supabase.co
  anonKey: ""   // the Project API key labelled "anon" / "public"
};
