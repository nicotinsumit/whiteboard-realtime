# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a Create React App frontend project for a realtime whiteboard application. The application uses React 19 with TypeScript and is set up with standard CRA tooling and testing infrastructure.

## Development Commands

### Core Development
- `npm start` - Start development server (runs on http://localhost:3000)
- `npm run build` - Create production build in `build/` folder
- `npm test` - Run tests in interactive watch mode
- `npm run eject` - Eject from CRA (one-way operation, use with caution)

### Testing
- `npm test` - Run all tests with Jest in watch mode
- `npm test -- --coverage` - Run tests with coverage report
- `npm test -- --watchAll=false` - Run tests once without watch mode

## Architecture & Structure

### Technology Stack
- **React 19.1.1** with React DOM
- **TypeScript 4.9.5** for type safety
- **Create React App 5.0.1** for build tooling
- **Jest & React Testing Library** for testing
- **Web Vitals** for performance monitoring

### Project Structure
```
src/
├── App.tsx          # Main application component
├── App.css          # Application styles
├── index.tsx        # Application entry point
├── index.css        # Global styles
├── setupTests.ts    # Test configuration
├── reportWebVitals.ts # Performance monitoring
└── react-app-env.d.ts # TypeScript declarations

public/
├── index.html       # HTML template
├── manifest.json    # PWA manifest
└── favicon.ico      # Application icon
```

### Key Files
- **src/index.tsx**: Application bootstrap with React.StrictMode
- **src/App.tsx**: Currently contains the default CRA template
- **tsconfig.json**: TypeScript configuration with strict mode enabled
- **package.json**: Dependencies and scripts configuration

### Development Environment
- Uses React 19's latest features including the new JSX transform
- Strict TypeScript configuration enabled
- ESLint configured with react-app rules
- Browserslist configuration for modern browser support

## Development Guidelines

### TypeScript Configuration
The project uses strict TypeScript settings:
- `"strict": true` - All strict mode flags enabled
- `"noFallthroughCasesInSwitch": true` - Prevents switch fallthrough bugs
- `"jsx": "react-jsx"` - Uses new JSX transform (no React import needed)

### Testing Setup
- Jest is pre-configured through CRA
- React Testing Library for component testing
- Setup file at `src/setupTests.ts` configures jest-dom matchers

### Build & Deployment
- Production builds are optimized and minified
- Includes filename hashing for cache busting
- Browserslist targets modern browsers (>0.2% usage)

## Common Development Patterns

Since this appears to be a new project based on the CRA template, the following patterns should be established:

### Component Organization
- Use TypeScript with proper type definitions
- Leverage React 19 features like the new JSX transform
- Follow React functional component patterns with hooks

### State Management
- Consider the application's real-time nature for state management solutions
- May need WebSocket integration for real-time whiteboard functionality

### Styling
- Currently using CSS modules pattern
- App.css and index.css are the main stylesheets
- Consider CSS-in-JS or styled-components for component-scoped styles

## Performance Considerations
- Web Vitals integration is already configured
- Consider code splitting as the application grows
- Optimize for real-time rendering performance for whiteboard functionality
