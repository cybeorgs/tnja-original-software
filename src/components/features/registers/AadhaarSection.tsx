"use client";

import React from 'react';
import { Asterisk, Check } from 'lucide-react';
import Button from '@/components/common/Button';
import FormSectionHeader from './FormSectionHeader';
import type { AadhaarDetails, useAadhaarDigilocker } from './useAadhaarDigilocker';

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ');

/** What a verified Aadhaar can fill in. Anything it does not hold is left out, so typed values are kept. */
export function aadhaarFormValues({ name, gender, dateOfBirth, address: a }: AadhaarDetails) {
  // DigiLocker sends DD-MM-YYYY; the forms use DD/MM/YYYY.
  const dob = dateOfBirth?.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  const street = join(a?.house, a?.street);
  const area = join(a?.landmark, a?.locality);
  const values = {
    fullName: name,
    gender: { M: 'MALE', F: 'FEMALE', T: 'OTHER' }[gender ?? ''],
    dob: dob && `${dob[1]}/${dob[2]}/${dob[3]}`,
    // Rural addresses often have no house or street, only an area or post office.
    addressLine1: street || area || a?.postOffice,
    addressLine2: street && area,
    city: a?.vtc || a?.postOffice,
    state: a?.state,
    pincode: a?.pincode && /^\d{6}$/.test(a.pincode) ? a.pincode : null,
  };
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v)) as Partial<Record<keyof typeof values, string>>;
}

interface AadhaarSectionProps {
  aadhaar: ReturnType<typeof useAadhaarDigilocker>;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/** First step of the registration forms: verifying the Aadhaar fills in the fields below it. */
export default function AadhaarSection({ aadhaar, value, onChange }: AadhaarSectionProps) {
  const locked = aadhaar.verified || aadhaar.loading;
  return (
    <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
      <FormSectionHeader title="Aadhaar Verification" />
      <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-4">
        <p className="text-base text-slate-600">
          Start here. Your name, date of birth and address will be filled in from your Aadhaar.
        </p>
        <div className="flex flex-col gap-2 w-full">
          <label htmlFor="aadhaarNumber" className="text-sm font-semibold text-slate-800 flex items-center gap-1">
            Aadhaar Number <Asterisk size={10} className="text-red-500 stroke-[4px]" />
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="aadhaarNumber"
              type="text"
              inputMode="numeric"
              name="aadhaarNumber"
              placeholder="12 Digit Aadhaar"
              maxLength={12}
              value={value}
              onChange={onChange}
              disabled={locked}
              className={`w-full sm:max-w-md px-4 py-3 border border-slate-300 rounded text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all placeholder:text-gray-400 ${locked ? 'bg-gray-100 cursor-not-allowed text-gray-500' : 'bg-white text-gray-900'}`}
            />
            {aadhaar.verified ? (
              <div className="flex items-center justify-center px-5 py-3 bg-green-50 border border-green-200 text-green-700 rounded-full whitespace-nowrap font-bold text-sm">
                <Check size={16} className="mr-1" /> Verified
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={() => aadhaar.start(value)}
                disabled={aadhaar.loading || value.length !== 12}
                className="whitespace-nowrap px-8 py-3 h-auto!"
              >
                {aadhaar.waiting ? 'Waiting...' : aadhaar.loading ? 'Starting...' : 'Verify'}
              </Button>
            )}
          </div>
        </div>
        {aadhaar.error && <p role="alert" className="text-red-600 text-sm font-medium">{aadhaar.error}</p>}
        {aadhaar.verified && (
          <p role="status" className="text-sm font-medium text-green-700">
            Please check the details filled in below and complete the rest.
          </p>
        )}
        {aadhaar.waiting && (
          <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex flex-col gap-2">
            <p className="text-sm text-blue-800 font-medium">Complete the verification in the DigiLocker window: sign in with the OTP sent to your Aadhaar-linked mobile and allow access to your Aadhaar. This page updates automatically.</p>
            <div className="flex flex-wrap gap-4 text-sm font-bold">
              {aadhaar.authorizationUrl && (
                <a href={aadhaar.authorizationUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">Open DigiLocker</a>
              )}
              <button type="button" onClick={aadhaar.checkNow} className="text-blue-700 underline">I have finished, check now</button>
              <button type="button" onClick={aadhaar.cancel} className="text-gray-600 underline">Cancel</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
