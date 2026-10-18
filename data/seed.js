// Starter content. Locally this creates data/db.json (`npm run reset-data` rebuilds it); on Supabase it seeds the first row.
// Course facts (codes, durations, fees, units) come from the current skilledup.edu.au site;
// all descriptive copy is newly written and should be reviewed by Skilled Up staff in the admin panel.
const path = require('path');
const crypto = require('crypto');

const u = (lines) => lines.trim().split('\n').map((l) => {
  const [code, title, type = 'Core'] = l.split('|').map((s) => s.trim());
  return { code, title, type };
});

const intlEnglish = [
  'IELTS 6.0 overall (Academic) or equivalent',
  'IELTS 5.5 when packaged with at least 10 weeks of ELICOS',
  'IELTS 5.0 when packaged with at least 20 weeks of ELICOS',
  'PTE Academic score of 50',
  'Or prior study completed in English (Certificate IV or higher in Australia, or tertiary study in English)',
];

const CITY = 'City Campus, Level 4, 259 Collins Street, Melbourne VIC 3000';
const KITCHEN = 'Footscray Kitchen, 47 Paisley Street, Footscray VIC 3011';

const courses = [
  // ---------- International (CRICOS) ----------
  {
    code: 'SIT30821', title: 'Certificate III in Commercial Cookery', area: 'hospitality', audience: 'international',
    cricos: '109875K', duration: '52 weeks', delivery: 'Face to face', intake: 'Monthly', fees: 'See fee schedule',
    theoryLocation: CITY, practicalLocation: KITCHEN, featured: true,
    summary: 'Train as a qualified cook in a real commercial kitchen, from knife skills to running a busy service.',
    overview: '<p>This qualification is built for people who love food and want a career behind the pass. You will learn classic and contemporary cookery techniques, food safety and hygiene, stock control and teamwork in a working commercial kitchen.</p><p>Theory is delivered at our Collins Street city campus, with practical sessions in our Footscray training kitchen.</p>',
    outcomes: ['Prepare and present a wide range of dishes using correct cookery methods', 'Apply food safety and hygiene standards consistently', 'Work efficiently under the time pressure of a live service', 'Use commercial kitchen equipment safely'],
    careers: ['Commercial Cook', 'Commis Chef', 'Catering Assistant', 'Pathway to kitchen supervision roles'],
    entry: ['18 years or older', ...intlEnglish, 'Language, Literacy, Numeracy and Digital (LLND) assessment at enrolment'],
    notes: 'Students must prepare meat dishes using beef, kangaroo, venison, specialty meats, lamb, pork, veal and offal to complete SITHCCC036.',
    unitsSummary: '25 units: 20 core + 5 elective',
    units: u(`
SITXFSA005 | Use hygienic practices for food safety
SITXWHS005 | Participate in safe work practices
SITXINV006 | Receive, store and maintain stock
BSBSUS211 | Participate in sustainable work practices | Elective
SITHCCC023 | Use food preparation equipment
SITHCCC027 | Prepare dishes using basic methods of cookery
SITXFSA006 | Participate in safe food handling practices
SITHCCC028 | Prepare appetisers and salads
SITHCCC040 | Prepare and serve cheese | Elective
SITHCCC031 | Prepare vegetarian and vegan dishes
SITHKOP009 | Clean kitchen premises and equipment
SITHCCC030 | Prepare vegetable, fruit, eggs and farinaceous dishes
SITHKOP010 | Plan and cost recipes
SITHCCC038 | Produce and serve food for buffets | Elective
SITHCCC041 | Produce cakes, pastries and breads
SITHPAT016 | Produce desserts
SITHCCC029 | Prepare stocks, sauces and soups
SITHCCC035 | Prepare poultry dishes
SITHCCC037 | Prepare seafood dishes
SITHCCC036 | Prepare meat dishes
SITHCCC042 | Prepare food to meet special dietary requirements
SITHCCC043 | Work effectively as a cook
SITHCCC026 | Package prepared foodstuffs | Elective
SITXCOM007 | Show social and cultural sensitivity
SITXHRM007 | Coach others in job skills | Elective`),
  },
  {
    code: 'SIT40521', title: 'Certificate IV in Kitchen Management', area: 'hospitality', audience: 'international',
    cricos: '109551H', duration: '26 weeks (after credit transfer)', delivery: 'Face to face', intake: 'Monthly', fees: 'See fee schedule',
    theoryLocation: CITY, practicalLocation: KITCHEN, featured: true,
    summary: 'Step up from cook to kitchen leader with menu design, costing, rostering and team management.',
    overview: '<p>Building on Certificate III cookery skills, this course adds the management side of a professional kitchen: planning operations, designing and costing menus, budgeting, rostering and leading people.</p><p>It suits cooks who want to move into supervisory roles or run their own food business.</p>',
    outcomes: ['Plan and coordinate kitchen operations', 'Design and cost menus, including for special diets', 'Develop and implement a food safety program', 'Lead, roster and manage kitchen teams'],
    careers: ['Chef de Partie', 'Sous Chef', 'Head Chef', 'Kitchen Manager', 'Catering Manager'],
    entry: ['18 years or older', 'Completion of SIT30821 Certificate III in Commercial Cookery or equivalent industry experience', ...intlEnglish],
    notes: 'Students must prepare meat dishes using beef, kangaroo, venison, specialty meats, lamb, pork, veal and offal to complete SITHCCC036.',
    unitsSummary: '33 units: 27 core + 6 elective',
    units: u(`
SITHCCC023 | Use food preparation equipment
SITHCCC027 | Prepare dishes using basic methods of cookery
SITHCCC028 | Prepare appetisers and salads
SITHCCC029 | Prepare stocks, sauces and soups
SITHCCC030 | Prepare vegetable, fruit, eggs and farinaceous dishes
SITHCCC031 | Prepare vegetarian and vegan dishes
SITHCCC035 | Prepare poultry dishes
SITHCCC036 | Prepare meat dishes
SITHCCC037 | Prepare seafood dishes
SITHCCC041 | Produce cakes, pastries and breads
SITHCCC042 | Prepare food to meet special dietary requirements
SITHCCC043 | Work effectively as a cook
SITHKOP010 | Plan and cost recipes
SITHKOP012 | Develop recipes for special dietary requirements
SITHKOP013 | Plan cooking operations
SITHKOP015 | Design and cost menus
SITHPAT016 | Produce desserts
SITXCOM010 | Manage conflict
SITXFIN009 | Manage finances within a budget
SITXFSA005 | Use hygienic practices for food safety
SITXFSA006 | Participate in safe food handling practices
SITXFSA008 | Develop and implement a food safety program
SITXHRM008 | Roster staff
SITXHRM009 | Lead and manage people
SITXINV006 | Receive, store and maintain stock
SITXMGT004 | Monitor work operations
SITXWHS007 | Implement and monitor work health and safety practices
SITXCCS014 | Provide service to customers | Elective
SITHCCC038 | Produce and serve food for buffets | Elective
SITHCCC026 | Package prepared foodstuffs | Elective
SITHCCC040 | Prepare and serve cheese | Elective
SITXFIN008 | Interpret financial information | Elective
SITHCCC025 | Prepare and present sandwiches | Elective`),
  },
  {
    code: 'SIT50422', title: 'Diploma of Hospitality Management', area: 'hospitality', audience: 'international',
    cricos: '111010H', duration: '26 weeks (after credit transfer)', delivery: 'Face to face', intake: 'Monthly', fees: 'See fee schedule',
    theoryLocation: CITY, practicalLocation: KITCHEN, featured: true,
    summary: 'Combine hands-on hospitality skills with budgeting, customer experience and people leadership.',
    overview: '<p>The Diploma prepares you for senior operational roles. You will learn to manage budgets, lead and roster teams, handle legal and compliance obligations and build a service culture that keeps guests coming back.</p>',
    outcomes: ['Prepare and monitor budgets', 'Develop quality customer service practices', 'Identify and manage legal risk', 'Lead, roster and develop staff'],
    careers: ['Restaurant or Café Manager', 'Food & Beverage Manager', 'Hotel Supervisor', 'Bar Manager', 'Hospitality business owner'],
    entry: ['18 years or older', 'Completion of SIT40521 Certificate IV in Kitchen Management or equivalent industry experience', ...intlEnglish],
    notes: '',
    unitsSummary: '28 units: 11 core + 17 elective (after Certificate III & IV credit transfer)',
    units: u(`
SITXCCS015 | Enhance customer service experiences
SITXCCS016 | Develop and manage quality customer service practices
SITXFIN010 | Prepare and monitor budgets
SITXGLC002 | Identify and manage legal risks and comply with law
SITXHRM008 | Roster staff
SITXHRM009 | Lead and manage people
SITXMGT004 | Monitor work operations
SITXMGT005 | Establish and conduct business relationships
SITHCCC043 | Work effectively as a cook | Elective
SITHASC020 | Prepare dishes using basic methods of Asian cookery | Elective
SITHASC021 | Prepare Asian appetisers and snacks | Elective
SITHASC024 | Prepare Asian salads | Elective
SITHCCC023 | Use food preparation equipment | Elective
SITHCCC025 | Prepare and present sandwiches | Elective
SITXCOM010 | Manage conflict | Credit transfer
SITXFIN009 | Manage finances within a budget | Credit transfer
SITXWHS007 | Implement and monitor work health and safety practices | Credit transfer
SITXFSA005 | Use hygienic practices for food safety | Credit transfer`),
  },
  {
    code: 'SIT60322', title: 'Advanced Diploma of Hospitality Management', area: 'hospitality', audience: 'international',
    cricos: '111011G', duration: '26 weeks (after credit transfer)', delivery: 'Face to face', intake: 'Monthly', fees: 'See fee schedule',
    theoryLocation: CITY, practicalLocation: KITCHEN, featured: false,
    summary: 'Strategic leadership for hospitality: finance, marketing, business planning and WHS systems.',
    overview: '<p>Our highest hospitality qualification focuses on running the business, not just the shift. Topics include organisational finance, business and marketing planning, recruitment, staff performance and workplace health and safety systems.</p>',
    outcomes: ['Lead diverse teams and manage performance', 'Plan, monitor and evaluate hospitality operations', 'Manage organisational finances and physical assets', 'Develop business and marketing strategies'],
    careers: ['Hotel Manager', 'Restaurant Manager', 'Resort or Club Manager', 'Food & Beverage Director', 'Hospitality entrepreneur'],
    entry: ['18 years or older', 'Year 12 or equivalent', 'Completion of SIT50422 Diploma of Hospitality Management, or substantial supervisory experience in hospitality', ...intlEnglish],
    notes: '',
    unitsSummary: '33 units: 14 core + 19 elective',
    units: u(`
BSBFIN601 | Manage organisational finances
BSBOPS601 | Develop and implement business plans
SITXCCS016 | Develop and manage quality customer service practices
SITXMPR014 | Develop and implement marketing strategies
SITXMGT005 | Establish and conduct business relationships
SITXFIN011 | Manage physical assets
SITXGLC002 | Identify and manage legal risks and comply with law
SITXHRM010 | Recruit, select and induct staff
SITXHRM012 | Monitor staff performance
SITXWHS008 | Establish and maintain a work health and safety system
SITXHRM009 | Lead and manage people
SITXMGT004 | Monitor work operations
SITXFIN009 | Manage finances within a budget
SITXFIN010 | Prepare and monitor budgets`),
  },
  // ---------- Domestic ----------
  {
    code: 'CHC40225', title: 'Certificate IV in School Based Education Support', area: 'education', audience: 'domestic',
    cricos: '', duration: '8–12 months', delivery: 'Self-paced or blended (virtual + face to face)', intake: 'Rolling', fees: 'From $1,999',
    theoryLocation: 'West Melbourne & online', practicalLocation: '100 hours work placement in a school', featured: true,
    summary: 'Become a teacher aide or learning support officer with a supported 100-hour school placement.',
    overview: '<p>Learn to support teachers and students in the classroom, including students with additional learning needs, disability and autism. The course combines study with a 100-hour placement in a school so you finish job-ready.</p>',
    options: [
      { name: 'Self-Paced', duration: '8 months', delivery: 'Self-paced with support sessions', placement: '100 hours', total: '$1,999', breakdown: 'Enrolment $500 + Tuition $1,499' },
      { name: 'Self-Funded (Blended)', duration: '12 months (fast track available)', delivery: 'Blended – virtual & face to face', placement: '100 hours', total: '$4,500', breakdown: 'Enrolment $500 + Tuition $4,000' },
    ],
    outcomes: ['Support literacy and numeracy learning', 'Work with students who need additional support', 'Implement behaviour support plans', 'Contribute to student health, safety and wellbeing'],
    careers: ['Education Support Officer', 'Teacher Aide', 'Learning Support Assistant', 'Integration Aide'],
    entry: ['18 years or older', 'LLND entry test and pre-training review at enrolment'],
    notes: 'Weekly and monthly payment plans available. Enrolment fee is non-refundable. Additional fees may apply — see the fee schedule.',
    unitsSummary: '17 units: 13 core + 4 elective',
    units: u(`
CHCDIV001 | Work with diverse people
CHCECE054 | Encourage understanding of Aboriginal and/or Torres Strait Islander peoples' cultures
CHCEDS033 | Meet legal and ethical obligations in an education support environment
CHCEDS045 | Support student mathematics learning
CHCEDS046 | Support student literacy learning
CHCEDS047 | Assist in facilitation of student learning
CHCEDS048 | Work with students in need of additional learning support
CHCEDS051 | Facilitate learning for students with disabilities
CHCEDS056 | Provide support to students with autism spectrum disorder
CHCEDS058 | Support the implementation of behaviour plans
CHCEDS059 | Contribute to the health, safety and wellbeing of students
CHCPRP003 | Reflect on and improve own professional practice
CHCPRT025 | Identify and respond to children and young people at risk
HLTAID012 | Provide First Aid in an education and care setting | Elective
HLTWHS001 | Participate in workplace health and safety | Elective
CHCEDS050 | Support Aboriginal and/or Torres Strait Islander education | Elective`),
  },
  {
    code: 'CHC30125', title: 'Certificate III in Early Childhood Education and Care', area: 'ecec', audience: 'domestic',
    duration: 'Minimum 6 months', delivery: 'Self-paced with support sessions', intake: 'Rolling', fees: '$1,699',
    theoryLocation: 'Online & West Melbourne', practicalLocation: '160 hours work placement', featured: true,
    summary: 'Start your career as an educator in childcare, kindergarten or out-of-school-hours care.',
    overview: '<p>The entry-level qualification for working with children under the National Quality Framework. Learn to support children\'s play, learning, health and safety, and finish with 160 hours of supervised placement in a service.</p>',
    options: [{ name: 'Self-Paced', duration: 'Minimum 6 months', delivery: 'Self-paced with support sessions', placement: '160 hours', total: '$1,699', breakdown: 'Enrolment $500 + Tuition $1,199' }],
    outcomes: ['Support children\'s wellbeing, learning and development', 'Provide safe and healthy environments', 'Build respectful relationships with children and families'],
    careers: ['Early Childhood Educator', 'Childcare Assistant', 'OSHC Educator', 'Family Day Care Educator'],
    entry: ['18 years or older', 'LLND entry test and pre-training review at enrolment'],
    notes: 'Weekly and monthly payment plans available.', unitsSummary: '17 units', units: [],
  },
  {
    code: 'CHC50125', title: 'Diploma of Early Childhood Education and Care', area: 'ecec', audience: 'domestic',
    duration: 'Minimum 6 months', delivery: 'Self-paced with support sessions', intake: 'Rolling', fees: '$1,999',
    theoryLocation: 'Online & West Melbourne', practicalLocation: '280 hours work placement', featured: false,
    summary: 'Lead programs and teams as a Diploma-qualified early childhood educator.',
    overview: '<p>Take on room leader or educational leader responsibilities. The Diploma covers curriculum planning, inclusive practice, compliance and leading a team, supported by 280 hours of placement.</p>',
    options: [{ name: 'Self-Paced', duration: 'Minimum 6 months', delivery: 'Self-paced with support sessions', placement: '280 hours', total: '$1,999', breakdown: 'Enrolment $500 + Tuition $1,499' }],
    outcomes: ['Design and implement curriculum', 'Lead and mentor educators', 'Maintain compliance with the National Quality Framework'],
    careers: ['Room Leader', 'Diploma-qualified Educator', 'Educational Leader', 'Assistant Centre Director'],
    entry: ['18 years or older', 'LLND entry test and pre-training review at enrolment'],
    notes: 'Weekly and monthly payment plans available.', unitsSummary: '', units: [],
  },
  {
    code: 'CPC40120', title: 'Certificate IV in Building and Construction', area: 'building', audience: 'domestic',
    duration: '12 months', delivery: 'Online', intake: 'Rolling', fees: 'Enrolment $500 — Skills First subsidy may apply',
    theoryLocation: 'Online', practicalLocation: '', featured: true,
    summary: 'Gain the knowledge to supervise building projects and work towards registration as a builder.',
    overview: '<p>Study structural principles, building codes and standards, contracts, quality and site safety — all online, so you can keep working while you study. Eligible Victorians may access government-subsidised places under Skills First.</p>',
    outcomes: ['Apply building codes and standards', 'Plan and supervise safe construction work', 'Prepare and administer contracts', 'Apply quality principles to building projects'],
    careers: ['Builder', 'Site Supervisor', 'Construction Estimator', 'Building Company Manager'],
    entry: ['Contact our enrolments team for current entry and Skills First eligibility requirements'],
    notes: '', unitsSummary: '19 units', units: [],
  },
  {
    code: 'CPC50220', title: 'Diploma of Building and Construction (Building)', area: 'building', audience: 'domestic',
    duration: '17 months', delivery: 'Online', intake: 'Rolling', fees: 'Enrolment $500 — Skills First subsidy may apply',
    theoryLocation: 'Online', practicalLocation: '', featured: false,
    summary: 'Manage medium-rise construction projects, budgets and teams.',
    overview: '<p>The Diploma prepares you to manage building projects from tender to handover, including estimating, scheduling, contract administration and risk management.</p>',
    outcomes: ['Manage construction project budgets and schedules', 'Administer building contracts', 'Lead site teams and manage risk'],
    careers: ['Builder', 'Construction Manager', 'Project Manager', 'Site Manager'],
    entry: ['Contact our enrolments team for current entry and Skills First eligibility requirements'],
    notes: '', unitsSummary: '', units: [],
  },
  {
    code: 'CPP41419', title: 'Certificate IV in Real Estate Practice', area: 'realestate', audience: 'domestic',
    duration: '6–8 months', delivery: 'Flexible', intake: 'Rolling', fees: 'Enrolment $500 — contact us for tuition',
    theoryLocation: 'West Melbourne & online', practicalLocation: '', featured: false,
    summary: 'The qualification for working as a real estate agent in sales, leasing or property management.',
    overview: '<p>Learn the legal, ethical and compliance requirements of agency work along with practical skills in listing, selling, leasing and managing property. Total learning hours: 625.</p>',
    outcomes: ['Apply property law and agency compliance requirements', 'Appraise, list and market property', 'Manage tenancies and landlord relationships'],
    careers: ['Real Estate Agent', 'Property Manager', 'Leasing Consultant', 'Agent\'s Representative'],
    entry: ['Contact our enrolments team for current entry requirements'],
    notes: '', unitsSummary: '', units: [],
  },
  {
    code: 'CPP51122', title: 'Diploma of Property (Agency Management)', area: 'realestate', audience: 'domestic',
    duration: '8–10 months', delivery: 'Flexible', intake: 'Rolling', fees: 'Tuition $4,500',
    theoryLocation: 'West Melbourne & online', practicalLocation: '', featured: false,
    summary: 'Run a real estate agency: compliance, trust accounting, people and business strategy.',
    overview: '<p>Designed for experienced agents moving into licensee or agency management roles. Total learning hours: 650.</p>',
    outcomes: ['Manage agency compliance and risk', 'Lead and develop sales and property management teams', 'Plan and grow an agency business'],
    careers: ['Agency Principal / Licensee', 'Sales Manager', 'Property Management Business Manager'],
    entry: ['Contact our enrolments team for current entry requirements'],
    notes: '', unitsSummary: '', units: [],
  },
];

