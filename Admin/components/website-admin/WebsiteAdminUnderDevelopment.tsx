"use client";

import React from 'react';
import Link from 'next/link';
import { Construction, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function WebsiteAdminUnderDevelopment({ moduleName }: { moduleName: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs max-w-2xl mx-auto my-8">
      <div className="h-16 w-16 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6">
        <Construction className="h-8 w-8" />
      </div>

      <h2 className="text-2xl font-black text-slate-900 mb-2">
        {moduleName} Module Under Development
      </h2>

      <p className="text-slate-500 text-sm max-w-md mb-8">
        We are building the complete E-Commerce website admin workflow for <strong>{moduleName}</strong>. This module will be available shortly.
      </p>

      <div className="flex gap-3">
        <Link href="/website-admin">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-10 px-5 gap-2">
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
