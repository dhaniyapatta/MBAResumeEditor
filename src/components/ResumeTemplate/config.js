import { generateId } from '../shared/utils';

// ---------------------------------------------------------------------------
// Section type registry — defines labels shown in the "Add Section" dropdown
// ---------------------------------------------------------------------------
export const SECTION_TYPES = [
  { type: 'education',              label: 'Education' },
  { type: 'academic_achievements',  label: 'Academic Achievements' },
  { type: 'work_experience',        label: 'Work Experience' },
  { type: 'positions',              label: 'Positions of Responsibility' },
  { type: 'extracurricular',        label: 'Extracurricular Activities' },
  { type: 'custom',                 label: 'Custom Section' },
];

// ---------------------------------------------------------------------------
// Default field labels per section type (editable by the user in the sidebar)
// ---------------------------------------------------------------------------
export function defaultLabels(type) {
  switch (type) {
    case 'education':
      return { year: 'Year', degree: 'Degree / Qualification', institute: 'Institute', score: 'Score / %' };
    case 'academic_achievements':
    case 'extracurricular':
      return { category: 'Category', description: 'Description', year: 'Year' };
    case 'work_experience':
      return { group: 'Side Label', role: 'Title', company: 'Organisation / Company', location: 'Location', period: 'Duration / Period' };
    case 'positions':
      return { role: 'Role', org: 'Organisation', year: 'Year', bullets: 'Points' };
    case 'custom':
      return {};
    default:
      return {};
  }
}

// ---------------------------------------------------------------------------
// Empty "row" entry — universal across all section types
// cells: array of 1-4 strings; rendered as a header-style table row
// ---------------------------------------------------------------------------
export function emptyRowEntry() {
  return {
    id: generateId('r'),
    entryType: 'row',          // marks this as a generic row (not section-specific)
    cells: ['', '', ''],       // default 3 cells, matches Work Experience style
  };
}

// ---------------------------------------------------------------------------
// Default empty entry per section type
// ---------------------------------------------------------------------------
export function emptyEntry(type) {
  switch (type) {
    case 'education':
      return { id: generateId('e'), year: '', degree: '', institute: '', score: '' };
    case 'academic_achievements':
      return { id: generateId('a'), category: '', description: '', year: '' };
    case 'work_experience':
      return { id: generateId('w'), group: '', role: '', company: '', location: '', period: '', bullets: [''] };
    case 'positions':
      return { id: generateId('p'), role: '', org: '', year: '', bullets: [''] };
    case 'extracurricular':
      return { id: generateId('x'), category: '', description: '', year: '' };
    case 'custom':
    default:
      return { id: generateId('c'), cells: ['', ''], widths: [22, 78] };
  }
}

// ---------------------------------------------------------------------------
// Empty resume data (blank slate)
// ---------------------------------------------------------------------------
export function emptyData() {
  return {
    personalInfo: {
      name: '',
      subheading: '',
      email: '',
      phone: '',
      links: '',
    },
    sections: [],
  };
}

// ---------------------------------------------------------------------------
// Sample data — mirrors the MBA CV Template Generic.docx content
// ---------------------------------------------------------------------------
export const sampleData = {
  personalInfo: {
    name: 'JOHN DOE',
    subheading: 'Male, 24',
    email: 'placecom@iiml.ac.in',
    phone: '+91 522 273 4013',
    links: '<a href="https://github.com/johndoe">GitHub</a>  |  <a href="https://linkedin.com/in/johndoe">LinkedIn</a>',
  },
  sections: [
    {
      id: 'edu-sample',
      type: 'education',
      title: 'EDUCATION',
      entries: [
        { id: 'e1', year: '2017–2019', degree: 'PGDM', institute: 'IIM Lucknow', score: '–' },
        { id: 'e2', year: '2011–2015', degree: 'B.Tech in Mechanical Engineering', institute: 'VNIT, Nagpur', score: '80.50' },
        { id: 'e3', year: '2011', degree: 'Maharashtra HSC Board', institute: 'HR College, Mumbai', score: '91.33' },
        { id: 'e4', year: '2009', degree: 'ICSE', institute: 'Bombay Scottish School, Mumbai', score: '94.86' },
      ],
    },
    {
      id: 'ach-sample',
      type: 'academic_achievements',
      title: 'ACADEMIC ACHIEVEMENTS',
      entries: [
        { id: 'a1', category: 'Certifications', description: 'Completed 8 online courses on Coursera covering Machine Learning, Data Science, and Financial Modelling', year: '2015' },
        { id: 'a2', category: 'Academic Exams', description: 'Awarded Gold Medal at the National Physics Olympiad', year: '2011' },
        { id: 'a3', category: 'Competitive Exams', description: 'Scored 99.8 percentile in CAT 2016 out of 2.3 lakh candidates', year: '2016' },
      ],
    },
    {
      id: 'work-sample',
      type: 'work_experience',
      title: 'WORK EXPERIENCE',
      entries: [
        {
          id: 'w1',
          group: 'Full Time',
          role: 'Business Analyst',
          company: 'Delta Partners',
          location: 'Dubai',
          period: "Aug '15 – Apr '17",
          bullets: [
            'Led a team of 4 analysts to deliver a market entry strategy for a telecom client in Sub-Saharan Africa',
            'Developed financial models to assess viability of a $200M greenfield investment for a leading GCC operator',
            'Earned fast-track promotion to the next salary band within 16 months of joining',
          ],
        },
        {
          id: 'w2',
          group: 'Intern',
          role: 'Summer Intern',
          company: 'Shapoorji Pallonji & Co. Pvt. Ltd.',
          location: '',
          period: '2014',
          bullets: [
            'Streamlined procurement workflows reducing vendor lead time by 18%',
            'Created a dashboard in Excel to track material consumption across 3 project sites',
            'Proposed a revised QA checklist adopted by the site manager for all future projects',
          ],
        },
        {
          id: 'w3',
          group: 'Intern',
          role: 'Project Trainee',
          company: 'Wipro Technologies',
          location: 'Bangalore',
          period: '2013',
          bullets: [
            'Automated daily status reports using VBA macros, saving 2 hrs/day for the team',
            'Assisted in testing a client-side module for a banking application (UAT phase)',
          ],
        },
      ],
    },
    {
      id: 'pos-sample',
      type: 'positions',
      title: 'POSITIONS OF RESPONSIBILITY',
      entries: [
        {
          id: 'p1',
          role: 'Editor',
          org: 'Metamorphosis (College Magazine)',
          year: '2013',
          bullets: [
            'Managed a team of 12 writers and designers to publish the annual college magazine',
            'Increased readership by 30% through a revamped digital edition distributed via email',
          ],
        },
        {
          id: 'p2',
          role: 'Core Member',
          org: 'Placement Cell, VNIT',
          year: '2014',
          bullets: [
            'Coordinated with 45+ companies to facilitate campus placements for 400+ students',
            'Introduced a peer-mock-interview programme that improved conversion rates by 22%',
          ],
        },
      ],
    },
    {
      id: 'extra-sample',
      type: 'extracurricular',
      title: 'EXTRACURRICULAR ACTIVITIES',
      entries: [
        { id: 'x1', category: 'Film & Drama', description: 'Directed a short film screened at the VNIT Annual Fest; won Best Direction award', year: '2014' },
        { id: 'x2', category: 'Quizzing', description: 'Runner-up at inter-college Business Quiz organized by Symbiosis Institute of Management', year: '2013' },
        { id: 'x3', category: 'Robotics', description: 'Built a line-following robot that placed 3rd at Techfest, IIT Bombay', year: '2013' },
      ],
    },
  ],
};
