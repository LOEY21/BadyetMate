import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import apiClient from '../utils/api';
import { toast } from 'sonner';

interface ThemeContextType {
  theme: string;
  setTheme: (theme: string) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<string>(() => {
    // Try to load from localStorage first for immediate theme application
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return savedTheme || (prefersDark ? 'dark' : 'light');
  });

  useEffect(() => {
    // Load theme from preferences when component mounts
    loadThemeFromPreferences();
  }, []);

  const loadThemeFromPreferences = async () => {
    try {
      const result = await apiClient.getPreferences();
      if (result.success && result.preferences?.theme) {
        await applyTheme(result.preferences.theme);
      } else if (result.error) {
        console.error('Failed to load theme preferences:', result.error);
        // Fall back to system preference if there's an error
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        await applyTheme(prefersDark ? 'dark' : 'light');
      }
    } catch (error) {
      console.error('Failed to load theme from preferences:', error);
      // Fall back to system preference if there's an error
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      await applyTheme(prefersDark ? 'dark' : 'light');
    }
  };

  const applyTheme = async (newTheme: string) => {
    const root = document.documentElement;

    if (newTheme === 'system') {
      // Check system preference
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', systemPrefersDark);
    } else {
      // Apply theme directly
      root.classList.toggle('dark', newTheme === 'dark');
    }

    setThemeState(newTheme);
  };

  const setTheme = async (newTheme: string) => {
    try {
      // Save theme preference
      const result = await apiClient.savePreferences({ theme: newTheme });
      if (!result.success) {
        throw new Error(result.error || 'Failed to save theme preference');
      }

      // Apply the theme
      await applyTheme(newTheme);

      // Show success message
      toast.success(`Switched to ${newTheme === 'system' ? 'system' : newTheme} theme`, {
        description: 'Your theme preference has been saved',
      });
    } catch (error) {
      console.error('Failed to set theme:', error);
      toast.error('Failed to save theme preference');
    }
  };

  // Watch for system theme changes if using system theme
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      if (theme === 'system') {
        document.documentElement.classList.toggle('dark', e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}