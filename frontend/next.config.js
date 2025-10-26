/** @type {import('next').NextConfig} */
const nextConfig = {
  // Amplify를 위한 설정
  output: 'standalone',
  images: {
    unoptimized: true
  },
  // standalone 모드에서 환경변수 파일 포함
  outputFileTracingIncludes: {
    '/api/*': ['../.env.production', '../.env']
  }
}

module.exports = nextConfig
