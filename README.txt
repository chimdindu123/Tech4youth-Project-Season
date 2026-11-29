KARTZUKI MARKETPLACE + ADMIN DASHBOARD

START THE PROJECT
1. Install Node.js 18 or newer.
2. Open this project folder in VS Code / a terminal.
3. Run: npm install
4. Run: npm start
5. Open: http://localhost:3000

CUSTOMER FEATURES
- Create an account with a full name, username, email and password.
- Sign in with either email or username.
- Browse products and categories, search, sort and add items to the cart.
- Checkout with a phone number and delivery address.
- View order history and order statuses at orders.html.

ADMIN DASHBOARD
- Sign in using the demo admin account below.
- The admin account opens admin.html automatically after sign-in.
- Manage products (add, edit, delete) and categories (add, remove).
- View registered customers, customer order history, order totals and statuses.
- Update order statuses: Pending, Paid, Processing, Shipped, Delivered or Cancelled.
- Cancelled orders return their quantities to stock.
- Review revenue summaries and weekly sales, then export order reports as CSV.

LOCAL DEMO ADMIN LOGIN
Email: admin@kartzuki.local
Password: KartzukiAdmin2026!

For a different admin password, set KARTZUKI_ADMIN_EMAIL and KARTZUKI_ADMIN_PASSWORD before the first server start. The local demo admin is created automatically if it does not already exist. If data/users.json already contains the admin account, changing environment variables will not reset that account's password.

DATA STORAGE AND IMPORTANT NOTES
The server stores products, categories, customers and orders in JSON files inside the data folder. Keep this folder when moving or backing up the project. It is suitable for local development and demonstration, not production deployment. A production store needs a database, secure production admin setup, HTTPS, and a payment provider. Orders can currently be recorded and tracked, but online payment processing is not connected yet.

CATEGORY PAGES
shop.html, men.html, women.html, kids.html, electronics.html, home.html, style-category.html and lifestyle.html.
