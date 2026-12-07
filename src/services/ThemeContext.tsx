
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
    AppTheme,
    ThemeMode,
    darkTheme,
    lightTheme,
} from "../constants/theme";

type ThemeContextType = {
  theme: AppTheme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  isReady: boolean;
};

const THEME_STORAGE_KEY = "ai_mentor_theme";

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined
);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(
        THEME_STORAGE_KEY
      );

      if (savedTheme === "light" || savedTheme === "dark") {
        setMode(savedTheme);
      }
    } catch (error) {
      console.error("Unable to load theme:", error);
    } finally {
      setIsReady(true);
    }
  };

  const setThemeMode = async (newMode: ThemeMode) => {
    setMode(newMode);

    try {
      await AsyncStorage.setItem(
        THEME_STORAGE_KEY,
        newMode
      );
    } catch (error) {
      console.error("Unable to save theme:", error);
    }
  };

  const toggleTheme = () => {
    setThemeMode(mode === "light" ? "dark" : "light");
  };

  const theme = mode === "light" ? lightTheme : darkTheme;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        mode,
        toggleTheme,
        setThemeMode,
        isReady,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useAppTheme must be used inside ThemeProvider."
    );
  }

  return context;
}