const areas = [
  { key: 'hospitality', name: 'Hospitality & Commercial Cookery', icon: 'chef', blurb: 'From commis chef to hospitality leader.' },
  { key: 'education', name: 'Education Support', icon: 'school', blurb: 'Help every student thrive in the classroom.' },
  { key: 'ecec', name: 'Early Childhood Education', icon: 'child', blurb: 'Shape the first five years of learning.' },
  { key: 'building', name: 'Building & Construction', icon: 'build', blurb: 'Supervise and manage building projects.' },
  { key: 'realestate', name: 'Real Estate & Property', icon: 'home', blurb: 'Sell, lease and manage property.' },
];

const pages = [
  {
    slug: 'about-us', title: 'About Skilled Up', group: 'about', published: true,
    intro: 'More than two decades of practical, industry-led training in Melbourne.',
    body: `<p>Skilled Up is a Melbourne-based Registered Training Organisation (RTO 40471) and CRICOS-registered provider (03666M). We deliver nationally recognised qualifications and workforce training for domestic learners, international students and employers.</p>
<h2>What we do</h2>
<p>With over 22 years of industry experience, our team designs programs that are practical, engaging and aligned with what employers actually need. Alongside our accredited courses we partner with organisations on tailored corporate and product training.</p>
<ul><li>Program design and delivery</li><li>E-learning and blended learning solutions</li><li>Training rollout support</li><li>Participant reporting and instructional design</li></ul>
<h2>Our values</h2>
<p>We aim to keep our culture warm, welcoming and supportive — for students, staff and partners alike.</p>`,
  },
  { slug: 'message-from-ceo', title: 'Message from the CEO', group: 'about', published: false, intro: '', body: '<p>Add the CEO message here from the admin panel.</p>' },
  { slug: 'studying-with-skup', title: 'Studying with Skilled Up', group: 'about', published: false, intro: '', body: '<p>Add content about the student experience here from the admin panel.</p>' },
  { slug: 'audit-report', title: 'Audit Report', group: 'about', published: false, intro: '', body: '<p>Upload the latest audit report under Documents and link it here.</p>' },
  { slug: 'agents', title: 'Sub-Contractors & Brokers', group: 'about', published: false, intro: '', body: '<p>List current sub-contractors and brokers here.</p>' },
  { slug: 'international-agents', title: 'International Agents', group: 'about', published: false, intro: '', body: '<p>List approved international education agents here.</p>' },
  {
    slug: 'tuition-fees', title: 'Tuition Fees (Domestic)', group: 'student', published: true,
    intro: 'Payment options, government subsidies and concessions for domestic students.',
    body: `<h2>Two ways to pay</h2>
<p><strong>Government-subsidised training</strong> (Building &amp; Construction courses only): eligible students may have some or all of their tuition covered by the Victorian and Commonwealth Governments through the Skills First program.</p>
<p><strong>Fee-for-service</strong>: if you or the course are not eligible for a subsidy, you pay the full tuition fee. Monthly payment plans are available.</p>
<h2>Skills First eligibility</h2>
<ul><li>Australian citizen, permanent visa holder or New Zealand citizen</li><li>Enrol and commence with Skilled Up between 1 January 2026 and 31 December 2026</li></ul>
<p>Skills First limits apply (for example, a maximum of two subsidised course commencements per year), and using a subsidised place may affect future eligibility.</p>
<h2>Concessions</h2>
<p>Eligible subsidised students holding a Health Care Card, Pensioner Concession Card or Veteran's Gold Card may receive concession fees. Aboriginal and Torres Strait Islander students are charged concession fees where applicable.</p>
<p>Questions? Call (03) 8608 9901 or email enrolments@skilledup.edu.au.</p>`,
  },
  {
    slug: 'international-student-information', title: 'International Student Information', group: 'student', published: true,
    intro: 'Key information for students studying in Australia on a student visa.',
    body: `<p>Skilled Up is registered on CRICOS (provider code 03666M) to deliver courses to international students. Our hospitality programs combine theory at our Collins Street city campus with practical training in our Footscray commercial kitchen.</p>
<h2>Before you apply</h2>
<ul><li>Check the entry and English language requirements on each course page</li><li>Review the international student handbook and fee schedule</li><li>Speak with our admissions team or an approved education agent</li></ul>
<p>Contact admissions@skilledup.edu.au for help with your application.</p>`,
  },
];

