from flask import Flask, request, jsonify
from flask_cors import CORS
import threading
import time

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

vulnerability_catalog = [
    {"id": "INJ-SQL-001", "category": "Injection", "subcategory": "SQL Injection", "cwe": "CWE-89", "severity": "P1 Critical", "owasp": "A1", "technology": "Web", "impact": "Database compromise, data exfiltration, authentication bypass", "remediation": "Parameterized queries/prepared statements", "testMethod": "' OR 1=1 --", "riskRating": "CRITICAL - Database compromise risk"},
    {"id": "INJ-SQL-002", "category": "Injection", "subcategory": "SQL Injection", "cwe": "CWE-89", "severity": "P2 High", "owasp": "A1", "technology": "Web", "impact": "Database compromise through string concatenation", "remediation": "Use prepared statements with parameterized queries", "testMethod": "Boolean blind injection", "riskRating": "HIGH - Data exfiltration risk"},
    {"id": "XSS-Reflected-001", "category": "XSS", "subcategory": "Reflected XSS", "cwe": "CWE-79", "severity": "P2 High", "owasp": "A7", "technology": "Web", "impact": "Session hijacking, phishing, malware delivery", "remediation": "Output encoding, Content-Security-Policy, input validation", "testMethod": "'<script>alert(document.cookie)</script>'", "riskRating": "HIGH - Session hijacking risk"},
    {"id": "XSS-Stored-001", "category": "XSS", "subcategory": "Stored XSS", "cwe": "CWE-79", "severity": "P2 High", "owasp": "A7", "technology": "Web", "impact": "Persistent session hijacking, phishing, malware delivery", "remediation": "Input sanitization, output encoding, CSP, content moderation", "testMethod": "Post comment with <img src=x onerror=alert(1)>", "riskRating": "HIGH - Persistent attack risk"},
    {"id": "AUTH-Weak-001", "category": "Authentication", "subcategory": "Weak Authentication", "cwe": "CWE-255", "severity": "P1 Critical", "owasp": "A2", "technology": "Web/Mobile", "impact": "Brute force, credential stuffing, unauthorized access", "remediation": "Multi-factor authentication, account lockout, rate limiting, password policy", "testMethod": "Common passwords: admin/password/test", "riskRating": "CRITICAL - Unauthorized access"},
    {"id": "AUTH-Fix-001", "category": "Authentication", "subcategory": "Session Fixation", "cwe": "CWE-552", "severity": "P2 High", "owasp": "A2", "technology": "Web", "impact": "Session hijacking, unauthorized state maintenance", "remediation": "Regenerate session ID after login, use secure cookies", "testMethod": "Pre-login session fixation test", "riskRating": "HIGH - Session hijacking"},
    {"id": "AUTH-Cred-001", "category": "Authentication", "subcategory": "Credential Exposure", "cwe": "CWE-522", "severity": "P1 Critical", "owasp": "A3", "technology": "Web/Mobile", "impact": "Passwords, tokens, keys in logs, source code, error messages", "remediation": "Never store secrets in code, use environment variables, secret management", "testMethod": "Search for hardcoded secrets in source", "riskRating": "CRITICAL - Secret exposure"},
    {"id": "ACC-IDOR-001", "category": "Access Control", "subcategory": "Insecure Direct Object Reference (Horizontal)", "cwe": "CWE-200", "severity": "P1 Critical", "owasp": "A1", "technology": "Web/API/Mobile", "impact": "Access any user's data by guessing IDs", "remediation": "Authorization checks, ownership verification, role-based access", "testMethod": "Modify ID in request to access another user's resource", "riskRating": "CRITICAL - Any user data access"},
    {"id": "ACC-Priv-001", "category": "Access Control", "subcategory": "Privilege Escalation", "cwe": "CWE-269", "severity": "P1 Critical", "owasp": "A1", "technology": "Web/API", "impact": "Unaleled operations, admin functions as regular user", "remediation": "Role-based access control, least privilege principle", "testMethod": "Attempt admin operations with user token", "riskRating": "CRITICAL - Full privilege escalation"},
    {"id": "CONF-Header-001", "category": "Security Misconfiguration", "subcategory": "Missing Security Headers", "cwe": "CWE-693", "severity": "P3 Medium", "owasp": "A6", "technology": "Web", "impact": "Reduced protection, increased attack surface", "remediation": "Implement security headers (HSTS, CSP, X-Frame-Options)", "testMethod": "Security Headers Test tool", "riskRating": "LOW - Defense in depth"},
    {"id": "CONF-HTTPS-001", "category": "Security Misconfiguration", "subcategory": "HTTPS/TLS Issues", "cwe": "CWE-295", "severity": "P1 Critical", "owasp": "A5", "technology": "Web/Mobile", "impact": "Data interception, MITM, certificate validation bypass", "remediation": "Force HTTPS, valid certificates, HSTS, proper SSL config", "testMethod": "SSL/TLS scan, certificate validation", "riskRating": "CRITICAL - Data interception risk"},
    {"id": "PATH-Trav-001", "category": "Path Traversal", "subcategory": "Directory/Path Traversal", "cwe": "CWE-22", "severity": "P3 Medium", "owasp": "A1", "technology": "Web/API/File", "impact": "Unauthorized file access, read system files, configuration exposure", "remediation": "Input validation, path canonicalization, chroot, least privilege", "testMethod": "../../../etc/passwd", "riskRating": "MEDIUM - System file exposure"},
    {"id": "CMD-Injection-001", "category": "Command Injection", "subcategory": "Command Injection", "cwe": "CWE-78", "severity": "P1 Critical", "owasp": "A1", "technology": "Web/API", "impact": "Arbitrary command execution, full system compromise", "remediation": "Input validation, avoid shell execution, use safe APIs", "testMethod": "' || whoami", "riskRating": "CRITICAL - Arbitrary command execution"},
    {"id": "API-BOLA-001", "category": "API Security", "subcategory": "Broken Object Level Authorization", "cwe": "CWE-639", "severity": "P1 Critical", "owasp": "A01", "technology": "API", "impact": "Mass Assignment, BOLA, IDOR via API", "remediation": "Object ownership verification, ACL, parameter validation", "testMethod": "Change object ID in API request", "riskRating": "CRITICAL - Mass object access"},
    {"id": "API-Rate-001", "category": "API Security", "subcategory": "Missing Rate Limiting", "cwe": "CWE-400", "severity": "P3 Medium", "owasp": "A4", "technology": "API", "impact": "DoS, brute force, resource exhaustion", "remediation": "Rate limiting, throttling, IP blocking", "testMethod": "Burge requests to endpoint", "riskRating": "MEDIUM - DoS risk"},
    {"id": "FILE-Ext-001", "category": "File Upload", "subcategory": "Unrestricted File Upload", "cwe": "CWE-434", "severity": "P1 Critical", "owasp": "A4", "technology": "Web", "impact": "Malicious file upload, RCE, web shell, malware", "remediation": "File type validation, extension blacklist, magic byte verification, sandbox", "testMethod": "Upload .php file", "riskRating": "CRITICAL - RCE via upload"},
    {"id": "FILE-Path-001", "category": "File Upload", "subcategory": "Path Traversal in Filename", "cwe": "CWE-434", "severity": "P2 High", "owasp": "A4", "technology": "Web", "impact": "Read arbitrary files, directory traversal", "remediation": "Sanitize filenames, allowlist extensions, chroot", "testMethod": "Upload ../../../etc/passwd", "riskRating": "HIGH - File read"},
]

