"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  return (
    <Button 
      variant="outline" 
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="text-red-600 border-red-200 hover:bg-red-50"
    >
      <LogOut className="mr-2 h-4 w-4" /> Déconnexion
    </Button>
  );
}