// ============================================================
// OKAMI Vulnerable CRM Backend - Mock Data Seed (1000+ records)
// ============================================================
// WARNING: This data is for cybersecurity training purposes only.
// Contains realistic CRM data with intentional vulnerabilities.
// ============================================================

const faker = require('faker');

// Seed counters
let leadId = 100;
let companyId = 50;
let contactId = 200;
let dealId = 80;
let ticketId = 150;
let activityId = 300;

// ============================================================
// MOCK DATA GENERATORS
// ============================================================

function generateLeads(count) {
  const leads = [];
  const statuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED_UNQUALIFIED'];
  const sources = ['Website', 'Referral', 'Partner', 'Phone', 'Event', 'Purchase'];
  
  for (let i = 0; i < count; i++) {
    leads.push({
      id: 'l' + (leadId++),
      firstName: faker.name.firstName(),
      lastName: faker.name.lastName(),
      email: faker.internet.email(),
      companyName: faker.company.companyName(),
      phone: faker.phone.phoneNumber(),
      source: faker.random.arrayElement(sources),
      status: faker.random.arrayElement(statuses),
      estimatedValue: faker.random.number({ min: 1000, max: 500000 }),
      createdAt: faker.date.past(2).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return leads;
}

function generateCompanies(count) {
  const companies = [];
  const industries = ['Technology', 'Manufacturing', 'Healthcare', 'Finance', 'Retail', 'Education', 'Government'];
  const tiers = ['TIER_1', 'TIER_2', 'TIER_3', 'TIER_4'];
  
  for (let i = 0; i < count; i++) {
    companies.push({
      id: 'c' + (companyId++),
      name: faker.company.companyName(),
      domain: faker.internet.domainName(),
      industry: faker.random.arrayElement(industries),
      annualRevenue: faker.random.number({ min: 1000000, max: 100000000 }),
      tier: faker.random.arrayElement(tiers),
      createdAt: faker.date.past(3).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return companies;
}

function generateContacts(count, companyIds) {
  const contacts = [];
  const jobTitles = ['CTO', 'CEO', 'Developer', 'Manager', 'Analyst', 'Director', 'VP', 'Engineer'];
  
  for (let i = 0; i < count; i++) {
    contacts.push({
      id: 'co' + (contactId++),
      firstName: faker.name.firstName(),
      lastName: faker.name.lastName(),
      email: faker.internet.email(),
      phone: faker.phone.phoneNumber(),
      jobTitle: faker.random.arrayElement(jobTitles),
      companyId: faker.random.arrayElement(companyIds),
      createdAt: faker.date.past(2).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return contacts;
}

function generateDeals(count, companyIds) {
  const deals = [];
  const statuses = ['OPEN', 'WON', 'LOST', 'NEGOTIATION', 'APPROVAL'];
  const approvalStatuses = ['NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED', 'ESCALATED'];
  
  for (let i = 0; i < count; i++) {
    deals.push({
      id: 'd' + (dealId++),
      title: faker.company.bs() + ' Deal',
      amount: faker.random.number({ min: 5000, max: 5000000 }),
      status: faker.random.arrayElement(statuses),
      approvalStatus: faker.random.arrayElement(approvalStatuses),
      companyId: faker.random.arrayElement(companyIds),
      createdBy: '1',
      createdAt: faker.date.past(2).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return deals;
}

function generateTickets(count) {
  const tickets = [];
  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const categories = ['Billing', 'Technical', 'General', 'Feature Request', 'Bug Report'];
  const statuses = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'PENDING', 'RESOLVED', 'CLOSED', 'ESCALATED'];
  
  const xssPayloads = [
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(2)>',
    '<svg onload=alert(3)>',
    '<iframe src=javascript:alert(4)>',
    '<body onload=alert(5)>',
    '<img src=x:alert(6) onerror=eval(atob("YWxlcnQoMSk="))>',
    '<div style="background:url(javascript:alert(7))">',
    '<math><script>alert(8)</script>',
    '<details open ontoggle=alert(9)>',
    '<audio src=x onerror=alert(10)>'
  ];
  
  for (let i = 0; i < count; i++) {
    const description = i % 5 === 0 ? faker.random.arrayElement(xssPayloads) : faker.lorem.sentences(3);
    tickets.push({
      id: 't' + (ticketId++),
      title: faker.lorem.sentence(4),
      description: description,
      priority: faker.random.arrayElement(priorities),
      category: faker.random.arrayElement(categories),
      companyId: faker.random.arrayElement([null, 'c1', 'c2', 'c3']),
      assignedUserId: faker.random.arrayElement([null, '1', '2', '3']),
      status: faker.random.arrayElement(statuses),
      slaDeadline: faker.date.future(1).toISOString(),
      createdAt: faker.date.past(1).toISOString(),
      updatedAt: faker.date.recent(7).toISOString(),
      messages: []
    });
  }
  return tickets;
}

function generateActivities(count, leadIds, contactIds, companyIds, dealIds, ticketIds) {
  const activities = [];
  const types = ['CALL', 'MEETING', 'NOTE', 'TASK', 'STATUS_CHANGE'];
  
  for (let i = 0; i < count; i++) {
    const targetType = faker.random.arrayElement(['Lead', 'Contact', 'Company', 'Deal', 'Ticket']);
    let targetId;
    switch(targetType) {
      case 'Lead': targetId = faker.random.arrayElement(leadIds); break;
      case 'Contact': targetId = faker.random.arrayElement(contactIds); break;
      case 'Company': targetId = faker.random.arrayElement(companyIds); break;
      case 'Deal': targetId = faker.random.arrayElement(dealIds); break;
      case 'Ticket': targetId = faker.random.arrayElement(ticketIds); break;
    }
    
    activities.push({
      id: 'a' + (activityId++),
      type: faker.random.arrayElement(types),
      summary: faker.lorem.sentence(),
      targetResourceType: targetType,
      targetResourceId: targetId,
      details: { body: faker.lorem.paragraph(), isInternalNote: faker.random.boolean() },
      createdBy: faker.random.arrayElement(['1', '2', '3']),
      organizationId: 'org1',
      createdAt: faker.date.past(1).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return activities;
}

function generateFindings(count) {
  const findings = [];
  const severities = ['INFORMATIONAL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  const categories = ['INJECTION', 'XSS', 'IDOR', 'AUTHENTICATION', 'ACCESS_CONTROL', 'CONFIGURATION', 'UPLOAD', 'API'];
  const statuses = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'INFORMATIVE', 'NOT_ACCEPTED', 'REJECTED', 'DUPLICATE'];
  const cwes = ['CWE-89', 'CWE-79', 'CWE-200', 'CWE-269', 'CWE-22', 'CWE-78', 'CWE-434', 'CWE-352', 'CWE-287', 'CWE-306'];
  const categoriesList = ['SQL Injection', 'Cross-Site Scripting', 'Insecure Direct Object Reference', 'Broken Access Control', 'Security Misconfiguration', 'Command Injection', 'Path Traversal', 'Authentication Bypass', 'File Upload Vulnerability', 'Sensitive Data Exposure'];
  
  for (let i = 0; i < count; i++) {
    findings.push({
      id: 'f' + (100 + i),
      findingTitle: faker.random.arrayElement(categoriesList) + ' in ' + faker.lorem.word() + ' Endpoint',
      severity: faker.random.arrayElement(severities),
      affectedAsset: faker.lorem.word() + ' Endpoint',
      endpoint: '/api/v1/' + faker.lorem.word(),
      category: faker.random.arrayElement(categories),
      cwe: faker.random.arrayElement(cwes),
      owaspMapping: 'A' + faker.random.number({ min: 1, max: 10 }),
      description: faker.lorem.paragraph(),
      prerequisites: [faker.lorem.sentence()],
      reproductionSteps: [faker.lorem.sentence(), faker.lorem.sentence()],
      evidence: [faker.lorem.sentence()],
      impact: faker.lorem.sentence(),
      remediation: faker.lorem.sentence(),
      status: faker.random.arrayElement(statuses),
      submittedBy: faker.random.arrayElement(['2', '3', '4', '5']),
      organizationId: 'org1',
      createdAt: faker.date.past(3).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return findings;
}

function generateLabAssignments(count) {
  const assignments = [];
  const statuses = ['DRAFT', 'ACTIVE', 'ARCHIVED'];
  const states = ['DRAFT', 'ENGINEERED', 'VALIDATING', 'VALIDATED', 'ENABLED', 'RETIRED'];
  
  for (let i = 0; i < count; i++) {
    assignments.push({
      id: 'la' + i,
      title: 'Lab Scenario ' + (i + 1),
      cohortName: 'Cohort ' + faker.random.alphaNumeric(3),
      description: faker.lorem.sentence(),
      assignedScenarios: ['scenario-' + faker.random.number({ min: 1, max: 10 })],
      studentEmails: ['student' + i + '@test.com'],
      startDate: faker.date.past(1).toISOString(),
      dueDate: faker.date.future(1).toISOString(),
      timeLimitMinutes: faker.random.number({ min: 60, max: 480 }),
      status: faker.random.arrayElement(statuses),
      allowLateSubmissions: faker.random.boolean(),
      randomizedScenarios: faker.random.boolean(),
      requireProofOfExploit: faker.random.boolean(),
      createdBy: '2',
      organizationId: 'org1',
      createdAt: faker.date.past(1).toISOString(),
      updatedAt: faker.date.recent(7).toISOString()
    });
  }
  return assignments;
}

function generatePointTransactions(count, userIds) {
  const transactions = [];
  const reasons = ['Finding submitted', 'Finding accepted', 'Finding revised', 'Lab completed', 'Bonus points'];
  
  for (let i = 0; i < count; i++) {
    transactions.push({
      id: 'pt' + i,
      userId: faker.random.arrayElement(userIds),
      points: faker.random.number({ min: 1, max: 50 }),
      reason: faker.random.arrayElement(reasons),
      relatedId: 'f' + faker.random.number({ min: 100, max: 199 }),
      createdAt: faker.date.past(2).toISOString()
    });
  }
  return transactions;
}

// ============================================================
// GENERATE ALL MOCK DATA (~1000+ records)
// ============================================================

function generateAllData() {
  console.log('📊 Generating mock data for OKAMI Vulnerable CRM Lab...');
  
  const leads = generateLeads(200);           // 200 leads
  const companies = generateCompanies(50);    // 50 companies
  const companyIds = companies.map(c => c.id);
  const contacts = generateContacts(200, companyIds); // 200 contacts
  const deals = generateDeals(100, companyIds);       // 100 deals
  const tickets = generateTickets(150);       // 150 tickets (with XSS payloads)
  const ticketIds = tickets.map(t => t.id);
  const leadIds = leads.map(l => l.id);
  const contactIds = contacts.map(c => c.id);
  const dealIds = deals.map(d => d.id);
  const activities = generateActivities(200, leadIds, contactIds, companyIds, dealIds, ticketIds); // 200 activities
  const findings = generateFindings(50);      // 50 findings
  const labAssignments = generateLabAssignments(30); // 30 lab assignments
  const userIds = ['1', '2', '3', '4', '5'];
  const pointTransactions = generatePointTransactions(100, userIds); // 100 point transactions
  
  const total = leads.length + companies.length + contacts.length + deals.length + tickets.length + activities.length + findings.length + labAssignments.length + pointTransactions.length;
  
  console.log(`   Leads: ${leads.length}`);
  console.log(`   Companies: ${companies.length}`);
  console.log(`   Contacts: ${contacts.length}`);
  console.log(`   Deals: ${deals.length}`);
  console.log(`   Tickets: ${tickets.length} (with XSS payloads)`);
  console.log(`   Activities: ${activities.length}`);
  console.log(`   Findings: ${findings.length}`);
  console.log(`   Lab Assignments: ${labAssignments.length}`);
  console.log(`   Point Transactions: ${pointTransactions.length}`);
  console.log(`   Total Records: ${total}`);
  
  return {
    leads,
    companies,
    contacts,
    deals,
    tickets,
    activities,
    findings,
    labAssignments,
    pointTransactions,
    total
  };
}

module.exports = { generateAllData, generateLeads, generateCompanies, generateContacts, generateDeals, generateTickets, generateActivities, generateFindings, generateLabAssignments, generatePointTransactions };
