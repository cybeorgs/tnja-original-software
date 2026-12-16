"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '@/components/common/Button';
import { Search, Check, Asterisk, User, Award, Briefcase, MapPin, Calendar } from 'lucide-react';
import { CoachRegistrationData } from '@/types/registration';
import FileUpload from '@/components/common/FileUpload';
import FormSectionHeader from './FormSectionHeader';
import { BloodGroupOptions } from '@/lib/bloodGroups';
import { useAadhaarDigilocker } from './useAadhaarDigilocker';
import AadhaarSection, { aadhaarFormValues } from './AadhaarSection';
import { FormSection, ExtraFieldGrid, ExtraTableFields, ExtraDocuments, ConsentCheckbox } from './ExtraFields';
import { COACH_APPLICATION, COACH_CERTIFICATION, COACH_EDUCATION, COACH_EXPERIENCE, COACH_ACHIEVEMENTS, COACH_REFERENCES, COACH_ADDITIONAL, COACH_DOCUMENTS, type Extras, type ExtraValue } from './registrationExtras';
import OtpVerificationField, { useMobileOtpRequired, useOtpVerification } from './OtpVerificationField';
import { usePincodeLookup, PincodeHint } from './usePincodeLookup';
import { ResidentialAddressSection, RepresentingField, followHomeDistrict, representingProblem, useResidence } from './AddressAndRepresenting';

const RequiredSymbol = () => <Asterisk size={10} className="text-red-500 stroke-[4px]" />;

const InputField = ({ label, name, placeholder, required = false, type = "text", icon: Icon, value, onChange, maxLength, disabled = false }: any) => (
  <div className="flex flex-col gap-2 w-full">
    <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
      {label} {required && <RequiredSymbol />}
    </label>
    <div className="relative">
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        // Browser autofill can fill a field without a change event; re-read it on blur.
        onBlur={onChange}
        maxLength={maxLength}
        disabled={disabled}
        className={`w-full ${Icon ? 'pl-10' : 'px-4'} py-3 bg-white border border-slate-300 rounded text-[20px] text-gray-900 focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all placeholder:text-gray-400 ${disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''}`}
      />
      {Icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-orange">
          <Icon size={18} />
        </div>
      )}
    </div>
  </div>
);

