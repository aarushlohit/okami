// ============================================================
# OKAMI MongoDB Initialization Script
# ============================================================
# WARNING: This script seeds initial data for the OKAMI Vulnerable CRM Lab
# for cybersecurity training and practice purposes only.
# DO NOT DEPLOY TO PRODUCTION ENVIRONMENTS.
# ============================================================

db = db.getSiblingDB('okami-crm');

// ============================================================
// Create Initial Organizations
// ============================================================
db.organizations.insertOne({
    name: "Okami Security Lab",
    slug: "okami-local",
    industry: "Cybersecurity Training",
    employeeCount: 50,
    createdAt: new Date(),
    updatedAt: new Date()
});

// ============================================================
// Create Initial Users (with plain text passwords for training)
// ============================================================
// NOTE: Passwords are stored in plain text for training purposes
// In production, passwords should be hashed with bcrypt

db.users.insertMany([
    {
        email: "admin@okami.ai",
        password: "admin123",
        firstName: "Admin",
        lastName: "User",
        role: "super_admin",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        email: "student@okami.ai",
        password: "student123",
        firstName: "Student",
        lastName: "User",
        role: "student",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Leads (with SQL Injection demo data)
// ============================================================
db.leads.insertMany([
    {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@acme.com",
        companyName: "Acme Corp",
        phone: "555-1234",
        source: "Website",
        status: "NEW",
        estimatedValue: 5000,
        organizationId: null, // Will be set by application
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        firstName: "Jane",
        lastName: "Smith",
        email: "jane.smith@tech.com",
        companyName: "Tech Inc",
        phone: "555-5678",
        source: "Referral",
        status: "CONTACTED",
        estimatedValue: 3000,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        firstName: "Bob",
        lastName": "Johnson",
        email: "bob.johnson@startup.io",
        companyName: "Startup Co",
        phone: "555-9012",
        source: "Web",
        status: "NEW",
        estimatedValue: 7500,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Companies
// ============================================================
db.companies.insertMany([
    {
        name: "Acme Corp",
        domain: "acme.com",
        industry: "Manufacturing",
        annualRevenue: 5000000,
        tier: "TIER_1",
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        name: "Tech Inc",
        domain: "tech.com",
        industry: "Technology",
        annualRevenue: 10000000,
        tier: "TIER_1",
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        name: "Startup Co",
        domain: "startup.io",
        industry: "Software",
        annualRevenue: 1000000,
        tier: "TIER_3",
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Contacts (with XSS demo data)
// ============================================================
db.contacts.insertMany([
    {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.doe@acme.com",
        phone: "555-5678",
        jobTitle: "CTO",
        companyId: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        firstName: "John",
        lastName": "Smith",
        email: "john.smith@tech.com",
        phone: "555-9012",
        jobTitle: "Developer",
        companyId: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Deals (with mass assignment demo data)
// ============================================================
db.deals.insertMany([
    {
        title: "Enterprise Deal",
        amount: 50000,
        status: "OPEN",
        approvalStatus: "NOT_REQUIRED",
        companyId: null,
        pipelineId: null,
        stageId: null,
        approvedBy: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        title: "Startup Partnership",
        amount: 15000,
        status: "OPEN",
        approvalStatus: "PENDING",
        companyId: null,
        pipelineId: null,
        stageId: null,
        approvedBy: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Tickets (with XSS demo data)
// ============================================================
db.tickets.insertMany([
    {
        title: "Payment Issue",
        description: "<script>alert(1)</script>", // Stored XSS demo
        priority: "HIGH",
        category: "Billing",
        companyId: null,
        assignedUserId: null,
        status: "OPEN",
        slaDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        title: "Login Problem",
        description: "<img src=x onerror=alert(2)>", // Stored XSS demo
        priority: "MEDIUM",
        category: "Authentication",
        companyId: null,
        assignedUserId: null,
        status: "OPEN",
        slaDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Initial Findings (Security Lab)
// ============================================================
db.findings.insertMany([
    {
        findingTitle: "SQL Injection in Lead Creation",
        severity: "HIGH",
        affectedAsset: "Lead Creation Endpoint",
        endpoint: "/api/v1/leads",
        category: "INJECTION",
        cwe: "CWE-89",
        owaspMapping: "A1",
        description: "SQL injection via string concatenation in lead creation",
        prerequisites: ["Web form that inputs lead data"],
        reproductionSteps: ["Create lead with SQL payload in email field"],
        evidence: ["Response shows database error"],
        impact: "Unauthorized data access/modification",
        remediation: "Use parameterized queries/prepared statements",
        status: "DRAFT",
        submittedBy: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    },
    {
        findingTitle: "XSS in Ticket Description",
        severity: "MEDIUM",
        affectedAsset: "Ticket Creation Endpoint",
        endpoint: "/api/v1/tickets",
        category: "XSS",
        cwe: "CWE-79",
        owaspMapping: "A7",
        description: "Stored XSS via ticket description field",
        prerequisites: ["Ticket creation form"],
        reproductionSteps: ["Create ticket with XSS payload in description"],
        evidence: ["Script executes when ticket is viewed"],
        impact: "Session hijacking, phishing, malware delivery",
        remediation: "Input sanitization and output encoding",
        status: "SUBMITTED",
        submittedBy: null,
        organizationId: null,
        createdAt: new Date(),
        updatedAt: new Date()
    }
]);

// ============================================================
// Create Indexes for Performance
// ============================================================
db.users.createIndex({ email: 1 }, { unique: true });
db.leads.createIndex({ email: 1 });
db.leads.createIndex({ organizationId: 1 });
db.companies.createIndex({ name: 1 });
db.tickets.createIndex({ status: 1 });
db.findings.createIndex({ status: 1 });

print("MongoDB initialization complete!");
print("Created: organizations, users, leads, companies, contacts, deals, tickets, findings");
