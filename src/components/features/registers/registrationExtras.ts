// Extra registration details, kept as JSON in extraDetails on players, coaches and administrative members. The forms and the admin
// screens are both built from these lists; the backend accepts the same keys (validators/registrationExtras.ts).

export interface ExtraField {
  key: string;
  label: string;
  type?: "text" | "textarea" | "tel" | "email" | "date" | "select" | "multi" | "belt";
  options?: string[];
  /** Adds "Other" to a select; choosing it opens a text box with this label, and the typed text is saved */
  otherLabel?: string;
  placeholder?: string;
  /** Takes the full width of the section */
  wide?: boolean;
}

export interface ExtraTable {
  key: string;
  label: string;
  rows: { key: string; label: string }[];
  columns: { key: string; label: string }[];
}

/** One filled-in row of a table, by column key */
export type ExtraRow = Record<string, string>;

export interface ExtraDocument { type: string; url: string }
export type ExtraValue = string | boolean | string[] | ExtraDocument[] | Record<string, ExtraRow | ExtraRow[]>;
export type Extras = Record<string, ExtraValue | undefined>;

const LEVELS = [
  { key: "DISTRICT", label: "District" },
  { key: "STATE", label: "State" },
  { key: "NATIONAL", label: "National" },
];

// ── Player ──
export const PLAYER_PRACTICE: ExtraField[] = [
  // Sent as the player's own belt field, not in extraDetails
  { key: "belt", label: "Present Judo Grade / Belt", type: "belt" },
  { key: "yearsOfPractice", label: "Years of Judo Practice", placeholder: "e.g., 3" },
];
export const PLAYER_ACHIEVEMENTS: ExtraTable = {
  key: "achievements",
  label: "Judo Achievements",
  rows: LEVELS,
  columns: [{ key: "year", label: "Year" }, { key: "event", label: "Championship / Event" }, { key: "position", label: "Position / Medal" }],
};
export const PLAYER_EMERGENCY: ExtraField[] = [
  { key: "emergencyContactName", label: "Emergency Contact Person", placeholder: "Name" },
  {
    key: "emergencyContactRelation", label: "Relationship", type: "select", otherLabel: "Please Specify Relationship", placeholder: "e.g., Cousin, Neighbour",
    options: ["Father", "Mother", "Guardian", "Brother", "Sister", "Husband", "Wife", "Grandfather", "Grandmother", "Uncle", "Aunt", "Friend"],
  },
  { key: "allergies", label: "Known Allergies / Important Information", type: "textarea", placeholder: "Anything the organisers should know in an emergency", wide: true },
];
export const ROOT_COACH_CONTACT: ExtraField[] = [
  { key: "rootCoachMobile", label: "Root Coach Mobile Number", type: "tel", placeholder: "10 Digit Mobile" },
  { key: "rootCoachEmail", label: "Root Coach Email", type: "email", placeholder: "Enter Email Address" },
];
export const CLUB_DETAILS: ExtraField[] = [
  { key: "clubName", label: "Club Name", placeholder: "Enter Club Name" },
  { key: "clubPresident", label: "President's Name", placeholder: "Enter President's Name" },
  { key: "clubSecretary", label: "Secretary's Name", placeholder: "Enter Secretary's Name" },
  { key: "clubEmail", label: "Club Email", type: "email", placeholder: "Enter Email Address" },
  { key: "clubMobile", label: "Club Contact Number", type: "tel", placeholder: "10 Digit Mobile" },
];
export const GUARDIAN: ExtraField[] = [
  { key: "guardianName", label: "Parent / Guardian Name", placeholder: "Enter Name" },
  { key: "guardianMobile", label: "Parent / Guardian Mobile", type: "tel", placeholder: "10 Digit Mobile" },
];
export const STUDENT_DOCUMENTS = [
  "School / College ID Card", "Bonafide Certificate", "Nativity Certificate", "NOC from District / State Association", "Other supporting document",
];
export const WORKING_DOCUMENTS = [
  "Employment ID Card", "Appointment / Engagement Letter", "NOC from District / State Association", "Nativity Certificate", "Other employment or residential proof",
];

