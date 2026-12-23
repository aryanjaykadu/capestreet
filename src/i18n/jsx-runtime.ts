import { Fragment, jsx as make, jsxs as makes } from "react/jsx-runtime";
import { put } from "./element";
/** React's own runtime, with one stop on the way: visible text goes through the translator. */
export const jsx: typeof make = (type, props, key) => make(type, put(type, props as Record<string, unknown>) as never, key);
export const jsxs: typeof makes = (type, props, key) => makes(type, put(type, props as Record<string, unknown>) as never, key);
export { Fragment };
export type { JSX } from "react/jsx-runtime";
