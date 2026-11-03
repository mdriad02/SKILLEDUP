// Online application form definition, based on Skilled Up's "Student Application Form (FFS)" and the
// enrolment information capture form. One definition drives the applicant form, server validation and
// the staff view, so they can't drift apart.
//
// Field: { name, label, type, required, options, half, showIf: { field, in: [...] }, sensitive, hint }
// Section: { key, title, intro, audience: 'all'|'domestic'|'international', showIf: (ctx) => bool }
const YNM = ['Yes', 'No', 'Maybe'];
const YN = ['Yes', 'No'];
const STATES = ['VIC', 'NSW', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT', 'Overseas'];

const SECTIONS = [
  {
    key: 'personal', title: 'Your details', audience: 'all',
    fields: [
      { name: 'title', label: 'Title', type: 'select', options: ['Mr', 'Mrs', 'Ms', 'Miss', 'Mx', 'Dr'], required: true, half: true },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Woman', 'Man', 'Non-binary', 'Prefer not to say'], required: true, half: true },
      { name: 'givenName', label: 'Given name(s)', type: 'text', required: true, half: true },
      { name: 'familyName', label: 'Family name', type: 'text', required: true, half: true },
      { name: 'preferredName', label: 'Preferred name', type: 'text', half: true },
      { name: 'dob', label: 'Date of birth', type: 'date', required: true, half: true, sensitive: true },
    ],
  },
  {
    key: 'contact', title: 'Contact & address', audience: 'all',
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, half: true },
      { name: 'mobile', label: 'Mobile', type: 'tel', required: true, half: true },
      { name: 'workPhone', label: 'Phone (work)', type: 'tel', half: true },
      { name: 'street', label: 'Residential address', type: 'text', required: true, hint: 'Street number and name' },
      { name: 'suburb', label: 'Suburb / city', type: 'text', required: true, half: true },
      { name: 'state', label: 'State', type: 'select', options: STATES, required: true, half: true },
      { name: 'postcode', label: 'Postcode', type: 'text', required: true, half: true },
      { name: 'postalSame', label: 'Postal address is the same as residential', type: 'checkbox' },
      { name: 'postalAddress', label: 'Postal address', type: 'text', showIf: { field: 'postalSame', in: [''] } },
      { name: 'emergencyName', label: 'Emergency contact name', type: 'text', required: true, half: true },
      { name: 'emergencyRelationship', label: 'Relationship', type: 'text', required: true, half: true },
      { name: 'emergencyPhone', label: 'Emergency contact phone', type: 'tel', required: true, half: true },
    ],
  },
  {
    key: 'background', title: 'Citizenship & background', audience: 'all',
    fields: [
      { name: 'countryOfBirth', label: 'Country of birth', type: 'text', required: true, half: true },
      { name: 'cityOfBirth', label: 'City of birth', type: 'text', required: true, half: true },
      { name: 'citizenshipCountry', label: 'Country of citizenship', type: 'text', required: true, half: true },
      { name: 'citizenshipStatus', label: 'Citizenship status', type: 'select', required: true, half: true,
        options: ['Australian citizen', 'Australian permanent resident', 'New Zealand citizen', 'Temporary visa holder', 'Overseas student (student visa)'] },
      { name: 'visaSubclass', label: 'Visa type / subclass', type: 'text', half: true, sensitive: true,
        showIf: { field: 'citizenshipStatus', in: ['Temporary visa holder', 'Overseas student (student visa)', 'Australian permanent resident'] } },
      { name: 'visaNumber', label: 'Visa grant number', type: 'text', half: true, sensitive: true,
        showIf: { field: 'citizenshipStatus', in: ['Temporary visa holder', 'Overseas student (student visa)', 'Australian permanent resident'] } },
      { name: 'passportNumber', label: 'Passport number', type: 'text', half: true, sensitive: true,
        showIf: { field: 'citizenshipStatus', in: ['Temporary visa holder', 'Overseas student (student visa)', 'Australian permanent resident', 'New Zealand citizen'] } },
      { name: 'indigenous', label: 'Indigenous status', type: 'select', required: true,
        options: ['No, neither Aboriginal nor Torres Strait Islander', 'Yes, Aboriginal', 'Yes, Torres Strait Islander', 'Yes, both Aboriginal and Torres Strait Islander', 'Prefer not to say'] },
      { name: 'homeLanguage', label: 'Primary language spoken at home', type: 'text', required: true, half: true },
      { name: 'englishLevel', label: 'English proficiency', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced', 'Expert / native'], required: true, half: true },
      { name: 'disability', label: 'Do you have a disability, impairment or long-term condition?', type: 'radio', options: [...YN, 'Prefer not to say'], required: true },
      { name: 'disabilityDetails', label: 'Tell us about any support or adjustments you may need', type: 'textarea', sensitive: true, showIf: { field: 'disability', in: ['Yes'] } },
    ],
  },
  {
    key: 'international', title: 'International student details', audience: 'international',
    fields: [
      { name: 'passportExpiry', label: 'Passport expiry date', type: 'date', required: true, half: true, sensitive: true },
      { name: 'homeAddress', label: 'Address in home country', type: 'text', required: true },
      { name: 'currentlyInAustralia', label: 'Are you currently in Australia?', type: 'radio', options: YN, required: true },
      { name: 'englishTest', label: 'English test taken', type: 'select', options: ['IELTS', 'PTE Academic', 'TOEFL iBT', 'Cambridge (CAE)', 'Studied in English', 'Not yet taken'], required: true, half: true },
      { name: 'englishScore', label: 'Overall score / result', type: 'text', half: true, showIf: { field: 'englishTest', in: ['IELTS', 'PTE Academic', 'TOEFL iBT', 'Cambridge (CAE)'] } },
      { name: 'oshc', label: 'Overseas Student Health Cover (OSHC)', type: 'radio', options: ['I already have OSHC', 'Please arrange OSHC for me'], required: true },
      { name: 'oshcProvider', label: 'OSHC provider & member number', type: 'text', showIf: { field: 'oshc', in: ['I already have OSHC'] } },
      { name: 'usingAgent', label: 'Are you applying through an education agent?', type: 'radio', options: YN, required: true },
      { name: 'agentName', label: 'Agent name / company', type: 'text', half: true, showIf: { field: 'usingAgent', in: ['Yes'] } },
      { name: 'agentEmail', label: 'Agent email', type: 'email', half: true, showIf: { field: 'usingAgent', in: ['Yes'] } },
    ],
  },
  {
    key: 'education', title: 'Education, USI & employment', audience: 'all',
    fields: [
      { name: 'hasUsi', label: 'Do you have a Unique Student Identifier (USI)?', type: 'radio', options: YN, required: true },
      { name: 'usi', label: 'USI number', type: 'text', sensitive: true, hint: '10 characters, e.g. from usi.gov.au', showIf: { field: 'hasUsi', in: ['Yes'] } },
      { name: 'usiConsent', label: 'Do you consent to Skilled Up creating a USI on your behalf?', type: 'radio', options: YN, showIf: { field: 'hasUsi', in: ['No'] } },
      { name: 'atSchool', label: 'Are you currently attending school?', type: 'radio', options: YN, required: true, half: true },
      { name: 'highestSchool', label: 'Highest school level completed', type: 'select', required: true, half: true,
        options: ['Year 12 or equivalent', 'Year 11', 'Year 10', 'Year 9 or lower', 'Did not go to school'] },
      { name: 'priorEducation', label: 'Qualifications you have completed', type: 'multi',
        options: ['Certificate I/II', 'Certificate III', 'Certificate IV', 'Diploma', 'Advanced Diploma', 'Bachelor degree', 'Master degree or higher', 'Other / overseas qualification', 'None'] },
      { name: 'rpl', label: 'Do you want Recognition of Prior Learning (RPL)?', type: 'radio', options: YNM, required: true, half: true },
      { name: 'creditTransfer', label: 'Do you want to apply for credit transfer (CT)?', type: 'radio', options: YNM, required: true, half: true },
      { name: 'employment', label: 'Current employment status', type: 'select', required: true,
        options: ['Full-time employee', 'Part-time employee', 'Casual employee', 'Self-employed', 'Unemployed – seeking work', 'Not employed – not seeking work', 'Student'] },
      { name: 'industry', label: 'Industry of employment', type: 'text', half: true },
      { name: 'occupation', label: 'Occupation / job title', type: 'text', half: true },
      { name: 'concession', label: 'Do you hold a concession card (Health Care, Pensioner, Veteran)?', type: 'radio', options: YN, audience: 'domestic' },
      { name: 'concessionCrn', label: 'Centrelink CRN', type: 'text', half: true, sensitive: true, showIf: { field: 'concession', in: ['Yes'] } },
      { name: 'concessionExpiry', label: 'Card expiry', type: 'date', half: true, showIf: { field: 'concession', in: ['Yes'] } },
    ],
  },
  {
    key: 'review', title: 'Pre-enrolment review', audience: 'all',
    intro: 'These questions help us confirm the course suits your goals and plan any support you may need.',
    fields: [
      { name: 'studyReason', label: 'Main reason for study', type: 'select', required: true,
        options: ['To get a job', 'To develop my existing business', 'To start my own business', 'To try for a different career', 'To get a better job or promotion', 'It was a requirement of my job', 'I wanted extra skills for my job', 'To get into another course of study', 'For personal interest or self-development', 'Other'] },
      { name: 'whyCourse', label: '1. Why are you interested in this course?', type: 'textarea', required: true },
      { name: 'ambitions', label: '2. What are your future career ambitions?', type: 'textarea' },
      { name: 'howHelps', label: '3. How do you think this course may help you in your chosen industry?', type: 'textarea' },
      { name: 'recentStudy', label: '4. Study you have undertaken in the last 5 years (accredited or not)', type: 'textarea' },
      { name: 'learningMethods', label: '5. Preferred learning methods', type: 'multi', required: true,
        options: ['Visual (videos, diagrams)', 'Listening (lectures, discussions)', 'Reading / writing', 'Hands-on / practical', 'Group learning', 'One-on-one guidance', 'Online self-paced', 'In-person classroom'] },
      { name: 'computerAccess', label: '6A. Do you have access to a computer and the internet?', type: 'select', required: true,
        options: ['Yes – computer and reliable internet', 'Yes – limited access (shared device or unstable internet)', 'No access to a computer and/or internet'] },
      { name: 'computerSkills', label: '6B. Your computer skill level', type: 'select', options: ['Novice', 'Beginner', 'Basic', 'Intermediate', 'Advanced', 'Expert'], required: true },
      { name: 'yearsInIndustry', label: '7. How long have you worked in your current industry?', type: 'text', half: true },
      { name: 'keyDuties', label: '8. If employed, the key duties of your current role', type: 'textarea' },
      { name: 'helpfulTopics', label: '9. Topics in this course you think will help you', type: 'textarea' },
      { name: 'moreInfo', label: '10. Do you need any further information about this course?', type: 'radio', options: YNM, required: true },
      { name: 'otherCourses', label: '11. Other courses you are interested in for the future', type: 'text' },
    ],
  },
  {
    key: 'skillsFirst', title: 'Skills First declaration', audience: 'domestic',
    intro: 'Government-subsidised places (Skills First) apply to Building & Construction courses only. Eligibility is confirmed by our team.',
    showIf: (ctx) => ctx.course && ctx.course.area === 'building',
    fields: [
      { name: 'sfOtherTraining', label: 'Are you doing, or have you done, any other Skills First training in ' + new Date().getFullYear() + '?', type: 'radio', options: YN, required: true },
      { name: 'sfOtherCourses', label: 'Course name(s), including training you have not started yet', type: 'textarea', showIf: { field: 'sfOtherTraining', in: ['Yes'] } },
      { name: 'sfAtSchool', label: 'Are you enrolled in a school (government, non-government, independent, Catholic or home school)?', type: 'radio', options: YN, required: true },
      { name: 'sfSee', label: 'Are you enrolled in the Commonwealth Skills for Education and Employment (SEE) program?', type: 'radio', options: YN, required: true },
      { name: 'sfDeclaration', label: 'I understand my enrolment may be subsidised by the Victorian and Commonwealth Governments under Skills First, that it may affect my eligibility for further Skills First training, and that the Department may contact me for a survey or interview.', type: 'checkbox', required: true },
    ],
  },
];