const SelectField = ({ label, name, options = [], required = false, value, onChange, children }: any) => (
  <div className="flex flex-col gap-2 w-full">
    <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
      {label} {required && <RequiredSymbol />}
    </label>
    <select
      name={name}
      value={value}
      onChange={onChange}
      className="w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all text-gray-700"
    >
      <option value="">Select</option>
      {options.map((opt: any) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
      {children}
    </select>
  </div>
);

const DatePickerField = ({ label, name, required = false, value, onChange, placeholder = "DD/MM/YYYY", maxDate: maxDateProp }: any) => {
  let defaultMonth = new Date().getMonth();
  let defaultYear = new Date().getFullYear();
  if (value && value.includes('/')) {
    const parts = value.split('/');
    if (parts.length === 3) {
      defaultMonth = parseInt(parts[1]) - 1;
      defaultYear = parseInt(parts[2]);
    }
  } else if (maxDateProp) {
    defaultMonth = new Date(maxDateProp).getMonth();
    defaultYear = new Date(maxDateProp).getFullYear();
  }

  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(defaultMonth);
  const [currentYear, setCurrentYear] = useState(defaultYear);
  const [viewMode, setViewMode] = useState<'date' | 'year'>('date');
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    const clean = val.replace(/\D/g, '');
    let formatted = clean;
    if (clean.length > 2 && clean.length <= 4) {
      formatted = `${clean.slice(0, 2)}/${clean.slice(2)}`;
    } else if (clean.length > 4) {
      formatted = `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4, 8)}`;
    }
    onChange({ target: { name, value: formatted } });
  };

  const selectDate = (day: number) => {
    const formattedDay = day.toString().padStart(2, '0');
    const formattedMonth = (currentMonth + 1).toString().padStart(2, '0');
    const formattedDate = `${formattedDay}/${formattedMonth}/${currentYear}`;
    onChange({ target: { name, value: formattedDate } });
    setIsOpen(false);
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const startYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => startYear - i);

  return (
    <div className="flex flex-col gap-2 w-full relative" ref={containerRef}>
      <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
        {label} {required && <RequiredSymbol />}
      </label>
      <div className="relative">
        <input
          type="text"
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={handleTextChange}
          maxLength={10}
          onClick={() => setIsOpen(true)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded text-[20px] text-gray-900 focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all placeholder:text-gray-400"
        />
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
          <Calendar size={18} />
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-[100%] left-0 z-50 mt-2 p-4 bg-white text-gray-900 border border-slate-200 rounded-xl shadow-xl w-[300px] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex justify-between items-center gap-2 mb-4">
            <select
              value={currentMonth}
              onChange={(e) => setCurrentMonth(parseInt(e.target.value))}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-1 focus:ring-brand-orange flex-grow text-gray-700 cursor-pointer"
            >
              {months.map((m, idx) => (
                <option key={m} value={idx}>{m}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'date' ? 'year' : 'date')}
              className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 transition-colors rounded-lg text-sm font-bold text-gray-800 flex items-center gap-2"
            >
              {currentYear} 
              <span className="text-[10px]">{viewMode === 'year' ? '▲' : '▼'}</span>
            </button>
          </div>

          {viewMode === 'date' ? (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-gray-500 mb-2 uppercase tracking-wider">
                <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-sm">
                {Array.from({ length: firstDayIndex }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const formattedDay = day.toString().padStart(2, '0');
                  const formattedMonth = (currentMonth + 1).toString().padStart(2, '0');
                  const isSelected = value === `${formattedDay}/${formattedMonth}/${currentYear}`;
                  const currentDate = new Date(currentYear, currentMonth, day);
                  
                  // We'll set maxDate to restrict future dates, using maxDateProp if provided
                  const maxDate = maxDateProp || new Date();
                  maxDate.setHours(23, 59, 59, 999);
                  
                  const isDisabled = currentDate > maxDate;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => !isDisabled && selectDate(day)}
                      disabled={isDisabled}
                      className={`py-2 rounded-full transition-colors font-medium ${
                        isDisabled 
                          ? 'opacity-30 cursor-not-allowed text-gray-400' 
                          : 'hover:bg-orange-50 hover:text-brand-orange text-gray-700'
                      } ${isSelected && !isDisabled ? 'bg-brand-orange text-white hover:bg-brand-orange hover:text-white font-bold' : ''}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-4 gap-2 h-[220px] overflow-y-auto pr-2 custom-scrollbar scroll-smooth">
              <style dangerouslySetInnerHTML={{__html: `
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: #f9fafb; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
              `}} />
              {/* Reverse to show chronological order (2016, 2017, ...) */}
              {[...years].reverse().map(y => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setCurrentYear(y);
                    setViewMode('date');
                  }}
                  className={`py-2 text-sm rounded-full transition-all ${
                    y === currentYear 
                      ? 'bg-brand-orange text-white font-black shadow-lg shadow-brand-orange/30' 
                      : 'text-gray-700 hover:bg-gray-100 font-medium'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const CoachRegistrationForm = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  const emailOtp = useOtpVerification('email');
  const mobileOtp = useOtpVerification('mobile');
  const mobileOtpRequired = useMobileOtpRequired();
  const residence = useResidence();
  
  const [districts, setDistricts] = useState<{id: string, name: string}[]>([]);
  const [taluks, setTaluks] = useState<{id: string, name: string}[]>([]);
  const [clubs, setClubs] = useState<{id: string, name: string}[]>([]);

  // Everything asked for beyond the main fields; sent together as extraDetails.
  const [extras, setExtras] = useState<Extras>({});
  const setExtra = (key: string, value: ExtraValue) => setExtras(prev => ({ ...prev, [key]: value }));
  const [declared, setDeclared] = useState(false);

  const [formData, setFormData] = useState<CoachRegistrationData>({
    districtId: '',
    talukId: '',
    taluk: '',
    pincode: '',
    fullName: '',
    fatherName: '',
    gender: '',
    dob: '',
    age: 0,
    bloodGroup: '',
    mobileNumber: '',
    alternateMobileNumber: '',
    emergencyMobileNumber: '',
    email: '',
    aadhaarNumber: '',
    historyInJudo: '',
    historyInOtherMartial: '',
    presentGradeInJudo: '',
    coachName: '',
    deptName: '',
    contactPersonDept: '',
    addressDept: '',
    employmentType: '',
    companyName: '',
    designation: '',
    clubId: '',
    profilePhoto: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: 'Tamil Nadu',
    representing: 'DISTRICT',
    representingDistrictId: '',
    representingUnit: '',
    addressPincode: '',
    nationality: '',
    agreedToTerms: false
  });

  useEffect(() => {

    const fetchData = async () => {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      try {
        const [distRes, clubRes] = await Promise.all([
          fetch(`${apiUrl}/districts`),
          fetch(`${apiUrl}/clubs`)
        ]);
        if (distRes.ok) setDistricts(await distRes.json());
        if (clubRes.ok) setClubs(await clubRes.json());
      } catch (err) {
        console.error("Failed to fetch initial data:", err);
      }
    };
    fetchData();
  }, []);



  const selectDistrict = async (districtId: string, preselectTaluk?: { id: string, name: string }) => {
    setFormData(prev => ({
      ...prev,
      districtId,
      talukId: preselectTaluk?.id ?? '',
      taluk: preselectTaluk?.name ?? '',
      representingDistrictId: followHomeDistrict(prev, districtId),
    }));
    setTaluks([]);
    
    if (districtId) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      try {
        const response = await fetch(`${apiUrl}/districts/${districtId}/taluks`);
        if (response.ok) {
          setTaluks(await response.json());
        }
      } catch (err) {
        console.error("Failed to fetch taluks:", err);
      }
    }
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    selectDistrict(e.target.value);
  };

  const { hint: pincodeHint, clearHint: clearPincodeHint } = usePincodeLookup(
    formData.pincode,
    (match, onlyTaluk) => selectDistrict(match.district.id, onlyTaluk)
  );

  const handleTalukChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const talukId = e.target.value;
    const selectedTaluk = taluks.find(t => t.id === talukId);
    
    if (selectedTaluk) {
      clearPincodeHint();
      setFormData(prev => ({ 
        ...prev, 
        talukId,
        taluk: selectedTaluk.name
      }));
    } else {
      setFormData(prev => ({ ...prev, talukId: '', taluk: '' }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (name === 'age') {
      setFormData(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else if (name === 'dob') {
      const clean = value.replace(/\D/g, '');
      let formatted = clean;
      if (clean.length > 2 && clean.length <= 4) {
        formatted = `${clean.slice(0, 2)}/${clean.slice(2)}`;
      } else if (clean.length > 4) {
        formatted = `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4, 8)}`;
      }

      // Automatically calculate age when DOB is fully entered (10 characters: DD/MM/YYYY)
      let calculatedAge = formData.age;
      if (formatted.length === 10) {
        const parts = formatted.split('/');
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; // 0-indexed month
        const year = parseInt(parts[2], 10);
        if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
          const birthDate = new Date(year, month, day);
          const today = new Date();
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
          if (age >= 0 && age < 120) {
            calculatedAge = age;
          }
        }
      }

      setFormData(prev => ({ 
        ...prev, 
        dob: formatted,
        age: calculatedAge
      }));
    } else {
      const numberFields = ['mobileNumber', 'alternateMobileNumber', 'emergencyMobileNumber', 'pincode', 'aadhaarNumber', 'whatsappNumber', 'addressPincode'];
      if (numberFields.includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/\D/g, '') }));
      } else if (name === 'email') {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z0-9@._-]/g, '') }));
      } else if (['fullName', 'fatherName', 'city', 'state', 'nationality'].includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z\s.'-]/g, '') }));
      } else if (['address', 'addressLine1', 'addressLine2'].includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z0-9\s,.'\/-]/g, '') }));
      } else {
        setFormData(prev => ({ ...prev, [name]: value }));
      }
    }
  };

  // A verified Aadhaar fills the form through the same handler as typing, so the values get the same clean-up.
  const aadhaar = useAadhaarDigilocker({
    onVerified: (details) => {
      const { pincode, ...rest } = aadhaarFormValues(details);
      const values: Record<string, string | undefined> = { ...rest, addressPincode: pincode };
      // People may live or study elsewhere, so only an empty residing pincode is filled (it then sets district and taluk).
      if (!formData.pincode && !formData.districtId) values.pincode = pincode;
      for (const [name, value] of Object.entries(values)) {
        if (value) handleInputChange({ target: { name, value } } as React.ChangeEvent<HTMLInputElement>);
      }
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.profilePhoto) {
      setError("Please upload your photo.");
      return;
    }
    if (!formData.agreedToTerms) {
      setError("Please agree to the Terms and Privacy policy.");
      return;
    }

    const emailRegex = /^(?=.{1,254}$)(?=.{1,64}@)[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address (e.g., max 64 characters before @).");
      return;
    }
    if (!aadhaar.verified) {
      setError("Please verify your Aadhaar Number before submitting.");
      return;
    }
    if (!emailOtp.verified) {
      setError("Please verify your Email Address before submitting.");
      return;
    }
    if (!/^[6-9][0-9]{9}$/.test(formData.mobileNumber)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (mobileOtpRequired && !mobileOtp.verified) {
      setError("Please verify your Mobile Number before submitting.");
      return;
    }
    if (!/^[6-9][0-9]{9}$/.test(formData.emergencyMobileNumber)) {
      setError("Please enter a valid 10-digit emergency mobile number.");
      return;
    }
    if (formData.emergencyMobileNumber === formData.mobileNumber) {
      setError("The emergency number must be different from your own mobile number.");
      return;
    }
    if (!formData.addressLine1.trim() || !formData.city.trim() || !formData.state.trim()) {
      setError("Please enter your full permanent address, city and state.");
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(formData.addressPincode)) {
      setError("Please enter a valid 6-digit pincode for your permanent address.");
      return;
    }
    const addressProblem = residence.problem() || representingProblem(formData);
    if (addressProblem) {
      setError(addressProblem);
      return;
    }

    if (!declared) {
      setError("Please confirm the declaration.");
      return;
    }

    setLoading(true);
    setError(null);

    // Format dob from DD/MM/YYYY to YYYY-MM-DD for backend compatibility
    const apiDob = formData.dob && formData.dob.includes('/') 
      ? formData.dob.split('/').reverse().join('-') 
      : formData.dob;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      const response = await fetch(`${apiUrl}/register/coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          residentialAddress: residence.line(),
          extraDetails: extras,
          dob: apiDob,
          aadhaarVerificationToken: aadhaar.verificationToken,
          emailVerificationToken: emailOtp.verificationToken,
          mobileVerificationToken: mobileOtp.verificationToken
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess(result);
      } else {
        if (result.errors && Array.isArray(result.errors)) {
          const errorMsgs = result.errors.map((err: any) => `${err.path.join('.')}: ${err.message}`).join(', ');
          setError(errorMsgs);
        } else {
          setError(result.error || "Something went wrong");
        }
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-[800px] mx-auto p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-xl">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Check className="text-green-600" size={40} />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Registration Submitted!</h2>
        <p className="text-gray-600 mb-8">Your coach application has been submitted and is currently <strong>awaiting admin approval</strong>.</p>
        
        <div className="bg-slate-50 p-6 rounded-lg mb-8 border border-slate-200">
          <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-2">Your Temporary Coach ID</p>
          <p className="text-4xl font-mono font-bold text-brand-orange">{success.tempId || 'PENDING'}</p>
        </div>

        <div className="text-left space-y-4 bg-orange-50/50 p-6 rounded-lg border border-orange-100 mb-8">
          <h4 className="font-bold text-brand-orange">Next Steps:</h4>
          <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
            <li><strong>Admin Review:</strong> Our team will review your coach registration details.</li>
            <li><strong>Payment Email:</strong> Once approved, a **payment link/method** will be sent to your registered email address.</li>
            <li><strong>Coach ID Email:</strong> After your payment is verified, your **Coach ID** will be generated and sent to you via email to activate your account.</li>
          </ul>
        </div>

        <p className="text-sm text-gray-600">
          A confirmation email has been sent to <strong>{formData.email}</strong>. Use your Temporary Coach ID to track your application status.
        </p>
        
        <div className="flex gap-4 justify-center mt-10">
          <Button
            variant="outline"
            href="/"
          >
            Back to Home
          </Button>
          <Button
            variant="primary"
            href={`/track?tempId=${success.tempId}`}
          >
            Track Status & Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-4">
      <form onSubmit={handleSubmit}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8 [counter-reset:step]"
        >
          <AadhaarSection aadhaar={aadhaar} value={formData.aadhaarNumber} onChange={handleInputChange} />

          {/* Residing Location  */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Residing Location " />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <SelectField 
                  label="Select Your District" 
                  name="districtId" 
                  required 
                  options={districts.map(d => ({ label: d.name, value: d.id }))}
                  value={formData.districtId}
                  onChange={handleDistrictChange}
                />
                <SelectField 
                  label="Select Your Taluk" 
                  name="talukId" 
                  required 
                  options={taluks.map(t => ({ label: t.name, value: t.id }))}
                  value={formData.talukId}
                  onChange={handleTalukChange}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col gap-2">
                  <InputField 
                    label="Pincode" 
                    name="pincode" 
                    placeholder="6 Digit Pincode" 
                    required 
                    value={formData.pincode}
                    onChange={handleInputChange}
                    maxLength={6}
                    autoComplete="off"
                  />
                  <PincodeHint hint={pincodeHint} />
                </div>
              </div>
            </div>
          </section>

          {/* Personal Information */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Personal Information" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column Input Fields */}
                <div className="lg:col-span-8 space-y-8">
                  <InputField 
                    label="Full Name" 
                    name="fullName" 
                    placeholder="Enter Full Name" 
                    required 
                    icon={User}
                    value={formData.fullName}
                    onChange={handleInputChange}
                  />
                  <InputField 
                    label="Father's Name" 
                    name="fatherName" 
                    placeholder="Enter Father's Name" 
                    required 
                    icon={User}
                    value={formData.fatherName}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Right Column Profile Photo Uploader */}
                <div className="lg:col-span-4 h-full animate-in fade-in zoom-in-95 duration-200">
                  <FileUpload
                    label="Photo"
                    required
                    value={formData.profilePhoto}
                    onChange={(url) => setFormData(prev => ({ ...prev, profilePhoto: url }))}
                    accept="image/*"
                    helperText="JPG, PNG, WEBP (Max 5MB)"
                    layout="passport"
                  />
                </div>
                <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-[1fr_1.5fr_0.7fr] gap-6">
                  <SelectField 
                    label="Gender" 
                    name="gender" 
                    required 
                    options={[
                      { label: "Male", value: "MALE" },
                      { label: "Female", value: "FEMALE" },
                      { label: "Other", value: "OTHER" }
                    ]}
                    value={formData.gender}
                    onChange={handleInputChange}
                  />
                  <DatePickerField 
                    label="Date of Birth" 
                    name="dob" 
                    required 
                    value={formData.dob}
                    onChange={handleInputChange}
                    maxDate={new Date(new Date().setFullYear(new Date().getFullYear() - 18))}
                  />
                  <InputField 
                    label="Age" 
                    name="age" 
                    type="number"
                    required 
                    value={formData.age}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                  <SelectField 
                    label="Blood Group" 
                    name="bloodGroup" 
                    required 
                    value={formData.bloodGroup}
                    onChange={handleInputChange}
                  >
                    <BloodGroupOptions current={formData.bloodGroup} />
                  </SelectField>
                  <InputField
                    label="Nationality"
                    name="nationality"
                    placeholder="Enter Nationality"
                    required
                    value={formData.nationality}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <OtpVerificationField
                    label="Mobile Number"
                    name="mobileNumber"
                    placeholder="10 Digit Mobile"
                    value={formData.mobileNumber}
                    onChange={handleInputChange}
                    otp={mobileOtp}
                  />
                  <InputField 
                    label="Alternate Mobile" 
                    name="alternateMobileNumber" 
                    placeholder="Enter Alternate Mobile" 
                    maxLength={10}
                    value={formData.alternateMobileNumber}
                    onChange={handleInputChange}
                  />
                  <InputField
                    label="Emergency Mobile Number"
                    name="emergencyMobileNumber"
                    placeholder="A family member's mobile"
                    required
                    maxLength={10}
                    value={formData.emergencyMobileNumber}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="lg:col-span-12">
                  <OtpVerificationField
                    label="Email Address"
                    name="email"
                    placeholder="Enter Email Address"
                    value={formData.email}
                    onChange={handleInputChange}
                    otp={emailOtp}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Address Information */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Permanent Address Information" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <InputField 
                  label="Address Line 1" 
                  name="addressLine1" 
                  placeholder="Enter Address Line 1" 
                  required 
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                />
                <InputField 
                  label="Address Line 2" 
                  name="addressLine2" 
                  placeholder="Enter Address Line 2" 
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <InputField 
                  label="City" 
                  name="city" 
                  placeholder="Enter City" 
                  required 
                  value={formData.city}
                  onChange={handleInputChange}
                />
                <InputField
                  label="State"
                  name="state"
                  placeholder="Enter State"
                  required
                  value={formData.state}
                  onChange={handleInputChange}
                />
                <InputField 
                  label="Pincode" 
                  name="addressPincode" 
                  placeholder="6 Digit Pincode" 
                  required 
                  maxLength={6}
                  value={formData.addressPincode}
                  onChange={handleInputChange}
                  autoComplete="off"
                />
              </div>
            </div>
          </section>

          <ResidentialAddressSection residence={residence} />

          <FormSection title="Representing District / Unit">
            <RepresentingField
              value={formData}
              onChange={(change) => setFormData(prev => ({ ...prev, ...change }))}
              districts={districts}
              hint="It can differ from the district you live in."
            />
          </FormSection>

          {/* History Section */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Highest Achievement in Judo / Any Other Sport" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <InputField 
                label="Highest Achievement in Judo" 
                name="historyInJudo" 
                placeholder="Enter your Achievement in Judo" 
                required 
                value={formData.historyInJudo}
                onChange={handleInputChange}
              />
              <InputField 
                label="Highest Achievement in Any Other Martial Art" 
                name="historyInOtherMartial" 
                placeholder="Enter your Achievement in other martial arts" 
                required 
                value={formData.historyInOtherMartial}
                onChange={handleInputChange}
              />
            </div>
          </section>

          {/* Judo Grade Info */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Current Judo Grade Information" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">

              <InputField 
                label="Enter your Present Grade in Judo" 
                name="presentGradeInJudo" 
                placeholder="Grade" 
                required 
                icon={Award}
                value={formData.presentGradeInJudo}
                onChange={handleInputChange}
              />
              <InputField
                label="Coach Grading"
                name="coachName"
                placeholder="Coach Grading"
                value={formData.coachName}
                onChange={handleInputChange}
              />

            </div>
          </section>

          {/* Professional Information */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Professional Information (Optional)" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <SelectField 
                  label="Sector" 
                  name="employmentType" 
                  options={[
                    { label: "Government", value: "GOVERNMENT" },
                    { label: "Private", value: "PRIVATE" },
                    { label: "Self Employment", value: "SELF_EMPLOYED" }
                  ]}
                  value={formData.employmentType}
                  onChange={handleInputChange}
                />
              </div>

              {formData.employmentType === 'GOVERNMENT' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
                  <InputField 
                    label="Department Name" 
                    name="companyName" 
                    placeholder="Enter Department Name" 
                    required 
                    value={formData.companyName}
                    onChange={handleInputChange}
                  />
                  <InputField 
                    label="Designation" 
                    name="designation" 
                    placeholder="Enter Designation" 
                    required 
                    value={formData.designation}
                    onChange={handleInputChange}
                  />
                </div>
              )}

              {formData.employmentType === 'PRIVATE' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
                  <InputField 
                    label="Company Name" 
                    name="companyName" 
                    placeholder="Enter Company Name" 
                    required 
                    value={formData.companyName}
                    onChange={handleInputChange}
                  />
                  <InputField 
                    label="Designation" 
                    name="designation" 
                    placeholder="Enter Designation" 
                    required 
                    value={formData.designation}
                    onChange={handleInputChange}
                  />
                </div>
              )}

              {formData.employmentType === 'SELF_EMPLOYED' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
                  <InputField 
                    label="Nature of Business" 
                    name="companyName" 
                    placeholder="Enter Nature of Business" 
                    required 
                    value={formData.companyName}
                    onChange={handleInputChange}
                  />
                </div>
              )}
            </div>
          </section>

          <FormSection title="Application Details (Optional)">
            <ExtraFieldGrid fields={COACH_APPLICATION} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Coaching Certification (Optional)">
            <ExtraFieldGrid fields={COACH_CERTIFICATION} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Educational Qualification (Optional)">
            <ExtraTableFields table={COACH_EDUCATION} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Coaching Experience (Optional)">
            <ExtraFieldGrid fields={COACH_EXPERIENCE} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Playing / Coaching / Referee Achievements (Optional)">
            <ExtraTableFields table={COACH_ACHIEVEMENTS} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Professional References (Optional)">
            <ExtraTableFields table={COACH_REFERENCES} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Additional Information (Optional)">
            <ExtraFieldGrid fields={COACH_ADDITIONAL} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Documents (Optional)" hint="Choose what the document is, then upload it. You can add several.">
            <ExtraDocuments types={COACH_DOCUMENTS} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Declaration">
            <ConsentCheckbox checked={declared} onChange={setDeclared}>
              I declare that the details and documents given here are true, complete and correct. I understand that false information or forged documents may lead to rejection. I authorise the Association to verify my qualifications, certificates, experience and references, and I agree to follow its rules, discipline and safeguarding requirements.
            </ConsentCheckbox>
          </FormSection>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-sm text-sm font-medium"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Actions */}
          <div className="bg-white border border-orange-200 rounded-2xl shadow-sm p-5 sm:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="agreedToTerms" 
                  name="agreedToTerms"
                  checked={formData.agreedToTerms}
                  onChange={handleInputChange}
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-slate-400 bg-white transition-all checked:bg-brand-orange checked:border-brand-orange"
                />
                <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100">
                  <Check size={14} strokeWidth={4} />
                </span>
              </div>
              <label htmlFor="agreedToTerms" className="text-sm text-slate-700 font-medium">
                I agree to the <span className="text-brand-orange hover:underline cursor-pointer">Terms and Privacy policy</span>
              </label>
            </div>
            
            <Button 
              type="submit"
              variant="primary"
              size="lg"
              className="w-full sm:w-60"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit registration"}
            </Button>
          </div>
        </motion.div>
      </form>
    </div>
  );
};

export default CoachRegistrationForm;
