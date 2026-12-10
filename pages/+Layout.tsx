import type { ReactNode } from 'react';
import '@/styles/global.css';

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
