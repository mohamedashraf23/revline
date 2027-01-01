/** Creates or updates the auth tables on boot, as the Python API does for its own. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getMigrations } = await import("better-auth/db/migration");
    const { auth } = await import("./lib/auth/server");
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
  }
}