const documents = [
  { title: 'Student Handbook (Domestic)', category: 'Handbooks', url: 'https://skilledup.edu.au/student-handbook-domestic/' },
  { title: 'Student Handbook (International)', category: 'Handbooks', url: 'https://skilledup.edu.au/studestudent-handbook-international/' },
  { title: 'Fee Schedule 2026 (International)', category: 'Fees', url: 'https://skilledup.edu.au/indicative-fee/' },
  { title: 'Policies & Procedures', category: 'Policies', url: 'https://skilledup.edu.au/policies/' },
  { title: 'Student Forms', category: 'Forms', url: 'https://skilledup.edu.au/forms-2/' },
  { title: 'Online Services Standard', category: 'Policies', url: 'https://skilledup.edu.au/wp-content-uploads-2022-01-skilled-up_online-services-standard-2022-1-pdf/' },
  { title: 'Useful Links', category: 'Useful Links', url: 'https://skilledup.edu.au/useful-links/' },
];

const contacts = [
  ['Student Liaison Officer / Campus Manager', 'info@skilledup.edu.au'],
  ['Academic Support', 'assessmentcentre@skilledup.edu.au'],
  ['Admissions Manager', 'admissions@skilledup.edu.au'],
  ['Enrolment Officer', 'enrolments@skilledup.edu.au'],
  ['LLN Support', 'assessmentcentre@skilledup.edu.au'],
  ['Welfare Counsellor (appointment only)', 'support@skilledup.edu.au'],
  ['IT Support', 'itsupport@skilledup.edu.au'],
  ['Accounts', 'accounts@skilledup.edu.au'],
].map(([role, email]) => ({ role, email }));

