"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '@/components/common/Button';
import { Search, Check, Asterisk, User, MapPin, GraduationCap, Calendar } from 'lucide-react';
import { PlayerRegistrationData } from '@/types/registration';
import FileUpload from '@/components/common/FileUpload';
import FormSectionHeader from './FormSectionHeader';
import { BloodGroupOptions } from '@/lib/bloodGroups';
import { useAadhaarDigilocker } from './useAadhaarDigilocker';
import AadhaarSection, { aadhaarFormValues } from './AadhaarSection';
import { FormSection, ExtraFieldGrid, ExtraTableFields, ExtraDocuments, ConsentCheckbox } from './ExtraFields';
import { PLAYER_PRACTICE, PLAYER_ACHIEVEMENTS, PLAYER_EMERGENCY, ROOT_COACH_CONTACT, CLUB_DETAILS, GUARDIAN, STUDENT_DOCUMENTS, WORKING_DOCUMENTS, type Extras, type ExtraValue } from './registrationExtras';
import OtpVerificationField, { useOtpVerification } from './OtpVerificationField';
import { usePincodeLookup, PincodeHint } from './usePincodeLookup';

const RequiredSymbol = () => <Asterisk size={10} className="text-red-500 stroke-[4px]" />;

const InputField = ({ label, name, placeholder, required = false, type = "text", icon: Icon, value, onChange, maxLength, min, disabled = false, autoComplete }: any) => (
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
        min={min}
        disabled={disabled}
        autoComplete={autoComplete}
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

const PlayerRegistrationForm = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const emailOtp = useOtpVerification('email');
  const mobileOtp = useOtpVerification('mobile');
  // The backend skips mobile verification while SMS isn't set up, so the form must not insist on it then.
  const [mobileOtpRequired, setMobileOtpRequired] = useState(false);
  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api'}/auth/mobile-otp/status`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setMobileOtpRequired(!!data?.required))
      .catch(() => {});
  }, []);

  const [districts, setDistricts] = useState<{ id: string, name: string }[]>([]);
  const [taluks, setTaluks] = useState<{ id: string, name: string }[]>([]);
  // All approved clubs and coaches: a player's coach or club may be in another district.
  const [clubs, setClubs] = useState<{ id: string, name: string, tempId?: string, permanentId?: string, district?: { name: string }, president?: string, secretary?: string, email?: string, mobileNumber?: string }[]>([]);
  const [coaches, setCoaches] = useState<{ id: string, fullName: string, mobileNumber: string, tempId?: string, permanentId?: string, district?: { name: string } }[]>([]);
  const [coachSearch, setCoachSearch] = useState("");

  // Everything asked for beyond the main fields; sent together as extraDetails.
  const [extras, setExtras] = useState<Extras>({});
  const setExtra = (key: string, value: ExtraValue) => setExtras(prev => ({ ...prev, [key]: value }));
  const [declared, setDeclared] = useState(false);
  const [livesAtPermanentAddress, setLivesAtPermanentAddress] = useState(true);
  const [residentialAddress, setResidentialAddress] = useState("");
  // District of the permanent (Aadhaar) pincode, to spot players representing another district
  const [nativeDistrict, setNativeDistrict] = useState<{ pincode: string, id: string, name: string } | null>(null);

  const [formData, setFormData] = useState<PlayerRegistrationData>({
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
    emergencyMobileNumber: '',
    email: '',
    aadhaarNumber: '',
    address: '',
    city: '',
    state: 'Tamil Nadu',
    addressPincode: '',
    nationality: 'Indian',
    annualIncome: '',
    isBPL: false,
    institutionType: 'SCHOOL',
    degreeDepartment: '',
    clubId: '',
    coachId: '',
    rootCoach: '',
    representing: 'DISTRICT',
    representingDistrictId: '',
    representingUnit: '',
    schoolName: '',
    grade: '',
    areaOfInterest: '',
    areaOfStudy: '',
    preferLocation: '',
    profilePhoto: '',
    incomeProof: '',
    bplProof: '',
    agreedToTerms: false
  });

  useEffect(() => {

    const fetchData = async () => {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      try {
        const [districtRes, coachRes, clubRes] = await Promise.all([
          fetch(`${apiUrl}/districts`),
          fetch(`${apiUrl}/coaches`),
          fetch(`${apiUrl}/clubs`)
        ]);
        if (districtRes.ok) setDistricts(await districtRes.json());
        if (coachRes.ok) setCoaches(await coachRes.json());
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
      // Representing district starts as the residing district until the player picks another
      representingDistrictId: !prev.representingDistrictId || prev.representingDistrictId === prev.districtId ? districtId : prev.representingDistrictId,
    }));
    setTaluks([]);

    if (districtId) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      try {
        const talukRes = await fetch(`${apiUrl}/districts/${districtId}/taluks`);
        if (talukRes.ok) setTaluks(await talukRes.json());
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

  usePincodeLookup(
    formData.addressPincode,
    (match) => setNativeDistrict({ pincode: formData.addressPincode, id: match.district.id, name: match.district.name })
  );
  const native = nativeDistrict?.pincode === formData.addressPincode ? nativeDistrict : null;
  const fromOtherState = !!formData.state.trim() && !/^tamil\s*nadu$/i.test(formData.state.trim());
  const representsOtherDistrict = formData.representing === "DISTRICT" && !!native && !!formData.representingDistrictId && native.id !== formData.representingDistrictId;
  const isMinor = formData.dob.length === 10 && Number(formData.age) < 18;
  const selectedClub = clubs.find(c => c.id === formData.clubId);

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
    } else if (name === 'annualIncome' || name === 'age') {
      if (value === '') {
        setFormData(prev => ({ ...prev, [name]: '' }));
      } else {
        let numVal = parseFloat(value);
        if (!isNaN(numVal)) {
          if (numVal < 0) numVal = 0;
          setFormData(prev => ({ ...prev, [name]: numVal }));
        }
      }
    } else if (name === 'institutionType') {
      setFormData(prev => ({ ...prev, institutionType: value, grade: '', degreeDepartment: value === 'SCHOOL' || value === 'WORKING_PROFESSIONAL' ? '' : prev.degreeDepartment }));
    } else if (name === 'isBPL') {
      setFormData(prev => ({ ...prev, [name]: value === 'true' }));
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
      const numberFields = ['mobileNumber', 'emergencyMobileNumber', 'pincode', 'addressPincode', 'aadhaarNumber', 'whatsappNumber', 'annualIncome'];
      if (numberFields.includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/\D/g, '') }));
      } else if (name === 'email') {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z0-9@._-]/g, '') }));
      } else if (['fullName', 'fatherName', 'city', 'state', 'schoolName', 'degreeDepartment'].includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z\s.'-]/g, '') }));
      } else if (['address'].includes(name)) {
        setFormData(prev => ({ ...prev, [name]: value.replace(/[^a-zA-Z0-9\s,.'\/-]/g, '') }));
      } else {
        setFormData(prev => ({ ...prev, [name]: value }));
      }
    }
  };

  // A verified Aadhaar fills the form through the same handler as typing, so the values get the same clean-up.
  const aadhaar = useAadhaarDigilocker({
    onVerified: (details) => {
      const { addressLine1, addressLine2, pincode, ...rest } = aadhaarFormValues(details);
      const values: Record<string, string | undefined> = { ...rest, address: [addressLine1, addressLine2].filter(Boolean).join(', '), addressPincode: pincode };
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
    if (formData.rootCoach.trim().length < 2) {
      setError("Please enter your root coach's name.");
      return;
    }
    if (!formData.coachId) {
      setError("Please select your current coach.");
      return;
    }
    if (formData.representing === "DISTRICT" && !formData.representingDistrictId) {
      setError("Please select the district you represent.");
      return;
    }
    if (formData.representing === "UNIT" && formData.representingUnit.trim().length < 2) {
      setError("Please enter the unit you represent.");
      return;
    }

    if (!livesAtPermanentAddress && residentialAddress.trim().length < 5) {
      setError("Please enter your residential address.");
      return;
    }
    const shownFields = [...ROOT_COACH_CONTACT, ...(selectedClub ? [] : CLUB_DETAILS), ...(isMinor ? GUARDIAN : [])];
    const wrongMobile = shownFields.find(f => f.type === "tel" && extras[f.key] && !/^[6-9][0-9]{9}$/.test(String(extras[f.key])));
    if (wrongMobile) {
      setError(`Please enter a valid 10-digit ${wrongMobile.label}.`);
      return;
    }
    if (isMinor && (!String(extras.guardianName ?? "").trim() || !extras.guardianMobile || extras.guardianConsent !== true)) {
      setError("Players below 18 need a parent or guardian's name, mobile number and consent.");
      return;
    }
    if (!declared) {
      setError("Please confirm the declaration.");
      return;
    }

    if (formData.isBPL && !formData.bplProof) {
      setError("Please upload proof for BPL Beneficiary.");
      return;
    }

    setLoading(true);
    setError(null);

    const { belt, ...extraDetails } = extras;
    extraDetails.nativeDistrict = native?.name;
    // A registered club's details come from the club itself, and consent is only for players below 18
    if (selectedClub) CLUB_DETAILS.forEach(f => delete extraDetails[f.key]);
    if (!isMinor) [...GUARDIAN.map(f => f.key), "guardianConsent"].forEach(key => delete extraDetails[key]);

    // Format dob from DD/MM/YYYY to YYYY-MM-DD for backend compatibility
    const apiDob = formData.dob && formData.dob.includes('/')
      ? formData.dob.split('/').reverse().join('-')
      : formData.dob;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
      const response = await fetch(`${apiUrl}/register/student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          belt,
          residentialAddress: livesAtPermanentAddress ? '' : residentialAddress,
          extraDetails,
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
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Registration Successful!</h2>
        <p className="text-gray-600 mb-8">Your application has been submitted and is waiting for approval.</p>

        <div className="bg-slate-50 p-6 rounded-lg mb-8 border border-slate-200">
          <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-2">Your Temporary Player ID</p>
          <p className="text-4xl font-mono font-bold text-brand-orange">{success.tempId}</p>
        </div>

        <p className="text-sm text-gray-600">
          Your credentials and Temporary Player ID have been sent to <strong>{formData.email}</strong>.
          Use the Temporary Player ID to log in and track your status.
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

          {/* Residing Location */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Residing Location" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <SelectField
                  label="Residing / Studying District
"
                  name="districtId"
                  required
                  options={districts.map(d => ({ label: d.name, value: d.id }))}
                  value={formData.districtId}
                  onChange={handleDistrictChange}
                />
                <SelectField
                  label="Residing / Studying Taluk
"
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
                    label="Residing / Studying Pincode
"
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
                    placeholder="Enter Father's Name (printed on certificates)"
                    required
                    icon={User}
                    value={formData.fatherName}
                    onChange={handleInputChange}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr_0.7fr] gap-6">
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
                      maxDate={new Date(new Date().setFullYear(new Date().getFullYear() - 3))}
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

                {/* Rest of Personal Information below */}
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
                    label="Emergency Mobile Number"
                    name="emergencyMobileNumber"
                    placeholder="Parent or guardian's mobile"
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
              <InputField
                label="Address"
                name="address"
                placeholder="Door No, Street Name"
                required
                icon={MapPin}
                value={formData.address}
                onChange={handleInputChange}
              />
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
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <InputField
                  label="Pincode"
                  name="addressPincode"
                  placeholder="6 Digit Pincode"
                  required
                  value={formData.addressPincode}
                  onChange={handleInputChange}
                  maxLength={6}
                  autoComplete="off"
                />
               
              </div>
            </div>
          </section>

          {/* Residential address: confirmed separately from the permanent (Aadhaar) address */}
          <FormSection title="Residential Address">
            <fieldset>
              <legend className="text-[19px] font-semibold text-slate-800 mb-3">Do you live at your permanent address?</legend>
              <div className="flex gap-6">
                {[true, false].map(same => (
                  <label key={String(same)} className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input type="radio" name="livesAtPermanentAddress" checked={livesAtPermanentAddress === same}
                      onChange={() => setLivesAtPermanentAddress(same)} className="accent-brand-orange" /> {same ? "Yes" : "No"}
                  </label>
                ))}
              </div>
            </fieldset>
            {!livesAtPermanentAddress && (
              <InputField
                label="Residential Address"
                name="residentialAddress"
                placeholder="Door No, Street, City, Pincode"
                required
                icon={MapPin}
                maxLength={300}
                value={residentialAddress}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setResidentialAddress(e.target.value)}
              />
            )}
          </FormSection>

          <FormSection title="Emergency Contact & Health" hint="The person who answers the emergency mobile number above.">
            <ExtraFieldGrid fields={PLAYER_EMERGENCY} values={extras} onChange={setExtra} />
          </FormSection>

          {/* Financial Info */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Financial Information" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                <div className="space-y-8">
                  <InputField
                    label="Family Annual Income"
                    name="annualIncome"
                    type="text"
                    maxLength={10}
                    placeholder="Enter Annual Income"
                    required
                    min={0}
                    value={formData.annualIncome}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-8">
                  <SelectField
                    label="Are you classified as a BPL beneficiary?"
                    name="isBPL"
                    required
                    options={[
                      { label: "Yes", value: "true" },
                      { label: "No", value: "false" }
                    ]}
                    value={formData.isBPL.toString()}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              {formData.isBPL && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300 w-full flex items-center justify-center pt-4">
                  <div className="w-full lg:w-[400px]">
                    <FileUpload
                      label="Proof for BPL Beneficiary"
                      value={formData.bplProof}
                      onChange={(url) => setFormData(prev => ({ ...prev, bplProof: url }))}
                      accept="image/*,application/pdf"
                      helperText="JPG, PNG, WEBP or PDF (Max 5MB)"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Educational Information */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Education / Work Information" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <SelectField
                  label="Institution Type"
                  name="institutionType"
                  required
                  options={[
                    { label: "School", value: "SCHOOL" },
                    { label: "College", value: "COLLEGE" },
                    { label: "Diploma", value: "DIPLOMA" },
                    { label: "Working Professional", value: "WORKING_PROFESSIONAL" }
                  ]}
                  value={formData.institutionType}
                  onChange={handleInputChange}
                />
                <InputField
                  label={formData.institutionType === "COLLEGE" ? "College Name" : formData.institutionType === "DIPLOMA" ? "Diploma Institution Name" : formData.institutionType === "WORKING_PROFESSIONAL" ? "Company / Organisation Name" : "School Name"}
                  name="schoolName"
                  placeholder={formData.institutionType === "COLLEGE" ? "Enter College Name" : formData.institutionType === "DIPLOMA" ? "Enter Diploma Institution Name" : formData.institutionType === "WORKING_PROFESSIONAL" ? "Where you work" : "Enter School Name"}
                  required
                  icon={GraduationCap}
                  value={formData.schoolName}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {formData.institutionType === "WORKING_PROFESSIONAL" ? (
                  // A working professional's designation is stored in grade
                  <InputField
                    label="Designation"
                    name="grade"
                    placeholder="e.g., Engineer, Teacher, Police Constable"
                    required
                    value={formData.grade}
                    onChange={handleInputChange}
                  />
                ) : formData.institutionType === "SCHOOL" ? (
                  <SelectField
                    label="Standard"
                    name="grade"
                    required
                    options={[
                      { label: "1st Standard", value: "1st Standard" },
                      { label: "2nd Standard", value: "2nd Standard" },
                      { label: "3rd Standard", value: "3rd Standard" },
                      { label: "4th Standard", value: "4th Standard" },
                      { label: "5th Standard", value: "5th Standard" },
                      { label: "6th Standard", value: "6th Standard" },
                      { label: "7th Standard", value: "7th Standard" },
                      { label: "8th Standard", value: "8th Standard" },
                      { label: "9th Standard", value: "9th Standard" },
                      { label: "10th Standard", value: "10th Standard" },
                      { label: "11th Standard", value: "11th Standard" },
                      { label: "12th Standard", value: "12th Standard" }
                    ]}
                    value={formData.grade}
                    onChange={handleInputChange}
                  />
                ) : (
                  <>
                    <SelectField
                      label="Year"
                      name="grade"
                      required
                      options={[
                        { label: "1st Year", value: "1st Year" },
                        { label: "2nd Year", value: "2nd Year" },
                        { label: "3rd Year", value: "3rd Year" },
                        { label: "4th Year", value: "4th Year" },
                        { label: "5th Year", value: "5th Year" }
                      ]}
                      value={formData.grade}
                      onChange={handleInputChange}
                    />
                    <InputField
                      label="Degree Department"
                      name="degreeDepartment"
                      placeholder="e.g., B.Sc Computer Science"
                      value={formData.degreeDepartment}
                      onChange={handleInputChange}
                    />
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Coach & Representation */}
          <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
            <FormSectionHeader title="Coach & Representation" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Root coach: the first coach, by name (may not be registered) */}
                <div className="flex flex-col gap-2 w-full">
                  <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
                    Root Coach <RequiredSymbol />
                  </label>
                  <input
                    name="rootCoach"
                    list="root-coach-names"
                    value={formData.rootCoach}
                    onChange={handleInputChange}
                    placeholder="Name of the coach who first taught you"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all"
                  />
                  <datalist id="root-coach-names">
                    {coaches.map(c => <option key={c.id} value={c.fullName} />)}
                  </datalist>
                  <p className="text-xs text-gray-500">The coach who first taught you judo. Pick from the list or type the name.</p>
                </div>

                {/* Organization (club): optional */}
                <div className="flex flex-col gap-2 w-full">
                  <label className="text-sm font-semibold text-slate-800">Organization (Club) <span className="font-normal text-gray-400">(optional)</span></label>
                  <select
                    name="clubId"
                    value={formData.clubId}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all text-gray-700"
                  >
                    <option value="">None</option>
                    {clubs.map(c => (
                      <option key={c.id} value={c.id}>{c.name}{c.district?.name ? ` — ${c.district.name}` : ""}</option>
                    ))}
                  </select>
                </div>
              </div>

              <ExtraFieldGrid fields={ROOT_COACH_CONTACT} values={extras} onChange={setExtra} />

              {/* Club details: shown for a registered club, typed in for any other */}
              {selectedClub ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-orange-50 border border-orange-100 rounded-xl text-base">
                  {[["President", selectedClub.president], ["Secretary", selectedClub.secretary], ["Email", selectedClub.email], ["Contact", selectedClub.mobileNumber]].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-slate-600">{label}</dt>
                      <dd className="font-semibold text-slate-900 break-words">{value || "Not given"}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="space-y-6">
                  <p className="text-base text-slate-600">If your club is not in the list above, enter its details here.</p>
                  <ExtraFieldGrid fields={CLUB_DETAILS} values={extras} onChange={setExtra} />
                </div>
              )}

              {/* Current coach: a registered coach, searchable by name, Coach ID or mobile */}
              <div className="flex flex-col gap-2 w-full">
                <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
                  Current Coach <RequiredSymbol />
                </label>
                {(() => {
                  const selected = coaches.find(c => c.id === formData.coachId);
                  if (selected) {
                    return (
                      <div className="flex items-center justify-between gap-4 p-4 bg-orange-50 border border-orange-100 rounded text-sm text-gray-700">
                        <div>
                          <p className="font-bold text-gray-900">{selected.fullName}</p>
                          <p className="text-xs text-gray-500">
                            {[selected.permanentId || selected.tempId, selected.district?.name].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, coachId: '' }))} className="text-xs font-bold text-brand-orange underline">
                          Change
                        </button>
                      </div>
                    );
                  }
                  const q = coachSearch.trim().toLowerCase();
                  const matches = q.length < 2 ? [] : coaches.filter(c =>
                    c.fullName?.toLowerCase().includes(q) ||
                    c.tempId?.toLowerCase().includes(q) ||
                    c.permanentId?.toLowerCase().includes(q) ||
                    c.mobileNumber?.includes(q)
                  ).slice(0, 8);
                  return (
                    <div className="relative">
                      <input
                        value={coachSearch}
                        onChange={(e) => setCoachSearch(e.target.value)}
                        placeholder="Search your coach by name, Coach ID or mobile number"
                        className="w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all"
                      />
                      {q.length >= 2 && (
                        <ul className="mt-1 border border-slate-200 rounded bg-white divide-y divide-gray-100 max-h-72 overflow-y-auto">
                          {matches.map(c => (
                            <li key={c.id}>
                              <button type="button" onClick={() => { setFormData(prev => ({ ...prev, coachId: c.id })); setCoachSearch(""); }}
                                className="w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50">
                                <span className="font-semibold text-gray-900">{c.fullName}</span>
                                <span className="text-xs text-gray-500"> · {[c.permanentId || c.tempId, c.district?.name].filter(Boolean).join(" · ")}</span>
                              </button>
                            </li>
                          ))}
                          {matches.length === 0 && <li className="px-4 py-2.5 text-sm text-gray-500">No registered coach found. Ask your coach for their TNJA Coach ID.</li>}
                        </ul>
                      )}
                    </div>
                  );
                })()}
                <p className="text-xs text-gray-500">The coach who trains you now. They must be registered with TNJA.</p>
              </div>

              {/* Representing: a district or a unit */}
              <div className="flex flex-col gap-4">
                <label className="text-sm font-semibold text-slate-800 flex items-center gap-1">
                  Representing <RequiredSymbol />
                </label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                    <input type="radio" name="representing" value="DISTRICT" checked={formData.representing === "DISTRICT"}
                      onChange={() => setFormData(prev => ({ ...prev, representing: "DISTRICT" }))} className="accent-brand-orange" /> District
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                    <input type="radio" name="representing" value="UNIT" checked={formData.representing === "UNIT"}
                      onChange={() => setFormData(prev => ({ ...prev, representing: "UNIT" }))} className="accent-brand-orange" /> Unit
                  </label>
                </div>
                <div className="md:w-1/2">
                  {formData.representing === "DISTRICT" ? (
                    <SelectField
                      label="Representing District"
                      name="representingDistrictId"
                      required
                      options={districts.map(d => ({ label: d.name, value: d.id }))}
                      value={formData.representingDistrictId}
                      onChange={handleInputChange}
                    />
                  ) : (
                    <InputField
                      label="Representing Unit"
                      name="representingUnit"
                      required
                      placeholder="e.g. Police, Railways, a college or department team"
                      value={formData.representingUnit}
                      onChange={handleInputChange}
                    />
                  )}
                </div>
                <p className="text-xs text-gray-500">Who you play for in tournaments. It can differ from the district you live in.</p>
              </div>
            </div>
          </section>

          <FormSection title="Judo Experience & Achievements">
            <ExtraFieldGrid fields={PLAYER_PRACTICE} values={extras} onChange={setExtra} />
            <ExtraTableFields table={PLAYER_ACHIEVEMENTS} values={extras} onChange={setExtra} />
          </FormSection>

          <FormSection title="Supporting Documents">
            {fromOtherState || representsOtherDistrict ? (
              <p className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-base text-amber-900">
                {fromOtherState
                  ? "Your permanent address is outside Tamil Nadu."
                  : `Your permanent address is in ${native?.name} district, but you are representing another district.`}{" "}
                Please upload an NOC and {formData.institutionType === "WORKING_PROFESSIONAL" ? "your employment proof" : "a Bonafide Certificate"} so TNJA can verify this.
              </p>
            ) : (
              <p className="text-base text-slate-600">Needed only if you represent a district other than your native district, or come from another state.</p>
            )}
            <ExtraDocuments types={formData.institutionType === "WORKING_PROFESSIONAL" ? WORKING_DOCUMENTS : STUDENT_DOCUMENTS} values={extras} onChange={setExtra} />
          </FormSection>

          {isMinor && (
            <FormSection title="Parent / Guardian Consent" hint="Required because the player is below 18.">
              <ExtraFieldGrid fields={GUARDIAN} values={extras} onChange={setExtra} required />
              <ConsentCheckbox checked={extras.guardianConsent === true} onChange={(checked) => setExtra("guardianConsent", checked)}>
                I am the parent or legal guardian. I permit this player to take part, and I have told the organisers about any relevant medical or safety information.
              </ConsentCheckbox>
            </FormSection>
          )}

          <FormSection title="Declaration">
            <ConsentCheckbox checked={declared} onChange={setDeclared}>
              I declare that the details given above are true and correct. I agree to follow the organisers&apos; instructions, maintain discipline and comply with all safety requirements.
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

export default PlayerRegistrationForm;