// ── Coach ──
export const COACH_APPLICATION: ExtraField[] = [
  { key: "positionApplied", label: "Position Applied For", type: "select", options: ["Head Coach", "Judo Coach", "Assistant Coach", "Other"] },
  { key: "positionOther", label: "Other Position", placeholder: "Only if you chose Other" },
  { key: "preferredLocation", label: "Preferred Work Location", placeholder: "Enter Location" },
  { key: "availability", label: "Availability to Join", placeholder: "e.g., Immediately" },
];
export const COACH_CERTIFICATION: ExtraField[] = [
  { key: "certificationLevel", label: "Judo Coach Certification", placeholder: "Level / Grade" },
  { key: "certificationAuthority", label: "Issuing Federation / Authority", placeholder: "Enter Authority" },
  { key: "certificateNumber", label: "Certificate Number", placeholder: "Enter Certificate Number" },
  { key: "certificateDate", label: "Certificate Date of Issue", type: "date" },
  { key: "refereeLicence", label: "Referee Qualification / Licence", placeholder: "If any" },
  { key: "firstAidCertification", label: "First Aid / Sports Science / Conditioning", placeholder: "Certificate, if any" },
  { key: "otherCertificates", label: "Other Coaching Certificates", type: "textarea", placeholder: "If any", wide: true },
];
export const COACH_EDUCATION: ExtraTable = {
  key: "education",
  label: "Educational Qualification",
  rows: [
    { key: "SCHOOL", label: "School" },
    { key: "UNDERGRADUATE", label: "Undergraduate" },
    { key: "POSTGRADUATE", label: "Postgraduate" },
    { key: "SPORTS", label: "Sports / Coaching Qualification" },
    { key: "OTHER", label: "Other" },
  ],
  columns: [
    { key: "course", label: "Course / Specialisation" },
    { key: "institution", label: "Institution / University" },
    { key: "year", label: "Year" },
    { key: "score", label: "Percentage / Grade" },
  ],
};
export const COACH_EXPERIENCE: ExtraField[] = [
  { key: "coachingExperience", label: "Total Judo Coaching Experience", placeholder: "e.g., 4 years 6 months" },
  { key: "recentEmployer", label: "Present / Recent Employer", placeholder: "Employer or Association" },
  { key: "recentDesignation", label: "Designation There", placeholder: "Enter Designation" },
  { key: "servicePeriod", label: "Period of Service", placeholder: "e.g., June 2022 to now" },
  { key: "workArea", label: "District / State / Institution", placeholder: "Where you served" },
  { key: "playersTrained", label: "Number of Players Trained", placeholder: "Approximate, e.g., 50" },
  { key: "ageGroups", label: "Age Groups Coached", type: "multi", options: ["Mini Sub-Junior", "Sub-Junior", "Cadet", "Junior", "Senior"], wide: true },
  { key: "campExperience", label: "Experience in District / State / National Camps", type: "textarea", wide: true },
  { key: "talentExperience", label: "Experience in Talent Identification / Player Development", type: "textarea", wide: true },
  { key: "leavingReason", label: "Reason for Leaving Previous Employment", type: "textarea", placeholder: "If applicable", wide: true },
];
export const COACH_ACHIEVEMENTS: ExtraTable = {
  key: "achievements",
  label: "Achievements",
  rows: [...LEVELS, { key: "INTERNATIONAL", label: "International" }],
  columns: [{ key: "year", label: "Year" }, { key: "event", label: "Event / Institution" }, { key: "position", label: "Role / Position / Medal" }],
};
export const COACH_REFERENCES: ExtraTable = {
  key: "references",
  label: "Professional References",
  rows: [{ key: "FIRST", label: "Reference 1" }, { key: "SECOND", label: "Reference 2" }],
  columns: [{ key: "name", label: "Name and Designation" }, { key: "organisation", label: "Organisation" }, { key: "contact", label: "Mobile / Email" }],
};
export const COACH_ADDITIONAL: ExtraField[] = [
  { key: "languages", label: "Languages Known", placeholder: "e.g., Tamil, English" },
  { key: "computerSkills", label: "Computer / Administrative Skills", placeholder: "If relevant" },
  { key: "willingToTravel", label: "Willing to Travel / Attend Camps", type: "select", options: ["Yes", "No"] },
  { key: "otherInformation", label: "Any Other Relevant Information", type: "textarea", wide: true },
];
export const COACH_DOCUMENTS = [
  "CV / Resume", "Proof of Date of Birth and Identity", "Educational Certificate", "Judo Dan Grade / Belt Certificate",
  "Coaching Certificate / Referee Licence", "Experience / Service Certificate", "Achievement Certificate / Medal Record", "First Aid / Other Certificate",
];

// ── Administrative member who is a judoka (the rest of their judo details reuse the coach lists) ──
export const MEMBER_JUDO_REQUIRED: ExtraField[] = [
  { key: "historyInJudo", label: "Highest Achievement in Judo", placeholder: "Enter your Achievement in Judo" },
  { key: "presentGradeInJudo", label: "Present Grade in Judo", placeholder: "Grade" },
];
export const MEMBER_JUDO_OPTIONAL: ExtraField[] = [
  { key: "historyInOtherMartial", label: "Achievement in Any Other Martial Art", placeholder: "If any" },
  { key: "coachName", label: "Coach Grading", placeholder: "If any" },
];
export const MEMBER_JUDO_DOCUMENTS = [
  "Judo Dan Grade / Belt Certificate", "Coaching Certificate / Referee Licence", "Experience / Service Certificate",
  "Achievement Certificate / Medal Record", "First Aid / Other Certificate",
];

// ── Admin screens: every detail in display order (COACH_ACHIEVEMENTS covers the player's levels too) ──
export const ALL_EXTRA_FIELDS: ExtraField[] = [
  { key: "addressLine1", label: "Address line 1" },
  { key: "addressLine2", label: "Address line 2" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "addressPincode", label: "Address pincode" },
  { key: "nationality", label: "Nationality" },
  { key: "judoka", label: "Judoka" },
  ...MEMBER_JUDO_REQUIRED,
  ...MEMBER_JUDO_OPTIONAL,
  ...PLAYER_PRACTICE,
  ...PLAYER_EMERGENCY,
  ...ROOT_COACH_CONTACT,
  ...CLUB_DETAILS,
  { key: "nativeDistrict", label: "Native district (from permanent pincode)" },
  ...GUARDIAN,
  { key: "guardianConsent", label: "Parent / guardian consent" },
  ...COACH_APPLICATION,
  ...COACH_CERTIFICATION,
  ...COACH_EXPERIENCE,
  ...COACH_ADDITIONAL,
];
export const ALL_EXTRA_TABLES: ExtraTable[] = [COACH_EDUCATION, COACH_ACHIEVEMENTS, COACH_REFERENCES];
