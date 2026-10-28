/** @type {import('next').NextConfig} */
const remotePatterns = [
  { protocol: 'http', hostname: 'localhost' },
  { protocol: 'http', hostname: '127.0.0.1' },
  { protocol: 'https', hostname: '**.amazonaws.com' },
  { protocol: 'https', hostname: 'images.unsplash.com' },
]

try {
  const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || '')
  remotePatterns.push({
    protocol: apiUrl.protocol.replace(':', ''),
    hostname: apiUrl.hostname,
    ...(apiUrl.port ? { port: apiUrl.port } : {}),
  })
} catch {}

for (const host of (process.env.NEXT_PUBLIC_IMAGE_HOSTS || '').split(',').map((value) => value.trim()).filter(Boolean)) {
  remotePatterns.push({ protocol: 'https', hostname: host })
}

const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  reactStrictMode: true,
  images: {
    remotePatterns,
    // Local Django media is loaded directly in the browser. The optimizer's
    // protection against fetching private network addresses remains enabled.
    unoptimized: ['localhost', '127.0.0.1', '[::1]'].includes(
      new URL(process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1').hostname,
    ),
  },
  env: {
    API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
}

module.exports = nextConfig
