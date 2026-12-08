// The app's fonts. Change a font here; theme.css maps these to Tailwind's
// font-sans (body), font-display (headings) and font-mono classes. The
// prototype is set in Arial; Roboto is the web font behind it.
import { Geist_Mono, Roboto } from "next/font/google";

const body = Roboto({ variable: "--font-body", subsets: ["latin"], weight: ["400", "700"] });
const heading = Roboto({ variable: "--font-heading", subsets: ["latin"], weight: ["700"] });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const fontVariables = `${body.variable} ${heading.variable} ${code.variable}`;
