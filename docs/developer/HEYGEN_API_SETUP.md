# HeyGen API Key Setup Guide

**Status**: ⚠️ Configuration Required
**Priority**: Medium (Avatar feature only)
**Last Updated**: 2025-10-19

---

## 📌 Overview

This guide explains how to configure the HeyGen API key for local development. The HeyGen API is used for the **AI Avatar consultation feature** on the `/consultation` page.

### What is HeyGen?
HeyGen is an AI video platform that provides interactive streaming avatars. This project uses HeyGen to create a realistic AI doctor avatar that can:
- Speak and respond to patient questions
- Display natural facial expressions
- Provide visual medical consultation experience

---

## ⚠️ Current Status

### ✅ What's Already Working
- Backend APIs (AWS Cognito + DynamoDB)
- User authentication (login/signup)
- Patient management system
- Doctor dashboard
- All CRUD operations

### ❌ What Needs Configuration
- **Avatar consultation feature** (`/consultation` page)
- AI doctor avatar interaction
- Voice response system

**Bottom Line**: The platform is fully functional for user management and data operations. Only the avatar consultation feature requires HeyGen API configuration.

---

## 🔑 Setup Instructions

### Step 1: Get Your HeyGen API Key

1. **Create Account** (if you don't have one)
   - Visit https://www.heygen.com
   - Sign up for a free trial or paid account
   - Verify your email

2. **Access API Settings**
   - Go to https://app.heygen.com/settings
   - Navigate to **API** section in the left sidebar
   - You should see your API key listed

3. **Copy Your API Key**
   - Click "Copy" or manually select and copy the key
   - It looks like: `MmNkNTUxYTFhYzRlNGFiMjlkYTI1NzI2NGZjOTZkZGYtMTc1NTczNjYxMA==`
   - Keep it secure - treat it like a password

---

### Step 2: Configure Local Environment

**File to Edit**: `/frontend/.env.local`

1. **Open the file**:
   ```bash
   cd /Users/suhee/bench-aiden/entangle_interactive/frontend
   nano .env.local
   # or use your preferred editor
   ```

2. **Update the HeyGen API Key line**:
   ```bash
   # Before:
   HEYGEN_API_KEY=your-heygen-api-key-here

   # After (example):
   HEYGEN_API_KEY=MmNkNTUxYTFhYzRlNGFiMjlkYTI1NzI2NGZjOTZkZGYtMTc1NTczNjYxMA==
   ```

3. **Save the file**:
   - Nano: `Ctrl+O` then `Enter` then `Ctrl+X`
   - VS Code: `Cmd+S`

---

### Step 3: Restart Development Server

**IMPORTANT**: Environment variables are loaded when the server starts. You must restart!

```bash
# If the server is running:
# Press Ctrl+C to stop it

# Restart:
cd /Users/suhee/bench-aiden/entangle_interactive/frontend
npm run dev
```

You should see:
```
- Local:        http://localhost:3000
- Environments: .env.local
```

The `Environments: .env.local` confirms it's loading your environment file.

---

### Step 4: Test Avatar Feature

1. **Open Browser**:
   ```
   http://localhost:3000
   ```

2. **Login with your account**:
   - Use a registered patient account
   - Or create a new account:
     - Password must be 8+ characters
     - Must include letters and numbers

3. **Navigate to Consultation**:
   - Click "AI 상담하기" in header
   - Or go to `http://localhost:3000/consultation`

4. **Test Avatar**:
   - Avatar video should appear in the left panel
   - Click "Start Session" or similar button
   - Avatar should load and be ready to speak
   - Try asking a question

---

## ✅ Verification Checklist

### Success Indicators
- [ ] No console errors about missing `HEYGEN_API_KEY`
- [ ] Avatar video frame loads on `/consultation` page
- [ ] "Start Session" button works
- [ ] Avatar can speak when asked questions
- [ ] No 401/403 authentication errors in Network tab

### Common Success Messages in Console
```
✅ HeyGen API key found
✅ Access token retrieved successfully
✅ Avatar session started
```

---

## ❌ Troubleshooting

### Issue 1: "HEYGEN_API_KEY is not defined"

**Symptoms**:
- Console error: `Missing environment variable: HEYGEN_API_KEY`
- Avatar doesn't load

**Solution**:
1. Check `.env.local` file exists in `/frontend/` directory
2. Verify the line has no quotes around the value:
   ```bash
   # ✅ Correct:
   HEYGEN_API_KEY=abc123def456

   # ❌ Wrong:
   HEYGEN_API_KEY="abc123def456"
   ```
3. Restart the dev server

---

### Issue 2: "Invalid API Key" or 401 Error

**Symptoms**:
- Network tab shows 401 Unauthorized
- Console error: `Authentication failed`

**Solution**:
1. Verify you copied the entire key (they're usually long)
2. Check for extra spaces before/after the key
3. Try regenerating the key in HeyGen dashboard
4. Ensure your HeyGen account is active (trial not expired)

---

### Issue 3: Avatar Loads but Doesn't Speak

**Symptoms**:
- Avatar video appears
- No response when asking questions

**Possible Causes**:
- This is likely a separate issue from API key
- Check browser console for JavaScript errors
- Check Network tab for failed API calls
- Verify internet connection (HeyGen requires external connection)

---

### Issue 4: Server Not Loading .env.local

**Symptoms**:
- `Environments: .env.local` NOT shown in terminal
- Only shows `Environments: .env.example`

**Solution**:
1. Ensure file is named exactly `.env.local` (not `env.local` or `.env.local.txt`)
2. Check file is in correct location: `/frontend/.env.local`
3. Try creating from scratch:
   ```bash
   cd /Users/suhee/bench-aiden/entangle_interactive/frontend
   cat > .env.local << 'EOF'
   NEXT_PUBLIC_API_GATEWAY_URL=https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod
   NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
   NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
   NEXT_PUBLIC_AWS_REGION=ap-northeast-2
   HEYGEN_API_KEY=your-key-here
   EOF
   ```

---

## 🔒 Security Best Practices

### DO's ✅
- ✅ Keep API key in `.env.local` file
- ✅ Use different keys for development vs production
- ✅ Rotate keys periodically (every 3-6 months)
- ✅ Monitor API usage in HeyGen dashboard
- ✅ Revoke key immediately if compromised

### DON'Ts ❌
- ❌ NEVER commit `.env.local` to Git (already in `.gitignore`)
- ❌ NEVER share your API key in Slack, email, or screenshots
- ❌ NEVER hardcode API key in source code
- ❌ NEVER use production key in development
- ❌ NEVER expose key in client-side code (use server-side API routes)

---

## 📊 API Key Architecture

### How It Works (Secure Pattern)

```
┌─────────────┐         ┌──────────────────┐         ┌─────────────┐
│   Browser   │         │   Next.js API    │         │   HeyGen    │
│  (Client)   │────1───▶│     Route        │────2───▶│     API     │
│             │         │  (Server-side)   │         │             │
│             │◀───4────│                  │◀───3────│             │
└─────────────┘         └──────────────────┘         └─────────────┘
```

1. **Client Request**: Browser calls `/api/get-access-token`
2. **Server Processing**: API route uses `process.env.HEYGEN_API_KEY` (secure)
3. **HeyGen Response**: Returns temporary access token
4. **Client Usage**: Browser uses only the temporary token (not the real API key)

**Key Point**: The actual API key NEVER leaves the server. Only temporary tokens are sent to the browser.

### Code Reference
- **API Route**: `/frontend/app/api/get-access-token/route.ts`
- **Client Usage**: `/frontend/components/InteractiveAvatar.tsx`

---

## 📚 Additional Resources

### Official Documentation
- [HeyGen API Docs](https://docs.heygen.com/)
- [HeyGen Streaming Avatar SDK](https://docs.heygen.com/reference/streaming-avatar-sdk)
- [Next.js Environment Variables](https://nextjs.org/docs/app/building-your-application/configuring/environment-variables)

### Internal Documentation
- [ENV_SETUP.md](./ENV_SETUP.md) - Complete environment setup guide
- [CLAUDE.md](../../CLAUDE.md) - Project overview and quick start

### Support
- **HeyGen Support**: https://help.heygen.com
- **Project Issues**: File an issue if avatar feature isn't working after setup

---

## 🎯 Quick Reference Card

```bash
# File Location
/frontend/.env.local

# Variable Name
HEYGEN_API_KEY

# Get Key From
https://app.heygen.com/settings

# Test Page
http://localhost:3000/consultation

# Restart Command
cd frontend && npm run dev
```

---

**Author**: Development Team
**Version**: 1.0.0
**Next Review**: When HeyGen API updates
