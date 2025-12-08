import { createContext, useContext, useState, useEffect } from "react";

const OnboardingContext = createContext(null);

export const OnboardingProvider = ({ children }) => {
  const [completedSteps, setCompletedSteps] = useState(() => {
    try {
      const stored = localStorage.getItem("completedSteps");
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      console.error("Error reading completedSteps from localStorage:", e);
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("completedSteps", JSON.stringify(completedSteps));
    } catch (e) {
      console.error("Error saving completedSteps to localStorage:", e);
    }
  }, [completedSteps]);

  const markStepsCompleted = (key) => {
    setCompletedSteps((prev) => ({ ...prev, [key]: true }));
  };

  const isStepsCompleted = (key) => !!completedSteps[key];

  return (
    <OnboardingContext.Provider
      value={{ completedSteps, markStepsCompleted, isStepsCompleted }}
    >
      {children}
    </OnboardingContext.Provider>
  );
};

export const useOnboardingContext = () => useContext(OnboardingContext);
