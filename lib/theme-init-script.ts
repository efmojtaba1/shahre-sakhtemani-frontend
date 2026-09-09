/** اسکریپت جلوگیری از فلاش تم — قبل از هیدراسیون */
export const THEME_INIT_SCRIPT = `
(function () {
  document.documentElement.classList.toggle(
    "dark",
    localStorage.theme === "dark" ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
  );
})();
`;
