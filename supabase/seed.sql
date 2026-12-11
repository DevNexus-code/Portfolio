-- ==============================================================================
-- Seed Data for GOKULPRASANTH S — Developer Portfolio
-- Contains strictly verified portfolio facts without fabricated metrics or URLs.
-- Safe to run repeatedly using ON CONFLICT upserts.
-- ==============================================================================

-- 1. Profile
insert into public.profiles (
  slug,
  brand_name,
  full_name,
  designation,
  hero_headline,
  hero_description,
  bio,
  location,
  email,
  phone,
  availability_status,
  availability_label,
  hero_portrait_url,
  hero_portrait_alt,
  resume_url,
  resume_filename,
  github_username,
  github_profile_url,
  github_verified,
  linkedin_url,
  is_published
)
values (
  'primary',
  'GOKULPRASANTH S',
  'GOKULPRASANTH S',
  'FULL STACK DEVELOPER',
  'FULL STACK DEVELOPMENT',
  'Python | MERN | Web Development',
  'B.Sc. Computer Science graduate (Government Arts And Science College, Tirupattur — Thiruvalluvar University, April 2026) training as a Python Full Stack Developer and MERN Stack Developer at Besant Technologies. Hands-on experience across full-stack web applications, REST APIs, relational and NoSQL databases, cybersecurity fundamentals, and responsive user interfaces through internships and independent projects.',
  'Tirupattur, Tamil Nadu, India',
  'prasanthgokul736@gmail.com',
  '+91 7094610210',
  'open_to_opportunities',
  'Open to Full Stack Developer Roles',
  null,
  'Portrait of GOKULPRASANTH S — Full Stack Developer',
  '/api/resume',
  'GOKUL_PRASANTH_S_Resume.docx',
  'DevNexus-code',
  'https://github.com/DevNexus-code',
  true,
  'https://linkedin.com/in/gokulprasanth-s-b29b012a6/',
  true
)
on conflict (slug) do update set
  brand_name = excluded.brand_name,
  full_name = excluded.full_name,
  designation = excluded.designation,
  hero_headline = excluded.hero_headline,
  hero_description = excluded.hero_description,
  bio = excluded.bio,
  location = excluded.location,
  email = excluded.email,
  phone = excluded.phone,
  github_verified = excluded.github_verified,
  linkedin_url = excluded.linkedin_url;

-- 2. Site Settings
insert into public.site_settings (
  site_key,
  site_title,
  site_description,
  canonical_url,
  seo_keywords,
  hero_badge_text,
  show_availability_badge,
  show_github_section,
  github_sync_enabled,
  github_cache_ttl_minutes,
  footer_note,
  is_published
)
values (
  'global',
  'GOKULPRASANTH S | FULL STACK DEVELOPER',
  'Portfolio of GOKULPRASANTH S — Python Full Stack Developer, MERN Stack Developer, and Full Stack Web Developer based in Tirupattur, Tamil Nadu, India.',
  'http://localhost:3000',
  array[
    'GOKULPRASANTH S',
    'Python Full Stack Developer',
    'MERN Stack Developer',
    'Full Stack Web Developer',
    'Cybersecurity',
    'Next.js',
    'React',
    'TypeScript',
    'Tirupattur'
  ],
  'FULL STACK DEVELOPER',
  true,
  true,
  true,
  30,
  'GOKULPRASANTH S — FULL STACK DEVELOPER.',
  true
)
on conflict (site_key) do nothing;

-- 3. Social Links
insert into public.social_links (platform, label, url, is_verified, is_published, display_order)
values
  ('linkedin', 'LinkedIn', 'https://linkedin.com/in/gokulprasanth-s-b29b012a6/', true, true, 1),
  ('github', 'GitHub', 'https://github.com/DevNexus-code', true, true, 2),
  ('email', 'Email', 'mailto:prasanthgokul736@gmail.com', true, true, 3)
on conflict (platform) do nothing;

