import { Fragment, jsxDEV as make } from "react/jsx-dev-runtime";
import { put } from "./element";
export const jsxDEV: typeof make = (type, props, key, many, source, self) => make(type, put(type, props as Record<string, unknown>) as never, key, many, source, self);
export { Fragment };
export type { JSX } from "react/jsx-dev-runtime";
