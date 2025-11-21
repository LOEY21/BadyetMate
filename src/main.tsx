
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ThemeProvider } from './hooks/useTheme';
import "./index.css";
import { TransactionsProvider } from './context/TransactionsContext'
import AddTransactionButton from './components/AddTransactionButton'

const root = createRoot(document.getElementById("root")!);

// Load saved theme preference
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const savedTheme = localStorage.getItem('theme') || (prefersDark ? 'dark' : 'light');
document.documentElement.classList.toggle('dark', savedTheme === 'dark');

root.render(
  <ThemeProvider>
    <TransactionsProvider>
      <App />
      <AddTransactionButton />
    </TransactionsProvider>
  </ThemeProvider>
);  