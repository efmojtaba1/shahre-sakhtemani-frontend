"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

/**
 * ظرف اعلان‌های toast — یک‌بار در root layout نصب می‌شود.
 *
 * RTL: در پروژهٔ فارسی، toasts باید در گوشهٔ بالا سمت چپ نمایش داده
 * شوند (مخالف جهت متن RTL). position را rtl تنظیم می‌کنیم تا خودش
 * با dir صفحه هماهنگ شود.
 */
export function AppToastContainer() {
  return (
    <ToastContainer
      position="top-left"
      autoClose={4000}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      draggable
      theme="colored"
      rtl
    />
  );
}
