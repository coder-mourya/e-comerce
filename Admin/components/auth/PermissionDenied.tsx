"use client";

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../ui/button';
import { useRouter } from 'next/navigation';

export default function PermissionDenied() {
  const router = useRouter();

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full flex-col items-center justify-center bg-gray-50 p-4">
      <div className="flex max-w-md flex-col items-center text-center space-y-4 p-8 bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold text-gray-900">403</h3>
          <h4 className="text-lg font-semibold text-gray-800">Permission Denied</h4>
          <p className="text-sm text-gray-500">
            You do not have permission to access this module. Please contact your administrator if you believe this is incorrect.
          </p>
        </div>
        <div className="pt-2 w-full">
          <Button className="w-full" onClick={() => router.push('/website-admin')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