-- 4. Skills (Categorized, zero fabricated proficiency percentages)
insert into public.skills (name, category, display_order, is_published)
values
  -- Programming
  ('Python', 'Programming', 1, true),
  ('JavaScript', 'Programming', 2, true),
  ('TypeScript', 'Programming', 3, true),
  -- Frontend
  ('HTML5', 'Frontend', 1, true),
  ('CSS3', 'Frontend', 2, true),
  ('React', 'Frontend', 3, true),
  ('Next.js', 'Frontend', 4, true),
  ('Angular', 'Frontend', 5, true),
  ('Tailwind CSS', 'Frontend', 6, true),
  -- Backend
  ('Node.js', 'Backend', 1, true),
  ('Express.js', 'Backend', 2, true),
  ('REST APIs', 'Backend', 3, true),
  -- Databases
  ('MongoDB', 'Databases', 1, true),
  ('MySQL', 'Databases', 2, true),
  ('PostgreSQL', 'Databases', 3, true),
  ('Supabase', 'Databases', 4, true),
  ('Firebase Firestore', 'Databases', 5, true),
  ('Oracle Database', 'Databases', 6, true),
  ('Firebase', 'Databases', 7, true),
  -- Cloud and Platforms
  ('Vercel', 'Cloud and Platforms', 1, true),
  ('Firebase', 'Cloud and Platforms', 2, true),
  ('Supabase', 'Cloud and Platforms', 3, true),
  ('Firebase Hosting', 'Cloud and Platforms', 4, true),
  ('Oracle Cloud Infrastructure', 'Cloud and Platforms', 5, true),
  ('GitHub', 'Cloud and Platforms', 6, true),
  ('GitHub Pages', 'Cloud and Platforms', 7, true),
  -- Development
  ('Git', 'Development', 1, true),
  ('GitHub', 'Development', 2, true),
  ('Vercel', 'Development', 3, true),
  ('Prisma ORM', 'Development', 4, true),
  -- Cybersecurity
  ('Password Entropy & Pattern Analysis', 'Cybersecurity', 1, true),
  ('Role-Based Access Control (RBAC)', 'Cybersecurity', 2, true),
  ('Input Validation & Audit Logging', 'Cybersecurity', 3, true)
on conflict (category, name) do nothing;

