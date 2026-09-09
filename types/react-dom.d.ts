import type { ReactNode } from "react";

declare module "react-dom" {
  export function createPortal(
    children: ReactNode,
    container: Element | DocumentFragment,
    key?: string | null
  ): ReactNode;
}
