# Gench Frontend

A modern admin panel built with Next.js 16, React 19, TypeScript, Shadcn UI, and Tailwind CSS.

## 🚀 Features

- **Next.js 16** - Latest Next.js with App Router
- **React 19** - Latest React features
- **TypeScript** - Type-safe development
- **Shadcn UI** - Beautiful, accessible component library
- **Tailwind CSS** - Utility-first CSS framework
- **React Hook Form** - Performant form handling
- **Zod** - Schema validation
- **Authentication** - JWT-based authentication with protected routes
- **API Integration** - Seamless backend API integration

## 📋 Prerequisites

- Node.js 18+ and npm
- Backend API running on port 4008

## 🚀 Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:4008/api/v1
```

### 3. Run the development server

```bash
npm run dev
```

The application will start on [http://localhost:4007](http://localhost:4007)

## 📁 Project Structure

```
frontend/
├── app/
│   ├── login/              # Login page
│   ├── forgot-password/    # Forgot password page
│   ├── reset-password/     # Reset password page
│   ├── profile/            # User profile page
│   ├── admin/              # Admin dashboard (legacy)
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Home page (redirects)
│   └── globals.css         # Global styles
├── components/
│   ├── ui/                 # Shadcn UI components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── form.tsx
│   │   └── label.tsx
│   ├── admin/              # Admin components
│   │   ├── sidebar.tsx
│   │   └── header.tsx
│   └── providers.tsx       # Context providers
├── lib/
│   ├── api.ts              # API client
│   ├── auth-context.tsx    # Authentication context
│   └── utils.ts            # Utility functions
├── package.json
└── tsconfig.json
```

## 🔐 Authentication Flow

1. **Login** (`/login`)
   - User enters email and password
   - JWT token stored in localStorage
   - Redirects to profile page

2. **Forgot Password** (`/forgot-password`)
   - User enters email
   - OTP sent to email
   - Redirects to reset password page

3. **Reset Password** (`/reset-password`)
   - User enters email, OTP, and new password
   - Password reset on success
   - Redirects to login page

4. **Profile** (`/profile`)
   - Protected route (requires authentication)
   - View and update user profile
   - Logout functionality

## 🎨 Components

### Shadcn UI Components

All components are located in `components/ui/`:

- **Button** - Customizable button component
- **Input** - Form input component
- **Card** - Container component
- **Form** - Form wrapper with React Hook Form integration
- **Label** - Form label component

### Custom Components

- **Sidebar** - Navigation sidebar (admin panel)
- **Header** - Page header with actions
- **Providers** - Context providers wrapper

## 🔌 API Integration

The frontend uses a centralized API client (`lib/api.ts`) that:

- Automatically adds JWT tokens to requests
- Handles errors consistently
- Provides type-safe responses

### Example Usage

```typescript
import { api } from '@/lib/api'

// Login
const response = await api.post('/auth/login', {
  email: 'user@example.com',
  password: 'password123'
})

// Get profile (automatically includes token)
const profile = await api.get('/auth/profile')

// Update profile
await api.put('/auth/profile', {
  firstName: 'John',
  lastName: 'Doe'
})
```

## 🛡️ Protected Routes

Routes are protected using the `useAuth` hook:

```typescript
import { useAuth } from '@/lib/auth-context'

export default function ProtectedPage() {
  const { isAuthenticated, user } = useAuth()
  
  if (!isAuthenticated) {
    // Redirect handled automatically
    return null
  }
  
  return <div>Protected content</div>
}
```

## 🎨 Styling

The project uses Tailwind CSS with Shadcn UI's design system:

- **Colors** - Defined in `app/globals.css` using CSS variables
- **Components** - Styled with Tailwind utility classes
- **Responsive** - Mobile-first responsive design

## 📦 Available Scripts

```bash
# Development
npm run dev          # Start dev server on port 4007

# Production
npm run build        # Build for production
npm start            # Start production server

# Code Quality
npm run lint         # Run ESLint
```

## 🔧 Configuration

### Port Configuration

The frontend runs on port **4007** by default. To change:

```json
// package.json
{
  "scripts": {
    "dev": "next dev -p 4007"
  }
}
```

### API URL

Configure the backend API URL in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4008/api/v1
```

## 🚀 Deployment

### Build for production

```bash
npm run build
```

### Deploy to Vercel

The easiest way to deploy is using [Vercel](https://vercel.com):

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables
4. Deploy

### Environment Variables for Production

```env
NEXT_PUBLIC_API_URL=https://api.gench.com/api/v1
```

## 📝 Features

### Authentication
- ✅ User login with email/password
- ✅ Forgot password with OTP
- ✅ Reset password
- ✅ Protected routes
- ✅ Automatic token management

### User Profile
- ✅ View profile information
- ✅ Update profile (name, phone, date of birth, avatar)
- ✅ Email display (read-only)

### UI/UX
- ✅ Modern, clean design
- ✅ Responsive layout
- ✅ Form validation with error messages
- ✅ Loading states
- ✅ Success/error notifications

## 🐛 Troubleshooting

### API Connection Issues

If you're having trouble connecting to the backend:

1. Ensure the backend is running on port 4008
2. Check `NEXT_PUBLIC_API_URL` in `.env.local`
3. Verify CORS settings in backend

### Authentication Issues

If authentication isn't working:

1. Check browser console for errors
2. Verify JWT token is stored in localStorage
3. Check backend logs for authentication errors

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

ISC

## 🆘 Support

For support, email support@gench.com or open an issue in the repository.