-- 5. Projects
insert into public.projects (
  slug,
  title,
  category,
  categories,
  short_summary,
  overview,
  problem_statement,
  solution,
  features,
  tech_stack,
  role_contribution,
  ownership_note,
  dev_status,
  github_url,
  live_demo_url,
  is_featured,
  is_published,
  display_order
)
values
  (
    'edunex-student-staff-management',
    'EDUNEX — Student & Staff Management System',
    'Full Stack',
    array['Full Stack'],
    'Role-governed academic operations platform covering admissions, attendance, fee ledgers, automated grading, and timetable conflict checks.',
    'EDUNEX is a comprehensive academic management platform built with React, TypeScript, Node.js, Express, Prisma ORM, Supabase PostgreSQL, and Firebase Authentication to unify student, faculty, financial, and examination workflows under strict access governance.',
    'Educational institutions frequently rely on disconnected spreadsheets and legacy portals for admissions, attendance, fee tracking, scheduling, and grading, creating permission gaps, timetable collisions, and unlogged administrative edits.',
    'Designed a centralized full-stack architecture enforcing seven-tier role-based access control, automated examination grade calculation, proactive timetable conflict detection, and immutable audit logging for sensitive actions backed by Prisma ORM and PostgreSQL.',
    array[
      'Student administration',
      'Staff management',
      'Admissions',
      'Attendance',
      'Fee ledgers',
      'Examination grading',
      'Seven-tier role-based access control',
      'Audit-logged sensitive actions',
      'Automated grade calculation',
      'Timetable conflict detection'
    ],
    array['React', 'TypeScript', 'Node.js', 'Express', 'Prisma ORM', 'PostgreSQL (Supabase)', 'Firebase Authentication'],
    'Full Stack Architecture & Implementation',
    null,
    'Completed',
    null,
    null,
    true,
    true,
    1
  ),
  (
    'ai-budget-utilization-monitoring',
    'AI-Based Budget Utilization Monitoring System',
    'AI / Data',
    array['Full Stack', 'AI / Data'],
    'Multi-role real-time budget oversight and rule-based anomaly alerting platform engineered during the Unified Mentor virtual internship.',
    'Developed as an internship project for Unified Mentor, this platform provides dedicated role dashboards for Admins, Finance Officers, and Department Heads to monitor budget allocations, visualize KPI trends, detect spending anomalies, and export compliance reports.',
    'Organizations managing multi-department budgets struggle to catch under-utilization, gradual overspending, or sudden spending spikes early enough to intervene before fiscal deadlines.',
    'Engineered an Angular 19 and Firebase Cloud Functions platform pairing real-time Chart.js KPI dashboards with rule-based anomaly detection alerts, comprehensive audit logging, and one-click PDF/CSV compliance exports.',
    array[
      'Admin dashboard',
      'Finance Officer dashboard',
      'Department Head dashboard',
      'Budget tracking',
      'Real-time KPI dashboards',
      'Rule-based anomaly detection',
      'Under-utilization alerts',
      'Overspending alerts',
      'Spending-spike alerts',
      'PDF/CSV compliance exports',
      'Audit logging'
    ],
    array['Angular 19', 'Firebase Authentication', 'Firestore', 'Cloud Functions', 'Firebase Storage', 'Chart.js'],
    'Fullstack Web Development Intern — Unified Mentor Pvt. Ltd.',
    'Internship project: Unified Mentor.',
    'Completed',
    null,
    null,
    true,
    true,
    2
  ),
  (
    'smart-password-security-lab',
    'Smart Password Security Lab',
    'Python',
    array['Python', 'Full Stack'],
    'Privacy-first dual-engine password analysis toolkit detecting entropy weaknesses, keyboard walks, patterns, and dictionary matches without storing raw secrets.',
    'Smart Password Security Lab is a security evaluation tool powered by Python, JavaScript, HTML, and CSS that evaluates password resilience through dual-engine analysis while guaranteeing that raw passwords are never stored or exported.',
    'Users and security teams need transparent, actionable diagnostics on password weaknesses without risking credential exposure through logs or exported reports.',
    'Implemented dual-engine length, entropy, repeated-character, pattern, keyboard-walk, and dictionary checks alongside sanitized JSON and PDF export pipelines that strictly redact raw password inputs.',
    array[
      'Dual-engine password analysis',
      'Length and entropy scoring',
      'Pattern detection',
      'Keyboard-walk detection',
      'Repeated-character detection',
      'Dictionary-based weak password detection',
      'Sanitized JSON/PDF exports',
      'Never store or export raw passwords'
    ],
    array['Python', 'JavaScript', 'HTML', 'CSS'],
    'Developer',
    'Strict privacy safeguard: never stores or exports raw passwords.',
    'Completed',
    null,
    null,
    true,
    true,
    3
  ),
  (
    'google-menswear-ecommerce-pos',
    'Google Menswear — E-Commerce & POS Platform',
    'E-Commerce',
    array['E-Commerce', 'Full Stack'],
    'Unified omnichannel retail platform combining online storefront ordering, Razorpay checkout, pickup OTP verification, in-store POS billing, and loyalty tracking.',
    'Built with Next.js, React, TypeScript, Tailwind CSS, and Prisma, Google Menswear unifies online apparel shopping and point-of-sale store billing into a single operational platform with admin oversight and automated invoicing.',
    'Retail apparel stores managing separate online orders and counter billing often face inventory discrepancies, manual invoice creation, and friction during in-store order pickup.',
    'Created an integrated storefront, POS billing terminal, and admin portal supporting Razorpay checkout, pickup OTP verification, PDF invoice generation, loyalty and referral points, and sales/inventory reporting.',
    array[
      'E-commerce storefront',
      'POS billing',
      'Admin portal',
      'Razorpay checkout',
      'Pickup OTP verification',
      'PDF invoice generation',
      'Loyalty and referral points',
      'Sales and inventory reports'
    ],
    array['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Prisma'],
    'Full Stack Developer',
    'Project classification kept neutral pending confirmation of client vs. personal-project status.',
    'Completed',
    null,
    null,
    true,
    true,
    4
  ),
  (
    'ai-tamil-speech-recognition',
    'AI-Powered Tamil Speech Recognition System',
    'Python',
    array['Python', 'AI / Data'],
    'Desktop Tamil voice assistant mapping spoken Tamil queries directly to relevant Tamil Nadu government services.',
    'Built with Python, Tkinter, and the Google Speech Recognition API, this desktop application bridges accessibility gaps by converting spoken Tamil into structured queries mapped to Tamil Nadu government services.',
    'Citizens comfortable communicating in spoken Tamil often encounter navigation barriers on text-heavy English or multi-menu government service portals.',
    'Developed a focused Tkinter desktop interface integrating Tamil speech-to-text transcription, spoken Tamil query processing, and direct service mapping for Tamil Nadu government resources.',
    array[
      'Tamil speech-to-text',
      'Spoken Tamil query processing',
      'Tamil Nadu government service mapping',
      'Desktop interface'
    ],
    array['Python', 'Tkinter', 'Google Speech Recognition API'],
    'Developer',
    null,
    'Completed',
    null,
    null,
    false,
    true,
    5
  ),
  (
    'jarvis-ecommerce',
    'JARVIS E-Commerce',
    'E-Commerce',
    array['E-Commerce', 'Full Stack'],
    'Multi-category Indian e-commerce storefront developed by a five-member team with GOKULPRASANTH S serving as Chief Technology Officer.',
    'JARVIS E-Commerce is a multi-category Indian online storefront built with HTML5, CSS3, JavaScript, and Firebase as a collaborative five-member engineering team project.',
    'Building a responsive, multi-category storefront as a multi-developer team requires consistent technical direction and coordinated frontend-to-Firebase integration.',
    'Delivered a multi-category Indian e-commerce web storefront powered by Firebase services and modular web standards under collaborative team execution.',
    array[
      'Multi-category Indian e-commerce storefront',
      'Five-member team collaboration',
      'Firebase-backed web storefront'
    ],
    array['HTML5', 'CSS3', 'JavaScript', 'Firebase'],
    'Chief Technology Officer (Five-member team project)',
    'Five-member team project where portfolio owner served as Chief Technology Officer.',
    'Completed',
    null,
    null,
    false,
    true,
    6
  )
