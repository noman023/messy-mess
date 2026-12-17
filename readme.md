# 🍽️ Messy Mess

### A Smart Mess Management & Expense-Sharing Application

Messy Mess is a full-stack web application I built to solve a real problem in my own mess, where 10 people live together and share daily responsibilities, meals, and expenses.

It replaces manual bazar schedules and complicated month-end calculations with a centralized system for managing member responsibilities, meal consumption, expenses, and monthly accounts.

🔗 **Live Demo:** [https://messy-mess-client.vercel.app/]

## ✨ Key Features

- **Member Management:** Admin-controlled member creation with role-based access.
- **Random Bazar Assignment:** Randomly generate monthly bazar routines, assigning each member consecutive 3-day duty blocks while covering every day of the month.
- **Meal Tracking:** Record daily lunch and dinner consumption, including skipped and guest meals.
- **Expense Tracking:** Record individual bazar purchases and track who paid for each expense.
- **Monthly Accounting:** Automatically calculate meal rates, individual meal bills, contributions, and payable/receivable balances.
- **Authentication & Authorization:** JWT authentication, refresh-token cookies, and role-based access control.

## 🧮 Monthly Accounting

Messy Mess uses a consumption-based expense-sharing model.

Each member's share depends on their actual meal consumption rather than an equal division of total expenses.

```text
Meal Rate = Total Expenses / Total Meals

Individual Meal Bill = Individual Meals × Meal Rate

Member Balance = Bazar Contribution - Meal Bill
```

- Positive balance: Member receives money.
- Negative balance: Member needs to pay.

## 🛠️ Tech Stack

| Technology        | Purpose                 |
| ----------------- | ----------------------- |
| React             | Frontend                |
| TypeScript        | Type safety             |
| TanStack Query    | Server-state management |
| NestJS            | Backend                 |
| MongoDB           | Database                |
| Mongoose          | ODM                     |
| JWT & Passport.js | Authentication          |
| bcryptjs          | Password hashing        |

## 🏗️ Project Structure

## Project Structure

```text
messy-mess/
├── client/   # React frontend
│   └── src/
│       ├── api/
│       ├── features/
│       ├── lib/
│       └── routes/
│
└── server/   # NestJS backend
    └── src/
        ├── auth/
        ├── users/
        ├── months/
        ├── bazar-assignments/
        ├── meal-records/
        ├── expenses/
        └── monthly-accounts/
```

## 💡 Why I Built This

I built Messy Mess to solve a problem in my own mess, where ten of us live together.

Every month, we used to write dates in consecutive three-day blocks on paper, toss them together, and randomly pick them to decide everyone's bazar duty. We also had to track daily meals, shared expenses, and calculate everyone's balance manually at the end of the month.

Managing all these records on paper was inconvenient, so I decided to build Messy Mess to bring bazar scheduling, meal tracking, expenses, and monthly accounting together in one place.

This project turns a real-life problem into a practical full-stack application.

## 🚀 Future Improvements

- **In-App Chat System:** Build a real-time messaging system where mess members can communicate with each other directly inside the application, reducing dependency on external messaging platforms.
- **Notifications & Reminders:** Notify members about upcoming bazar duties, new messages, and important mess updates.
- **Financial Analytics:** Add interactive charts and reports for monthly expenses, meal consumption, and historical financial comparisons.
- **Improved Mobile Experience:** Enhance the interface for convenient use across mobile devices.

## 🔑 Demo Credentials

| Field            | Value                                        |
| ---------------- | -------------------------------------------- |
| Live Application | https://messy-mess-client.vercel.app/members |
| Admin Email      | admin@mail.com                               |
| Admin Password   | pass1122                                     |

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB

### 1. Clone the repository

```bash
git clone https://github.com/noman023/messy-mess
cd messy-mess
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/messy-mess

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
```

Generate strong, separate secrets for both JWT variables.

Start the backend:

```bash
npm run start:dev
```

### 3. Frontend Setup

Navigate to the frontend directory:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Configure the frontend API URL according to your environment, then start the development server using the configured npm script.

## 👨‍💻 Developer

**M. Noman**

- [GitHub](https://github.com/noman023)
- [LinkedIn](https://www.linkedin.com/in/noman23/)
