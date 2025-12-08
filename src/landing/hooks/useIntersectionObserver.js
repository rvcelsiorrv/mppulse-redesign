import { useEffect, useRef, useState } from "react";

export function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const ref = useRef(null);

  const {
    threshold = 0.1,
    rootMargin = "0px",
    triggerOnce = true,
    delay = 0,
  } = options;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isElementIntersecting = entry.isIntersecting;
        setIsIntersecting(isElementIntersecting);

        if (isElementIntersecting && !hasIntersected) {
          if (delay > 0) {
            setTimeout(() => {
              setHasIntersected(true);
            }, delay);
          } else {
            setHasIntersected(true);
          }
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [threshold, rootMargin, hasIntersected, delay]);

  // Если triggerOnce = false, сбрасываем hasIntersected когда элемент выходит из зоны видимости
  useEffect(() => {
    if (!triggerOnce && !isIntersecting) {
      setHasIntersected(false);
    }
  }, [isIntersecting, triggerOnce]);

  return [ref, hasIntersected, isIntersecting];
}

// Хук для анимации с задержкой для дочерних элементов
export function useStaggeredAnimation(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const [childStates, setChildStates] = useState([]);
  const ref = useRef(null);

  const {
    threshold = 0.1,
    rootMargin = "0px",
    triggerOnce = true,
    delay = 0,
    staggerDelay = 200,
    childCount = 0,
  } = options;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isElementIntersecting = entry.isIntersecting;
        setIsIntersecting(isElementIntersecting);

        if (isElementIntersecting && !hasIntersected) {
          if (delay > 0) {
            setTimeout(() => {
              setHasIntersected(true);
              // Запускаем анимацию для дочерних элементов с задержкой
              if (childCount > 0) {
                const newChildStates = new Array(childCount).fill(false);
                setChildStates(newChildStates);

                for (let i = 0; i < childCount; i++) {
                  setTimeout(() => {
                    setChildStates((prev) => {
                      const newStates = [...prev];
                      newStates[i] = true;
                      return newStates;
                    });
                  }, i * staggerDelay);
                }
              }
            }, delay);
          } else {
            setHasIntersected(true);
            // Запускаем анимацию для дочерних элементов с задержкой
            if (childCount > 0) {
              const newChildStates = new Array(childCount).fill(false);
              setChildStates(newChildStates);

              for (let i = 0; i < childCount; i++) {
                setTimeout(() => {
                  setChildStates((prev) => {
                    const newStates = [...prev];
                    newStates[i] = true;
                    return newStates;
                  });
                }, i * staggerDelay);
              }
            }
          }
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [threshold, rootMargin, hasIntersected, delay, childCount, staggerDelay]);

  // Если triggerOnce = false, сбрасываем hasIntersected когда элемент выходит из зоны видимости
  useEffect(() => {
    if (!triggerOnce && !isIntersecting) {
      setHasIntersected(false);
      setChildStates(new Array(childCount).fill(false));
    }
  }, [isIntersecting, triggerOnce, childCount]);

  return [ref, hasIntersected, isIntersecting, childStates];
}
