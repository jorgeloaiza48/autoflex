'use client';

import Link from 'next/link';
import { Car, Menu, LogOut, User, LogIn, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

const navLinks = [
  { href: '/', label: 'Inicio' },
  { href: '/catalog', label: 'Catálogo' },
  { href: '/book', label: 'Reservar' },
];

const adminId = process.env.NEXT_PUBLIC_FIREBASE_ADMIN_ID;


export function Header() {
  const pathname = usePathname();
  const { user, logOut } = useAuth();
  const isAdmin = user && user.uid === adminId;

  const handleLogout = async () => {
    try {
      await logOut();
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <div className="mr-4 hidden md:flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <Car className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block">AutoFlex</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'transition-colors hover:text-foreground/80',
                  pathname === link.href ? 'text-foreground' : 'text-foreground/60'
                )}
              >
                {link.label}
              </Link>
            ))}
             {user && (
              <Link
                href="/profile"
                className={cn(
                  'transition-colors hover:text-foreground/80',
                  pathname === '/profile' ? 'text-foreground' : 'text-foreground/60'
                )}
              >
                Mi Perfil
              </Link>
            )}
            {isAdmin && (
                <Link
                href="/admin"
                className={cn(
                  'transition-colors hover:text-foreground/80',
                  pathname === '/admin' ? 'text-foreground' : 'text-foreground/60'
                )}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="pr-0">
                <Link href="/" className="mr-6 flex items-center space-x-2">
                  <Car className="h-6 w-6 text-primary" />
                  <span className="font-bold">AutoFlex</span>
                </Link>
                <div className="my-4 h-[calc(100vh-8rem)] pb-10 pl-6">
                  <div className="flex flex-col space-y-3">
                    {navLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                          'transition-colors hover:text-foreground/80',
                           pathname === link.href ? 'text-foreground font-semibold' : 'text-foreground/60'
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}
                     {user && (
                      <Link
                        href="/profile"
                        className={cn(
                          'transition-colors hover:text-foreground/80',
                           pathname === '/profile' ? 'text-foreground font-semibold' : 'text-foreground/60'
                        )}
                      >
                        Mi Perfil
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className={cn(
                          'transition-colors hover:text-foreground/80',
                           pathname === '/admin' ? 'text-foreground font-semibold' : 'text-foreground/60'
                        )}
                      >
                        Admin
                      </Link>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
          {/* Mobile logo */}
          <Link href="/" className="flex items-center space-x-2 md:hidden">
            <Car className="h-6 w-6 text-primary" />
            <span className="font-bold">AutoFlex</span>
          </Link>

          <nav className="flex items-center gap-2">
            {user ? (
              <>
                 {isAdmin && (
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/admin">
                            <ShieldCheck />
                            <span className="sr-only">Admin</span>
                        </Link>
                    </Button>
                 )}
                 <Button variant="ghost" size="icon" asChild>
                  <Link href="/profile">
                    <User />
                    <span className="sr-only">Perfil</span>
                  </Link>
                </Button>
                <Button variant="ghost" size="icon" onClick={handleLogout}>
                  <LogOut />
                  <span className="sr-only">Cerrar sesión</span>
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/login">
                    <LogIn className="mr-2"/>
                    Iniciar Sesión
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Regístrate</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
