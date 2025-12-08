let lockCount = 0;
let previousStyles = {
  bodyOverflow: "",
  bodyPaddingRight: "",
  bodyPosition: "",
  bodyTop: "",
  bodyWidth: "",
  htmlOverflow: "",
  htmlScrollBehavior: "",
};
let scrollY = 0;

const getScrollbarWidth = () => {
  if (typeof window === "undefined") return 0;
  const { innerWidth } = window;
  const { clientWidth } = document.documentElement;
  return innerWidth - clientWidth;
};

export const lockBodyScroll = () => {
  if (typeof window === "undefined" || lockCount < 0) return;

  if (lockCount === 0) {
    const body = document.body;
    const html = document.documentElement;

    previousStyles = {
      bodyOverflow: body.style.overflow,
      bodyPaddingRight: body.style.paddingRight,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      htmlOverflow: html.style.overflow,
      htmlScrollBehavior: html.style.scrollBehavior,
    };

    scrollY = window.scrollY || window.pageYOffset || 0;

    const scrollbarWidth = getScrollbarWidth();
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";

    html.style.overflow = "hidden";
  }

  lockCount += 1;
};

export const unlockBodyScroll = () => {
  if (typeof window === "undefined" || lockCount <= 0) return;

  lockCount -= 1;

  if (lockCount === 0) {
    const body = document.body;
    const html = document.documentElement;

    const y = scrollY;
    scrollY = 0;

    body.style.overflow = previousStyles.bodyOverflow || "";
    body.style.paddingRight = previousStyles.bodyPaddingRight || "";
    body.style.position = previousStyles.bodyPosition || "";
    body.style.top = previousStyles.bodyTop || "";
    body.style.width = previousStyles.bodyWidth || "";

    html.style.overflow = previousStyles.htmlOverflow || "";

    const originalScrollBehavior = previousStyles.htmlScrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    if (originalScrollBehavior) {
      html.style.scrollBehavior = originalScrollBehavior;
    } else {
      html.style.removeProperty("scroll-behavior");
    }
  }
};
