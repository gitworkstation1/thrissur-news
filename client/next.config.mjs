/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a story photo grow into the article page when it's tapped (see StoryImage).
  experimental: { viewTransition: true },

  // Images are resized/compressed by Cloudinary itself (see src/lib/cloudinaryLoader.ts):
  // phones download a WebP sized for the slot instead of the full camera original.
  images: {
    loader: 'custom',
    loaderFile: './src/lib/cloudinaryLoader.ts',
  },
  
  // --- ⚡ NEW: The Security Proxy Tunnel for Cookies ---
  async rewrites() {
    return [
      {
        source: '/backend/:path*',
        // Use your localhost URL if you are currently testing locally, 
        // otherwise leave this as your Render URL for production!
        destination: 'https://thrissur-news-backend.onrender.com/api/:path*'
      }
    ]
  }
};

export default nextConfig;