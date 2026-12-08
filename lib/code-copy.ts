/** آیکون دکمهٔ کپی بلوک کد (مشترک بین ادیتور، صفحه بلاگ و پیش‌نمایش) */
export const CODE_COPY_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
export const CODE_COPIED_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

/**
 * افزودن دکمهٔ کپی به همهٔ بلوک‌های کد داخل ریشه — در ادیتور، صفحه بلاگ و پیش‌نمایش.
 * دکمه فقط در DOM است و در HTML ذخیره‌شده وجود ندارد.
 */
export function enhanceCodeBlocks(
  root: ParentNode,
  win: Window = window
): void {
  root.querySelectorAll<HTMLElement>("pre").forEach((pre) => {
    if (pre.dataset.codeCopy === "true") return;
    pre.dataset.codeCopy = "true";
    const button = win.document.createElement("button");
    button.type = "button";
    button.className = "code-block-copy";
    button.contentEditable = "false";
    button.setAttribute("aria-label", "کپی کد");
    button.innerHTML = CODE_COPY_ICON;
    // انتخاب متن دست نخورد
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const text = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
      void win.navigator.clipboard.writeText(text);
      button.innerHTML = CODE_COPIED_ICON;
      button.classList.add("is-copied");
      win.setTimeout(() => {
        button.innerHTML = CODE_COPY_ICON;
        button.classList.remove("is-copied");
      }, 1500);
    });
    pre.appendChild(button);
  });
}