// Acknowledgements every applicant must tick (from Skilled Up's application form).
const ACKNOWLEDGEMENTS = [
  'A Skilled Up representative has advised me of the fees and charges for my course.',
  'I have read the course information (website, flyer or brochure) and have enough information to apply.',
  'The details of the course have been explained to my satisfaction and I believe the course will benefit me.',
  'I understand a police check and Working with Children Check may be required before work placement (if applicable).',
  'I am authorised to provide these personal details and consent to them being checked with the document issuer or official record holder to confirm my identity.',
  'I understand this application is not an enrolment. My enrolment is complete only after the pre-training review and acceptance by Skilled Up.',
  'I have read and agree to the Student Enrolment Privacy Notice and the Student Handbook.',
  'The information I have provided is true and correct, and I will tell Skilled Up if it changes. I understand false or incomplete information may lead to cancellation of my enrolment or withdrawal of any offer.',
];

const DOCUMENTS = [
  { key: 'id', label: 'Photo ID (driver licence or passport)', recommended: true },
  { key: 'visa', label: 'Visa grant notice / citizenship evidence', audience: 'all' },
  { key: 'qualifications', label: 'Qualifications or transcripts (for RPL / credit transfer)' },
  { key: 'english', label: 'English test result', audience: 'international' },
  { key: 'concession', label: 'Concession card', audience: 'domestic' },
  { key: 'other', label: 'Other supporting document' },
];

