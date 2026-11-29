// Vitest global setup
// Add any global test setup here (mock env vars, etc.)

process.env.DATABASE_URL = "postgresql://test:test@localhost/test_db";
process.env.AUTH_SECRET = "test-secret-for-testing-only-32chars";
process.env.APP_URL = "http://localhost:3000";
process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";
process.env.PAYSTACK_PUBLIC_KEY = "pk_test_mock";
