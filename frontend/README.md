# Frontend - Medication Manager

## Tech Stack

- React 18
- Vite (build tool)
- Inline styles (no CSS framework)

## Features

1. **Add Medication Form**
   - Medication name input
   - Schedule type selector (Daily/Weekly)
   - Multiple time inputs with add/remove
   - Day of week checkboxes for weekly schedules
   - Form validation

2. **Medication List**
   - Display all medications with schedules
   - Show upcoming doses (next 7 days, max 10)
   - Mark doses as taken button
   - Visual indicator (✓) for taken doses
   - Mark medication as inactive button
   - Inactive medications shown with reduced opacity

3. **Error Handling**
   - Display API errors to user
   - Form validation feedback

## Local Development

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` and proxies `/api/*` requests to the backend API.

### Configuration

Update `vite.config.js` with your API Gateway URL:
```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://xxxxx.execute-api.us-east-1.amazonaws.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/prod')
      }
    }
  }
});
```

## Build

```bash
npm run build
```

Output in `dist/` folder ready for deployment to S3/CloudFront.

## API Integration

The frontend communicates with the backend via:
- `GET /api/medications` - Fetch all medications
- `POST /api/medications` - Create medication
- `POST /api/medications/{id}/doses/{doseId}/take` - Mark dose taken
- `POST /api/medications/{id}/inactive` - Mark medication inactive

All requests are proxied through Vite dev server to avoid CORS issues during development.
