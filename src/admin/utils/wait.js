export function waitForElement(selector, timeout = 5000, delay = 200) {
  return new Promise((resolve, reject) => {
    const start = performance.now();

    const check = () => {
      const el = document.querySelector(selector);
      if (el) {
        resolve(el);
      } else if (performance.now() - start > timeout) {
        reject(new Error(`Элемент ${selector} не найден за ${timeout}мс`));
      } else {
        requestAnimationFrame(check);
      }
    };

    setTimeout(check, delay);
  });
}
