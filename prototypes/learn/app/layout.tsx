import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import ThemeProvider from '@/components/theme-provider';
import AppearanceProvider from '@/components/appearance-provider';
import RaisedButtonFeedback from '@/components/raised-buttons';
import {workspaceFonts} from '@/components/workspace-fonts';
import 'katex/dist/katex.min.css';
import '@/app/globals.css';
import '@/app/solve/solver-ui.css';
import '@/components/raised-buttons.css';
import '@/components/app-controls.css';
import '@learn/styles/preview-ui.css';
export const metadata:Metadata={title:'SolvePlot · UI preview',robots:{index:false,follow:false}};
const themeInit=`try{document.documentElement.dataset.theme=localStorage.getItem('solveplot-theme')==='dark'?'dark':'light'}catch{}`;
export default function Layout({children}:{children:ReactNode}){return <html lang="en" className={workspaceFonts} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeInit}}/></head><body className="solveplot-preview"><RaisedButtonFeedback/><ThemeProvider><AppearanceProvider>{children}</AppearanceProvider></ThemeProvider></body></html>;}