on conflict (slug) do nothing;

-- 6. Experience, Internships & Additional Training
insert into public.experiences (
  organization,
  role_title,
  entry_type,
  location_mode,
  period_label,
  description,
  project_reference,
  display_order,
  is_published
)
values
  (
    'Auspify Technologies',
    'Full Stack Development Intern',
    'internship',
    null,
    'October–November 2026',
    null,
    null,
    1,
    true
  ),
  (
    'Unified Mentor Pvt. Ltd.',
    'Fullstack Web Development Intern (Virtual)',
    'internship',
    'Virtual',
    'August–September 2026',
    'Internship project: AI-Based Budget Utilization Monitoring System.',
    'AI-Based Budget Utilization Monitoring System',
    2,
    true
  ),
  (
    'EDU Tantr',
    'Full Stack Web Development Intern',
    'internship',
    'Bengaluru',
    '16 May 2025 – 16 June 2025',
    null,
    null,
    3,
    true
  ),
  (
    'Wartens Ltd / EDWartens',
    'PLC Programming Intern (Virtual)',
    'internship',
    'Virtual (Self-Paced)',
    'October 2026 – November 2026',
    'Self-paced virtual training internship in PLC Programming.',
    null,
    4,
    true
  )
on conflict (organization, role_title, period_label) do nothing;