const SENSITIVE = new Set(SECTIONS.flatMap((s) => s.fields).filter((f) => f.sensitive).map((f) => f.name));

function sectionsFor(course) {
  const audience = course ? course.audience : 'domestic';
  return SECTIONS.filter((s) => (s.audience === 'all' || s.audience === audience) && (!s.showIf || s.showIf({ course })))
    .map((s) => ({ ...s, fields: s.fields.filter((f) => !f.audience || f.audience === audience) }));
}
const documentsFor = (course) => DOCUMENTS.filter((d) => !d.audience || d.audience === 'all' || d.audience === (course ? course.audience : 'domestic'));

const visible = (field, answers) => !field.showIf || field.showIf.in.includes(String(answers[field.showIf.field] ?? ''));

// Server-side clean + validate. Returns { answers, errors }.
function validate(course, body) {
  const answers = {};
  const errors = {};
  for (const section of sectionsFor(course)) {
    for (const f of section.fields) {
      let v = body[f.name];
      if (f.type === 'multi') v = [].concat(v || []).map(String).filter((x) => f.options.includes(x));
      else if (f.type === 'checkbox') v = v === 'on' || v === 'true' || v === true ? 'Yes' : '';
      else v = String(v ?? '').trim().slice(0, f.type === 'textarea' ? 3000 : 300);
      if (f.options && f.type !== 'multi' && v && !f.options.includes(v)) v = '';
      answers[f.name] = v;
    }
  }
  for (const section of sectionsFor(course)) {
    for (const f of section.fields) {
      if (!visible(f, answers)) { answers[f.name] = f.type === 'multi' ? [] : ''; continue; }
      const v = answers[f.name];
      const empty = Array.isArray(v) ? !v.length : !v;
      if (f.required && empty) errors[f.name] = 'Required';
      else if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) errors[f.name] = 'Enter a valid email';
      else if (f.type === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) errors[f.name] = 'Enter a valid date';
    }
  }
  if (answers.dob && /^\d{4}-\d{2}-\d{2}$/.test(answers.dob)) {
    const age = (Date.now() - new Date(answers.dob)) / (365.25 * 864e5);
    if (age < 14 || age > 100) errors.dob = 'Please check your date of birth';
  }
  if (answers.usi && !/^[A-HJ-NP-Z2-9]{10}$/i.test(answers.usi)) errors.usi = 'A USI is 10 letters and numbers';
  return { answers, errors };
}

module.exports = { SECTIONS, ACKNOWLEDGEMENTS, DOCUMENTS, SENSITIVE, sectionsFor, documentsFor, validate, visible };
