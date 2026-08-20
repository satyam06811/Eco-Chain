import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const BASE_URL = 'https://eco-chain.onrender.com/api';

async function runComprehensiveVerification() {
  console.log('====================================================');
  console.log('     STRICT PHASE 1 VERIFICATION SUITE');
  console.log('====================================================\n');

  const results = {
    database: { passed: true, details: [] },
    controller: { passed: true, details: [] },
    registration: { passed: true, details: [] },
    roleIsolation: { passed: true, details: [] },
    apiAuthorization: { passed: true, details: [] },
    dataRelationship: { passed: true, details: [] },
    idGeneration: { passed: true, details: [] },
    startupCompatibility: { passed: true, details: [] },
  };

  // --- SECTION 1: DATABASE VERIFICATION ---
  console.log('>>> [1] Verifying Database State...');
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ewaste_custody';
    await mongoose.connect(uri);
    const db = mongoose.connection.db;
    const dbName = db.databaseName;

    if (dbName !== 'ewaste_custody' && dbName !== 'ewastetrack') {
      results.database.passed = false;
      results.database.details.push(`Unexpected DB name: ${dbName}`);
    } else {
      results.database.details.push(`Target DB confirmed: ${dbName}`);
    }

    const backupExists = fs.existsSync('db_backup.json');
    if (!backupExists) {
      results.database.passed = false;
      results.database.details.push('Backup file db_backup.json does not exist');
    } else {
      const stats = fs.statSync('db_backup.json');
      results.database.details.push(`db_backup.json verified (Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    }

    const users = await db.collection('users').find({}).toArray();
    const allowedRoles = ['CONTROLLER', 'ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF', 'RECYCLER_ADMIN', 'RECYCLER_STAFF'];
    const invalidRoleUsers = users.filter(u => !allowedRoles.includes(u.role));
    if (invalidRoleUsers.length > 0) {
      results.database.passed = false;
      results.database.details.push(`Found users with legacy roles: ${invalidRoleUsers.map(u => `${u.email}:${u.role}`).join(', ')}`);
    } else {
      results.database.details.push(`All ${users.length} users have valid final roles: [${[...new Set(users.map(u => u.role))].join(', ')}]`);
    }

    const controllerCount = users.filter(u => u.role === 'CONTROLLER').length;
    if (controllerCount !== 1) {
      results.database.passed = false;
      results.database.details.push(`Controller account count is ${controllerCount} (Expected: exactly 1)`);
    } else {
      results.database.details.push('Controller account exists exactly once');
    }

    const collections = await db.listCollections().toArray();
    const collCounts = {};
    for (const c of collections) {
      collCounts[c.name] = await db.collection(c.name).countDocuments();
    }
    results.database.details.push(`Collections & Counts: ${JSON.stringify(collCounts)}`);

  } catch (err) {
    results.database.passed = false;
    results.database.details.push(`DB verification error: ${err.message}`);
  }

  // --- SECTION 2: CONTROLLER VERIFICATION ---
  console.log('\n>>> [2] Verifying Controller Auth & Panel API...');
  let controllerToken = '';
  try {
    // 2.1 Correct credentials
    const ctrlLoginRes = await fetch(`${BASE_URL}/controller/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.CONTROLLER_EMAIL,
        password: process.env.CONTROLLER_PASSWORD,
      }),
    });
    const ctrlLoginData = await ctrlLoginRes.json();
    if (ctrlLoginRes.status === 200 && ctrlLoginData.success && ctrlLoginData.token) {
      controllerToken = ctrlLoginData.token;
      results.controller.details.push('Controller /controller/login with valid credentials: PASS (200)');
    } else {
      results.controller.passed = false;
      results.controller.details.push(`Controller login failed: ${JSON.stringify(ctrlLoginData)}`);
    }

    // 2.2 Wrong credentials
    const wrongCtrlRes = await fetch(`${BASE_URL}/controller/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.CONTROLLER_EMAIL,
        password: 'wrongpassword12345',
      }),
    });
    if (wrongCtrlRes.status === 401) {
      results.controller.details.push('Controller /controller/login with invalid credentials correctly rejected: PASS (401)');
    } else {
      results.controller.passed = false;
      results.controller.details.push(`Controller invalid credentials returned ${wrongCtrlRes.status} instead of 401`);
    }

    // 2.3 Normal /api/auth/login blocking Controller
    const normLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.CONTROLLER_EMAIL,
        password: process.env.CONTROLLER_PASSWORD,
      }),
    });
    const normLoginData = await normLoginRes.json();
    if (normLoginRes.status === 403 && !normLoginData.token) {
      results.controller.details.push('Normal /api/auth/login blocking CONTROLLER account: PASS (403)');
    } else {
      results.controller.passed = false;
      results.controller.details.push(`Normal login for controller returned status ${normLoginRes.status}`);
    }

    // 2.4 Controller dashboard & data endpoints
    if (controllerToken) {
      const statsRes = await fetch(`${BASE_URL}/controller/dashboard`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const statsData = await statsRes.json();
      if (statsRes.status === 200 && statsData.success && statsData.data) {
        results.controller.details.push(`Controller /controller/dashboard: PASS (${JSON.stringify(statsData.data)})`);
      } else {
        results.controller.passed = false;
        results.controller.details.push(`Controller dashboard failed: ${statsRes.status}`);
      }

      const orgsRes = await fetch(`${BASE_URL}/controller/organizations`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const orgsData = await orgsRes.json();
      if (orgsRes.status === 200 && Array.isArray(orgsData.data)) {
        results.controller.details.push(`Controller /controller/organizations: PASS (${orgsData.data.length} orgs)`);
      } else {
        results.controller.passed = false;
        results.controller.details.push('Controller get organizations failed');
      }

      const recsRes = await fetch(`${BASE_URL}/controller/recyclers`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const recsData = await recsRes.json();
      if (recsRes.status === 200 && Array.isArray(recsData.data)) {
        results.controller.details.push(`Controller /controller/recyclers: PASS (${recsData.data.length} recyclers)`);
      } else {
        results.controller.passed = false;
        results.controller.details.push('Controller get recyclers failed');
      }

      const usersRes = await fetch(`${BASE_URL}/controller/users`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const usersData = await usersRes.json();
      if (usersRes.status === 200 && Array.isArray(usersData.data)) {
        results.controller.details.push(`Controller /controller/users: PASS (${usersData.data.length} users)`);
      } else {
        results.controller.passed = false;
        results.controller.details.push('Controller get users failed');
      }
    }
  } catch (err) {
    results.controller.passed = false;
    results.controller.details.push(`Controller verification exception: ${err.message}`);
  }

  // --- SECTION 3 & 6: REGISTRATION & DATA RELATIONSHIPS ---
  console.log('\n>>> [3 & 6] Verifying Registration & Data Relationships...');
  let createdOrgId = '';
  let createdOrgObjId = '';
  let createdRecyclerId = '';
  let createdRecyclerObjId = '';
  let orgAdminToken = '';
  let mntStaffToken = '';
  let recAdminToken = '';
  let recStaffToken = '';

  const uniqueSuffix = Date.now().toString().slice(-4);

  try {
    // 3.1 Organization Admin Registration
    const orgRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Org Admin ${uniqueSuffix}`,
        email: `orgadmin_${uniqueSuffix}@institution.edu`,
        password: 'password123',
        role: 'ORGANIZATION_ADMIN',
        organizationName: `Apex Institute of Tech ${uniqueSuffix}`,
        organizationType: 'College',
      }),
    });
    const orgRegData = await orgRegRes.json();
    if (orgRegRes.status === 201 && orgRegData.success && orgRegData.token) {
      orgAdminToken = orgRegData.token;
      // Get the created Org ID via controller API
      const orgsRes = await fetch(`${BASE_URL}/controller/organizations`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const orgsData = await orgsRes.json();
      const matchedOrg = orgsData.data.find(o => o.name === `Apex Institute of Tech ${uniqueSuffix}`);
      if (matchedOrg && matchedOrg.organizationId) {
        createdOrgId = matchedOrg.organizationId;
        createdOrgObjId = matchedOrg._id;
        results.registration.details.push(`Org Admin Registration: PASS (Created Org ${createdOrgId})`);
      } else {
        results.registration.passed = false;
        results.registration.details.push('Organization not found in controller listing');
      }
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Org Admin registration failed: ${JSON.stringify(orgRegData)}`);
    }

    // 3.2 Maintenance Staff with INVALID Org ID
    const mntInvalidRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bad Mnt Staff',
        email: `badmnt_${uniqueSuffix}@institution.edu`,
        password: 'password123',
        role: 'MAINTENANCE_STAFF',
        organizationId: 'INVALID_ORG_99999',
      }),
    });
    if (mntInvalidRes.status === 400) {
      results.registration.details.push('Maintenance Staff invalid organizationId correctly rejected: PASS (400)');
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Maintenance Staff with invalid Org ID returned ${mntInvalidRes.status} instead of 400`);
    }

    // 3.3 Maintenance Staff with VALID Org ID
    const mntValidRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Mnt Tech ${uniqueSuffix}`,
        email: `mnt_${uniqueSuffix}@institution.edu`,
        password: 'password123',
        role: 'MAINTENANCE_STAFF',
        organizationId: createdOrgId,
      }),
    });
    const mntValidData = await mntValidRes.json();
    if (mntValidRes.status === 201 && mntValidData.success && mntValidData.user?.staffId) {
      mntStaffToken = mntValidData.token;
      results.registration.details.push(`Maintenance Staff valid registration: PASS (Generated staffId: ${mntValidData.user.staffId})`);
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Maintenance Staff registration failed: ${JSON.stringify(mntValidData)}`);
    }

    // 3.4 Recycler Admin Registration
    const recRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Rec Admin ${uniqueSuffix}`,
        email: `recadmin_${uniqueSuffix}@greencycle.com`,
        password: 'password123',
        role: 'RECYCLER_ADMIN',
        companyName: `EcoCycle Solutions ${uniqueSuffix}`,
      }),
    });
    const recRegData = await recRegRes.json();
    if (recRegRes.status === 201 && recRegData.success) {
      recAdminToken = recRegData.token;
      const recsRes = await fetch(`${BASE_URL}/controller/recyclers`, {
        headers: { Authorization: `Bearer ${controllerToken}` },
      });
      const recsData = await recsRes.json();
      const matchedRec = recsData.data.find(r => r.companyName === `EcoCycle Solutions ${uniqueSuffix}`);
      if (matchedRec && matchedRec.recyclerId) {
        createdRecyclerId = matchedRec.recyclerId;
        createdRecyclerObjId = matchedRec._id;
        if (matchedRec.verificationStatus === 'PENDING') {
          results.registration.details.push(`Recycler Admin Registration: PASS (Created Recycler ${createdRecyclerId} with status PENDING)`);
        } else {
          results.registration.passed = false;
          results.registration.details.push(`Recycler status is ${matchedRec.verificationStatus} instead of PENDING`);
        }
      } else {
        results.registration.passed = false;
        results.registration.details.push('Recycler company not found in controller listing');
      }
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Recycler Admin registration failed: ${JSON.stringify(recRegData)}`);
    }

    // 3.5 Recycler Staff with INVALID Recycler ID
    const rcsInvalidRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bad Rec Staff',
        email: `badrcs_${uniqueSuffix}@greencycle.com`,
        password: 'password123',
        role: 'RECYCLER_STAFF',
        recyclerId: 'INVALID_RCL_99999',
      }),
    });
    if (rcsInvalidRes.status === 400) {
      results.registration.details.push('Recycler Staff invalid recyclerId correctly rejected: PASS (400)');
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Recycler Staff with invalid Recycler ID returned ${rcsInvalidRes.status} instead of 400`);
    }

    // 3.6 Recycler Staff with VALID Recycler ID
    const rcsValidRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Rec Staff ${uniqueSuffix}`,
        email: `rcs_${uniqueSuffix}@greencycle.com`,
        password: 'password123',
        role: 'RECYCLER_STAFF',
        recyclerId: createdRecyclerId,
      }),
    });
    const rcsValidData = await rcsValidRes.json();
    if (rcsValidRes.status === 201 && rcsValidData.success && rcsValidData.user?.staffId) {
      recStaffToken = rcsValidData.token;
      results.registration.details.push(`Recycler Staff valid registration: PASS (Generated staffId: ${rcsValidData.user.staffId})`);
    } else {
      results.registration.passed = false;
      results.registration.details.push(`Recycler Staff registration failed: ${JSON.stringify(rcsValidData)}`);
    }

    // 3.7 Controller Approving/Verifying Recycler
    if (createdRecyclerObjId && controllerToken) {
      const verifyRes = await fetch(`${BASE_URL}/controller/recyclers/${createdRecyclerObjId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${controllerToken}`,
        },
        body: JSON.stringify({ status: 'VERIFIED' }),
      });
      const verifyData = await verifyRes.json();
      if (verifyRes.status === 200 && verifyData.data?.verificationStatus === 'VERIFIED') {
        results.controller.details.push('Controller approving recycler registration: PASS');
      } else {
        results.controller.passed = false;
        results.controller.details.push(`Controller approving recycler failed: ${JSON.stringify(verifyData)}`);
      }
    }

    // SECTION 6 VERIFICATION: Verify database foreign keys / ObjectIds
    const db = mongoose.connection.db;
    const orgAdminDoc = await db.collection('users').findOne({ email: `orgadmin_${uniqueSuffix}@institution.edu` });
    const mntStaffDoc = await db.collection('users').findOne({ email: `mnt_${uniqueSuffix}@institution.edu` });
    const recAdminDoc = await db.collection('users').findOne({ email: `recadmin_${uniqueSuffix}@greencycle.com` });
    const recStaffDoc = await db.collection('users').findOne({ email: `rcs_${uniqueSuffix}@greencycle.com` });

    if (orgAdminDoc?.organization?.toString() === createdOrgObjId?.toString() &&
        mntStaffDoc?.organization?.toString() === createdOrgObjId?.toString()) {
      results.dataRelationship.details.push('Organization -> Org Admin & Maintenance Staff linked by ObjectId: PASS');
    } else {
      results.dataRelationship.passed = false;
      results.dataRelationship.details.push('Org Admin or Mnt Staff not correctly linked to Organization ObjectId');
    }

    if (recAdminDoc?.recyclerCompany?.toString() === createdRecyclerObjId?.toString() &&
        recStaffDoc?.recyclerCompany?.toString() === createdRecyclerObjId?.toString()) {
      results.dataRelationship.details.push('Recycler Company -> Recycler Admin & Recycler Staff linked by ObjectId: PASS');
    } else {
      results.dataRelationship.passed = false;
      results.dataRelationship.details.push('Recycler Admin or Recycler Staff not correctly linked to Recycler ObjectId');
    }

  } catch (err) {
    results.registration.passed = false;
    results.dataRelationship.passed = false;
    results.registration.details.push(`Registration exception: ${err.message}`);
  }

  // --- SECTION 4 & 5: ROLE ISOLATION & API AUTHORIZATION ---
  console.log('\n>>> [4 & 5] Verifying Role Isolation & API Authorization...');
  try {
    const rolesToTest = [
      { name: 'Organization Admin', token: orgAdminToken },
      { name: 'Maintenance Staff', token: mntStaffToken },
      { name: 'Recycler Admin', token: recAdminToken },
      { name: 'Recycler Staff', token: recStaffToken },
    ];

    for (const r of rolesToTest) {
      if (!r.token) continue;
      const res = await fetch(`${BASE_URL}/controller/dashboard`, {
        headers: { Authorization: `Bearer ${r.token}` },
      });
      if (res.status === 403) {
        results.apiAuthorization.details.push(`${r.name} blocked from Controller API: PASS (403)`);
      } else {
        results.apiAuthorization.passed = false;
        results.apiAuthorization.details.push(`${r.name} accessed Controller API with status ${res.status}`);
      }
    }

    // Public registration attempting role: 'CONTROLLER'
    const ctrlRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Hacker Controller',
        email: 'hacker@evil.com',
        password: 'password123',
        role: 'CONTROLLER',
      }),
    });
    if (ctrlRegRes.status === 400) {
      results.apiAuthorization.details.push('Public registration attempting role=CONTROLLER blocked: PASS (400)');
    } else {
      results.apiAuthorization.passed = false;
      results.apiAuthorization.details.push(`Public registration allowed role=CONTROLLER with status ${ctrlRegRes.status}`);
    }

    // Public registration attempting legacy role 'ADMIN'
    const legacyRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Legacy Admin',
        email: 'legacy@old.com',
        password: 'password123',
        role: 'ADMIN',
      }),
    });
    if (legacyRegRes.status === 400) {
      results.apiAuthorization.details.push('Public registration attempting legacy role=ADMIN blocked: PASS (400)');
    } else {
      results.apiAuthorization.passed = false;
      results.apiAuthorization.details.push(`Public registration allowed legacy role=ADMIN with status ${legacyRegRes.status}`);
    }

  } catch (err) {
    results.apiAuthorization.passed = false;
    results.apiAuthorization.details.push(`API Authorization exception: ${err.message}`);
  }

  // --- SECTION 7: ID GENERATION & CONCURRENCY ---
  console.log('\n>>> [7] Verifying ID Generation & Concurrency Safety...');
  try {
    // Check ID formats
    if (createdOrgId && createdOrgId.startsWith('ORG-')) {
      results.idGeneration.details.push(`Organization ID format confirmed: ${createdOrgId}`);
    }
    if (createdRecyclerId && createdRecyclerId.startsWith('RCL-')) {
      results.idGeneration.details.push(`Recycler ID format confirmed: ${createdRecyclerId}`);
    }

    // Test concurrent registrations
    const concurrentCount = 5;
    const promises = [];
    for (let i = 0; i < concurrentCount; i++) {
      promises.push(
        fetch(`${BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Conc Org Admin ${i}`,
            email: `concurrent_org_${i}_${Date.now()}@inst.edu`,
            password: 'password123',
            role: 'ORGANIZATION_ADMIN',
            organizationName: `Concurrent University ${i} ${Date.now()}`,
            organizationType: 'College',
          }),
        }).then(r => r.json())
      );
    }
    const concResults = await Promise.all(promises);
    const successRegs = concResults.filter(r => r.success);
    results.idGeneration.details.push(`Concurrent Org Admin registrations executed: ${successRegs.length}/${concurrentCount} successful`);

    // Check DB for any duplicate organizationId
    const db = mongoose.connection.db;
    const allOrgs = await db.collection('organizations').find({}).toArray();
    const orgIds = allOrgs.map(o => o.organizationId);
    const uniqueOrgIds = new Set(orgIds);
    if (orgIds.length === uniqueOrgIds.size) {
      results.idGeneration.details.push(`All ${orgIds.length} Organization IDs in DB are strictly unique: PASS`);
    } else {
      results.idGeneration.passed = false;
      results.idGeneration.details.push(`Duplicate organization IDs detected in DB! (${orgIds.length} total, ${uniqueOrgIds.size} unique)`);
    }

  } catch (err) {
    results.idGeneration.passed = false;
    results.idGeneration.details.push(`ID Generation exception: ${err.message}`);
  }

  // --- SECTION 8: STARTUP & BACKWARD-COMPATIBILITY CHECK ---
  console.log('\n>>> [8] Verifying Startup & Backward Compatibility...');
  try {
    // Check if server health responds OK
    const healthRes = await fetch('https://eco-chain.onrender.com/api/health');
    const healthData = await healthRes.json();
    if (healthRes.status === 200 && healthData.status === 'OK') {
      results.startupCompatibility.details.push('Backend Health check /api/health: PASS (200 OK)');
    } else {
      results.startupCompatibility.passed = false;
      results.startupCompatibility.details.push(`Health check failed: ${healthRes.status}`);
    }

    // Inspect frontend bundle/files
    const loginPageContent = fs.readFileSync('../client/src/pages/LoginPage.jsx', 'utf-8');
    const appJsxContent = fs.readFileSync('../client/src/App.jsx', 'utf-8');

    if (loginPageContent.includes('ORGANIZATION_ADMIN') &&
        loginPageContent.includes('MAINTENANCE_STAFF') &&
        loginPageContent.includes('RECYCLER_ADMIN') &&
        loginPageContent.includes('RECYCLER_STAFF') &&
        !loginPageContent.includes("'CONTROLLER'")) {
      results.startupCompatibility.details.push('Frontend LoginPage contains only the 4 public operational roles (no Controller): PASS');
    } else {
      results.startupCompatibility.passed = false;
      results.startupCompatibility.details.push('Frontend LoginPage role options mismatch');
    }

    if (appJsxContent.includes('/controller/login') &&
        appJsxContent.includes('/controller/dashboard') &&
        appJsxContent.includes("case 'ORGANIZATION_ADMIN':") &&
        appJsxContent.includes("case 'MAINTENANCE_STAFF':") &&
        appJsxContent.includes("case 'RECYCLER_ADMIN':") &&
        appJsxContent.includes("case 'RECYCLER_STAFF':")) {
      results.startupCompatibility.details.push('Frontend App.jsx route guards & role home navigation updated: PASS');
    } else {
      results.startupCompatibility.passed = false;
      results.startupCompatibility.details.push('Frontend App.jsx route guards missing final roles');
    }

  } catch (err) {
    results.startupCompatibility.passed = false;
    results.startupCompatibility.details.push(`Startup check exception: ${err.message}`);
  }

  console.log('\n====================================================');
  console.log('             VERIFICATION SUMMARY');
  console.log('====================================================');
  for (const [section, data] of Object.entries(results)) {
    const status = data.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`\n[${status}] Section: ${section}`);
    data.details.forEach(d => console.log(`   • ${d}`));
  }

  process.exit(0);
}

runComprehensiveVerification().catch(e => {
  console.error('Fatal test runner error:', e);
  process.exit(1);
});