const campuses = [
  { name: 'Head Office', address: 'Ground Level, 541 King Street, West Melbourne VIC 3003', phone: '+61 3 8608 9901' },
  { name: 'City Campus', address: 'Level 4, 259 Collins Street, Melbourne VIC 3000', phone: '+61 3 8608 9901' },
  { name: 'Commercial Kitchen (CRICOS students)', address: '47 Paisley Street, Footscray VIC 3011', phone: '+61 3 8608 9901' },
];

const settings = {
  siteName: 'Skilled Up Institute',
  shortName: 'Skilled Up',
  logo: '',
  announcement: 'Monthly intakes for 2026 hospitality courses — enquire today.',
  heroEyebrow: 'Nationally recognised training · Melbourne',
  heroTitle: 'Build the skills that build your career.',
  heroSubtitle: 'Accredited qualifications in hospitality, education support, early childhood, building and real estate — with flexible study, real placements and trainers who know your industry.',
  heroImage: '',
  phone: '+61 3 8608 9901',
  email: 'info@skilledup.edu.au',
  address: 'Ground Level, 541 King Street, West Melbourne VIC 3003',
  mapQuery: '541 King Street West Melbourne VIC 3003',
  rtoNumber: '40471',
  cricosCode: '03666M',
  yearsExperience: '22+',
  moodleUrl: 'https://moodle.skilledup.edu.au/login/index.php',
  portalUrl: 'https://app.axcelerate.com/',
  facebook: '', instagram: '', linkedin: '',
  acknowledgement: 'We acknowledge the Traditional Custodians of the lands on which we work and learn, and recognise their continuing connection to land, waters, culture and community. We pay our respects to Elders past and present.',
  inclusion: 'We welcome people of all backgrounds, genders, sexualities, abilities and cultures.',
  contacts, campuses,
};

