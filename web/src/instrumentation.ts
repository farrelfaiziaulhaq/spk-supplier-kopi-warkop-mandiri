export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.WM_DEMO_CATALOG === "1"
  ) {
    const { loadDemoCatalog } = await import("./demo-catalog");
    await loadDemoCatalog();
  }
}