-- 7. Education
insert into public.education (
  institution,
  degree_or_program,
  university_or_board,
  completion_label,
  grade_or_cgpa,
  verification_status,
  notes,
  display_order,
  is_published
)
values
  (
    'Government Arts And Science College, Tirupattur',
    'B.Sc. Computer Science',
    'Thiruvalluvar University',
    '2023 – 2026 · Completion: April 2026',
    'CGPA: 7.28/10',
    'self_reported',
    null,
    1,
    true
  ),
  (
    'CSC Computer Software College, Thiruppattur (NASA Centre)',
    'Diploma in C Programming',
    'CSC Computer Software College',
    'November 2021',
    'Grade A (Excellent)',
    'self_reported',
    null,
    2,
    true
  ),
  (
    'CSC Computer Software College, Thiruppattur (NASA Centre)',
    'Diploma in MS Office',
    'CSC Computer Software College',
    'June 2018',
    'Grade A (Excellent)',
    'self_reported',
    null,
    3,
    true
  ),
  (
    'Government Schooling, Tamil Nadu',
    'SSLC and HSC',
    'Tamil Nadu State Board',
    '2021 / 2023',
    null,
    'self_reported',
    null,
    4,
    true
  ),
  (
    'Besant Technologies',
    'Python Full Stack Developer and MERN Stack Developer',
    'Professional Full Stack Development Training',
    'Ongoing',
    'Python | MERN | Web Development',
    'self_reported',
    null,
    5,
    true
  )
on conflict (institution, degree_or_program) do nothing;

-- 8. Certifications
insert into public.certifications (
  title,
  provider,
  issue_date,
  valid_until,
  verification_status,
  category,
  display_order,
  is_published
)
values
  -- Infosys Springboard
  ('Basics of Python', 'Infosys Springboard', 'August 2024', null, 'self_reported', 'Python & Software', 1, true),
  ('Object-Oriented Programming using Python', 'Infosys Springboard', 'August 2024', null, 'self_reported', 'Python & Software', 2, true),
  ('Introduction to Data Science', 'Infosys Springboard', 'August 2024', null, 'self_reported', 'Data & AI', 3, true),
  ('Introduction to Agile Methodology', 'Infosys Springboard', 'August 2024', null, 'self_reported', 'Engineering Practices', 4, true),
  ('Foundation of Coding with Python', 'Infosys Springboard', 'November 2025', null, 'self_reported', 'Python & Software', 5, true),
  ('Advanced Data Science with Python', 'Infosys Springboard', 'October 2025', null, 'self_reported', 'Data & AI', 6, true),
  -- Oracle
  ('Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate', 'Oracle', 'August 2025', null, 'self_reported', 'Cloud & AI', 7, true),
  ('Oracle Database Foundation', 'Oracle', 'November 2025', null, 'self_reported', 'Databases', 8, true),
  -- Naan Mudhalvan
  ('English Language Communication — Cambridge', 'Naan Mudhalvan', 'October 2025', null, 'self_reported', 'Communication', 9, true),
  -- MongoDB University
  ('Introduction to MongoDB for Students', 'MongoDB University', null, null, 'self_reported', 'Databases', 10, true),
  ('Connecting to MongoDB Atlas', 'MongoDB University', null, null, 'self_reported', 'Databases', 11, true),
  ('MongoDB and the Document Model', 'MongoDB University', null, null, 'self_reported', 'Databases', 12, true),
  ('CRUD Operations: Insert & Find', 'MongoDB University', null, null, 'self_reported', 'Databases', 13, true),
  ('CRUD Operations: Replace & Delete', 'MongoDB University', null, null, 'self_reported', 'Databases', 14, true),
  ('CRUD Operations: Modifying Query Results', 'MongoDB University', null, null, 'self_reported', 'Databases', 15, true),
  ('Aggregation', 'MongoDB University', null, null, 'self_reported', 'Databases', 16, true),
  ('Indexes', 'MongoDB University', null, null, 'self_reported', 'Databases', 17, true),
  ('Atlas Search', 'MongoDB University', null, null, 'self_reported', 'Databases', 18, true),
  ('Data Modeling', 'MongoDB University', null, null, 'self_reported', 'Databases', 19, true),
  ('Transactions', 'MongoDB University', null, null, 'self_reported', 'Databases', 20, true),
  -- HubSpot Academy
  ('Digital Marketing Certified', 'HubSpot Academy', null, 'Valid through September 2028', 'self_reported', 'Digital Strategy', 21, true)
on conflict (provider, title) do nothing;