// Builds a fresh content object. Used for the local JSON file and for Supabase.
function build(password) {
  const now = new Date().toISOString();
  const rid = () => crypto.randomBytes(6).toString('hex');
  const slug = (c) => `${c.code}-${c.title}`.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const { hashPassword } = require('../lib/auth');
  return {
    settings,
    areas,
    courses: courses.map((c) => ({ id: rid(), slug: slug(c), published: true, image: '', options: [], cricos: '', createdAt: now, ...c })),
    pages: pages.map((p) => ({ id: rid(), createdAt: now, ...p })),
    documents: documents.map((d) => ({ id: rid(), createdAt: now, ...d })),
    testimonials: [],
    enquiries: [],
    users: [{ id: rid(), username: 'admin', name: 'Administrator', passwordHash: hashPassword(password), mustChangePassword: true, createdAt: now }],
  };
}

// Local mode: write data/db.json (and the generated admin password if none was given).
function seed({ force = false } = {}) {
  const fs = require('fs');
  const { DATA_DIR } = require('../lib/paths');
  const DB_PATH = path.join(DATA_DIR, 'db.json');
  const CRED_PATH = path.join(DATA_DIR, 'initial-admin.txt');
  if (fs.existsSync(DB_PATH) && !force) return;
  const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
  fs.writeFileSync(DB_PATH, JSON.stringify(build(password), null, 2));
  if (!process.env.ADMIN_PASSWORD) {
    fs.writeFileSync(CRED_PATH, `Initial admin login (change it after first sign-in, then delete this file)
username: admin
password: ${password}
`);
    console.log(`[seed] Created data/db.json. Initial admin credentials written to ${CRED_PATH}`);
  } else {
    console.log('[seed] Created data/db.json with admin password from ADMIN_PASSWORD.');
  }
}

module.exports = { seed, build };
if (require.main === module) seed({ force: process.argv.includes('--force') });
