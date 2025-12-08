import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AppAdmin from "./admin/AppAdmin";
import PWAInstallPrompt from "./admin/components/PWAInstallPrompt/PWAInstallPrompt";

function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/*"
          element={
            <>
              <AppAdmin /> <PWAInstallPrompt />
            </>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