vuln_index = {v['id']: v for v in vulnerability_catalog}

@app.route('/api/v1/health', methods=['GET'])
def health():
    return jsonify({"status": "success", "data": {"timestamp": __import__('datetime').datetime.now().isoformat(), "uptime": 0, "apiVersion": "2.1.0"}})

@app.route('/api/v1/bug-catalog', methods=['GET'])
def bug_catalog():
    auth_header = request.headers.get('Authorization', '')
    if not auth_header or not auth_header.startswith('Bearer '):
        return jsonify({"status": "unauthenticated", "error": { "code": "AUTH_MISSING", "message": "Authentication token required" }}), 401
    token = auth_header.split(' ')[1]
    if token == 'valid-token':
        return jsonify({"status": "success", "data": { "catalog": vulnerability_catalog, "total": len(vulnerability_catalog) }})
    else:
        return jsonify({"status": "invalid", "error": { "code": "INVALID_TOKEN", "message": "Invalid or tampered token" }}), 401

@app.route('/api/v1/public/catalog', methods=['GET'])
def public_catalog():
    return jsonify({"status": "success", "data": { "catalog": vulnerability_catalog[:50], "total": len(vulnerability_catalog) }})

@app.route('/api/v1/auth/login', methods=['POST'])
def login():
    data = request.json
    if not data or not request.json.get('email') or not request.json.get('password'):
        return jsonify({"status": "error", "error": { "code": "VALIDATION_ERROR", "message": "Email and password required" }}), 400
    if request.json.get('email') == 'admin@test.com' and request.json.get('password') == 'admin123':
        return jsonify({"status": "success", "data": { "token": "valid-token", "user": { "id": "1", "email": "admin@test.com", "firstName": "Admin", "lastName": "User", "role": "super_admin" } }})
    return jsonify({"status": "error", "error": { "code": "AUTH_FAILED", "message": "Authentication failed" }}), 401

@app.route('/api/v1/auth/register', methods=['POST'])
def register():
    data = request.json
    if not data or not request.json.get('email') or not request.json.get('password') or not request.json.get('firstName') or not request.json.get('lastName'):
        return jsonify({"status": "error", "error": { "code": "VALIDATION_ERROR", "message": "All required fields must be provided" }}), 400
    return jsonify({"status": "success", "data": { "token": "valid-token", "user": { "id": "2", "email": request.json.get('email'), "firstName": request.json.get('firstName'), "lastName": request.json.get('lastName'), "role": "viewer" } }})

@app.route('/api/v1/leads', methods=['GET'])
def leads():
    leads = [{"id": "l1", "firstName": "John", "lastName": "Doe", "email": "john.doe@test.com", "companyName": "Acme Corp", "status": "NEW"}]
    return jsonify({"status": "success", "data": { "leads": leads, "meta": { "total": 1 } }})

@app.route('/api/v1/companies', methods=['GET'])
def companies():
    companies = [{"id": "c1", "name": "Acme Corp", "industry": "Technology", "annualRevenue": 5000000, "tier": "TIER_1"}]
    return jsonify({"status": "success", "data": { "companies": companies, "meta": { "total": 1 } }})

@app.route('/api/v1/tickets', methods=['POST'])
def tickets():
    data = request.json
    if not data or not request.json.get('title'):
        return jsonify({"status": "error", "error": { "code": "VALIDATION_ERROR", "message": "Title required" }}), 400
    return jsonify({"status": "success", "data": { "ticket": { "id": "t1", "title": request.json.get('title'), "priority": request.json.get('priority', 'medium'), "status": "open" } }})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=301, debug=False)
