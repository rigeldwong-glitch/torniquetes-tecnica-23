/** @type {import('next').NextConfig} */
const nextConfig = {
  // Las fotos de Supabase Storage se sirven desde el dominio del proyecto.
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
};
export default nextConfig;
