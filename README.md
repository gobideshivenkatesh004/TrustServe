# TrustServe - Home Services Platform

A modern, full-stack home services booking platform built with React, TypeScript, and Tailwind CSS. TrustServe connects customers with verified service professionals for various home maintenance and repair services.

## 🚀 Features

### For Customers
- **Service Booking**: Easy booking for various home services
- **Real-time Updates**: Track booking status in real-time
- **Service History**: View past bookings and leave reviews
- **Professional Profiles**: View technician ratings and skills
- **Secure Payments**: Integrated payment system (demo)

### For Technicians
- **Job Management**: Accept and manage service requests
- **Status Updates**: Update job progress in real-time
- **Earnings Tracking**: Monitor completed jobs and earnings
- **Profile Management**: Manage skills and availability
- **Verification System**: Get verified by admin team

### For Administrators
- **Dashboard Analytics**: Comprehensive business insights
- **User Management**: Manage customers and technicians
- **Booking Oversight**: Monitor all service bookings
- **Verification System**: Verify technician accounts
- **System Monitoring**: Track platform performance

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **State Management**: React Context API
- **UI Components**: Custom components with Lucide React icons
- **Form Validation**: Custom validation utilities
- **Notifications**: Toast notification system
- **Error Handling**: Error boundaries and comprehensive error handling
- **Responsive Design**: Mobile-first responsive design

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173`

## 🔐 Demo Credentials

Demo credentials are not hardcoded in the codebase. To create local demo users for testing, set environment variables and run the seed script:

```
CREATE_DEMO_DATA=true
# Optional overrides
ADMIN_EMAIL=admin@local.test
ADMIN_PASSWORD=your_admin_password
CUSTOMER_EMAIL=customer@local.test
CUSTOMER_PASSWORD=your_customer_password
```

Then run:

```
npm run seed
```

## 📁 Project Structure

```
src/
├── components/
│   ├── admin/           # Admin dashboard components
│   ├── auth/            # Authentication components
│   ├── customer/        # Customer dashboard components
│   ├── technician/      # Technician dashboard components
│   ├── ui/              # Reusable UI components
│   └── LandingPage.tsx  # Landing page component
├── contexts/
│   ├── AuthContext.tsx  # Authentication context
│   ├── DataContext.tsx  # Data management context
│   └── ToastContext.tsx # Toast notifications context
├── hooks/
│   └── useLocalStorage.ts # Custom localStorage hook
├── utils/
│   ├── validation.ts    # Form validation utilities
│   └── helpers.ts       # General utility functions
├── App.tsx              # Main application component
└── main.tsx            # Application entry point
```

## 🎨 Available Services

- **Electrician**: Electrical repairs, wiring, and installations
- **Plumber**: Plumbing repairs, pipe fixing, and water solutions
- **Carpenter**: Furniture repair, wood work, and installations
- **House Cleaning**: Professional house cleaning and maintenance
- **Painter**: Wall painting, touch-ups, and color consultations
- **Appliance Repair**: AC, washing machine, refrigerator repairs

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Code Quality

The project uses:
- **ESLint** for code linting
- **TypeScript** for type safety
- **Prettier** for code formatting
- **Tailwind CSS** for styling

### State Management

The application uses React Context API for state management:
- **AuthContext**: Handles user authentication and session management
- **DataContext**: Manages application data (bookings, services, etc.)
- **ToastContext**: Manages toast notifications

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

The build output will be in the `dist/` directory.

### Deploy to Vercel

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

## 🔒 Security Features

- **Password Hashing**: Secure password storage (demo implementation)
- **Input Validation**: Comprehensive form validation
- **Error Boundaries**: Graceful error handling
- **Session Management**: Secure user session handling
- **Data Sanitization**: Input sanitization and validation

## 📱 Responsive Design

The application is fully responsive and optimized for:
- Desktop (1024px+)
- Tablet (768px - 1023px)
- Mobile (320px - 767px)

## 🎯 Future Enhancements

- [ ] Real-time chat system
- [ ] Payment gateway integration
- [ ] GPS location tracking
- [ ] Push notifications
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] PWA capabilities
- [ ] Advanced search and filtering
- [ ] Service area management
- [ ] Automated scheduling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@trustserve.com or create an issue in the repository.

## 🙏 Acknowledgments

- [React](https://reactjs.org/) - UI library
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Lucide React](https://lucide.dev/) - Icons
- [Vite](https://vitejs.dev/) - Build tool
