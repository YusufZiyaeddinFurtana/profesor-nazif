import { AchievementProvider } from "./features/achievements/AchievementProvider";
import { AuthProvider } from "./features/auth/AuthProvider";
import { PreferencesProvider } from "./features/interests/PreferencesProvider";
import { LearningProvider } from "./features/learning/LearningProvider";
import { LocaleProvider } from "./i18n/LocaleProvider";
import { AdminProvider } from "./features/admin/AdminProvider";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import { NavigationProvider } from "./app/Navigation";
import { CatalogProvider } from "./features/catalog/CatalogProvider";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";
import "./features/achievements/achievements.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LocaleProvider>
      <ThemeProvider>
        <NavigationProvider>
          <AuthProvider>
            <AdminProvider>
              <PreferencesProvider>
                <CatalogProvider>
                  <LearningProvider>
                    <AchievementProvider>
                      <App />
                    </AchievementProvider>
                  </LearningProvider>
                </CatalogProvider>
              </PreferencesProvider>
            </AdminProvider>
          </AuthProvider>
        </NavigationProvider>
      </ThemeProvider>
    </LocaleProvider>
  </React.StrictMode>,
);
