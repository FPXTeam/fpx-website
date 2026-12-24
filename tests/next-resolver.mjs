// Test-only resolver: lets Node load Next.js subpath exports (for example "next/server") without the bundler.
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const mapped = new URL("../" + specifier.slice(2) + ".ts", import.meta.url);
    return nextResolve(mapped.href, context);
  }
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith("next/") && !specifier.endsWith(".js")) return nextResolve(specifier + ".js", context);
    throw error;
  }
}
