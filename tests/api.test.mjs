// Run only against a disposable database imported from 01_schema.sql and 02_demo_data.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
const baseUrl = process.env.SPACEFLOW_TEST_API || 'http://localhost:5000/api';
const tokens = {};

async function api(route, { method = 'GET', body, token, origin } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (origin) headers.Origin = origin;

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

test('Health check & CORS for localhost:5173 and localhost:4173', async () => {
  const res5173 = await api('/health', { origin: 'http://localhost:5173' });
  assert.equal(res5173.status, 200);
  assert.equal(res5173.data.status, 'ok');
  assert.equal(res5173.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  const res4173 = await api('/health', { origin: 'http://localhost:4173' });
  assert.equal(res4173.status, 200);
  assert.equal(res4173.headers.get('access-control-allow-origin'), 'http://localhost:4173');
});

test('Auth login returns JWT tokens for all 4 roles and rejects bad password', async () => {
  const bad = await api('/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@example.com', password: 'WrongPassword' },
  });
  assert.equal(bad.status, 401);

  const logins = [
    ['customer', 'aarav.sharma@example.com'],
    ['propertyAdmin', 'priya.nair@urbanhub.in'],
    ['propertyStaff', 'rohan.verma@urbanhub.in'],
    ['platformAdmin', 'meera.k@spaceflow.io'],
  ];

  for (const [key, email] of logins) {
    const res = await api('/auth/login', {
      method: 'POST',
      body: { email, password: process.env.DEFAULT_DEMO_PASSWORD || 'SpaceFlow@123' },
    });
    assert.equal(res.status, 200);
    assert.ok(res.data.token);
    assert.equal(res.data.user.email, email);
    tokens[key] = res.data.token;
  }

  // Passwordless login is deliberately disabled in the port.
  const demoLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@example.com' },
  });
  assert.equal(demoLogin.status, 401);
});

test('RBAC on /api/users: Platform Admin allowed, Customer forbidden, Unauthenticated 401', async () => {
  const unauth = await api('/users');
  assert.equal(unauth.status, 401);

  const cust = await api('/users', { token: tokens.customer });
  assert.equal(cust.status, 403);

  const all = await api('/users', { token: tokens.platformAdmin });
  assert.equal(all.status, 200);
  assert.equal(all.data.length, 4);

  const byRole = await api('/users?role=PROPERTY_ADMIN', { token: tokens.platformAdmin });
  assert.equal(byRole.status, 200);
  assert.equal(byRole.data.role, 'Property Admin');
});

test('Spaces listing, filtering, detail, create & update with RBAC', async () => {
  const all = await api('/spaces');
  assert.equal(all.status, 200);
  assert.equal(all.data.length, 9);

  const filtered = await api('/spaces?category=Function%20Hall&city=hyderabad&minCapacity=300');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.data.length, 2);

  const detail = await api('/spaces/spc_fh_01');
  assert.equal(detail.status, 200);
  assert.equal(detail.data.pricing.packages.length, 2);
  assert.equal(detail.data.optionalAddOns.length, 3);

  // Customer cannot create space
  const custCreate = await api('/spaces', {
    method: 'POST',
    token: tokens.customer,
    body: {
      category: 'Co-Working',
      subType: 'Hot Desk',
      name: 'Unauthorized Space',
      city: 'Bengaluru',
      capacity: 10,
      operatingHours: '09:00 - 18:00',
    },
  });
  assert.equal(custCreate.status, 403);

  // Property Admin creates space for prop_01
  const created = await api('/spaces', {
    method: 'POST',
    token: tokens.propertyAdmin,
    body: {
      category: 'Co-Working',
      subType: 'Meeting/Conference Room',
      name: 'Indiranagar Focus Pod',
      city: 'Bengaluru',
      capacity: 8,
      operatingHours: '08:00 - 20:00',
      pricing: { hourly: 900, daily: 5500, currency: 'INR' },
      optionalAddOns: [{ name: 'Whiteboard Kit', price: 200, unit: 'day' }],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.propertyId, 'prop_01');

  // Update created space
  const updated = await api(`/spaces/${created.data.id}`, {
    method: 'PUT',
    token: tokens.propertyAdmin,
    body: { capacity: 10, pricing: { hourly: 1000, daily: 6000, currency: 'INR' } },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.capacity, 10);
  assert.equal(updated.data.pricing.hourly, 1000);
});

test('Blocked dates & 5-minute slot hold + duplicate booking prevention', async () => {
  // Block a date on spc_cw_01 as Property Admin (prop_01)
  const blockRes = await api('/spaces/spc_cw_01/blocked-dates', {
    method: 'POST',
    token: tokens.propertyAdmin,
    body: { date: '2026-12-31', reason: 'Year-end maintenance' },
  });
  assert.equal(blockRes.status, 201);

  // Attempt to hold blocked date -> 409 Conflict
  const blockedHold = await api('/bookings/hold', {
    method: 'POST',
    token: tokens.customer,
    body: { spaceId: 'spc_cw_01', startDate: '2026-12-31', timeSlot: '09:00 - 18:00' },
  });
  assert.equal(blockedHold.status, 409);

  // Hold an available slot on spc_fh_03
  const holdRes = await api('/bookings/hold', {
    method: 'POST',
    token: tokens.customer,
    body: { spaceId: 'spc_fh_03', startDate: '2027-02-14', timeSlot: '18:00 - 23:30' },
  });
  assert.equal(holdRes.status, 201);
  assert.equal(holdRes.data.holdSeconds, 300);
  assert.equal(holdRes.data.status, 'Active');

  // Another user trying to hold same slot gets 409 Conflict
  const regOther = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Kiran Patel', email: 'kiran@example.com', password: 'Password@123' },
  });
  assert.equal(regOther.status, 201);
  const otherHold = await api('/bookings/hold', {
    method: 'POST',
    token: regOther.data.token,
    body: { spaceId: 'spc_fh_03', startDate: '2027-02-14', timeSlot: '18:00 - 23:30' },
  });
  assert.equal(otherHold.status, 409);

  // Convert hold into Function Hall booking (Package 48000 + Addon 12000 = 60000 + 18% GST = 70800)
  const bkgRes = await api('/bookings', {
    method: 'POST',
    token: tokens.customer,
    body: {
      spaceId: 'spc_fh_03',
      startDate: '2027-02-14',
      timeSlot: '18:00 - 23:30',
      status: 'Awaiting payment',
      holdId: holdRes.data.id,
      functionHallFields: {
        eventType: 'Birthday',
        guestCount: 80,
        layout: 'Floating Cocktail',
        package: 'Full Evening Bash',
        addOns: ['Balloon & Neon Theme Decor'],
      },
    },
  });
  assert.equal(bkgRes.status, 201);
  assert.equal(bkgRes.data.baseAmount, 48000);
  assert.equal(bkgRes.data.addOnsAmount, 12000);
  assert.equal(bkgRes.data.gstAmount, 10800);
  assert.equal(bkgRes.data.totalAmount, 70800);

  // Duplicate booking on same (spaceId, startDate, timeSlot) must fail with 409
  const dupRes = await api('/bookings', {
    method: 'POST',
    token: tokens.customer,
    body: {
      spaceId: 'spc_fh_03',
      startDate: '2027-02-14',
      timeSlot: '18:00 - 23:30',
      status: 'Pending',
    },
  });
  assert.equal(dupRes.status, 409);

  // Pay 50% advance for Function Hall -> transitions booking to Confirmed
  const payRes = await api('/payments', {
    method: 'POST',
    token: tokens.customer,
    body: { bookingId: bkgRes.data.id, method: 'UPI' },
  });
  assert.equal(payRes.status, 201);
  assert.equal(payRes.data.paymentType, 'Advance');
  assert.equal(payRes.data.amount, 35400);
  assert.equal(payRes.data.breakdown.advancePercent, 50);
  assert.equal(payRes.data.breakdown.remainingAmount, 35400);

  const updatedBkg = await api(`/bookings/${bkgRes.data.id}`, { token: tokens.customer });
  assert.equal(updatedBkg.data.status, 'Confirmed');

  // Property Staff marks booking Completed
  const completeRes = await api(`/bookings/${bkgRes.data.id}/status`, {
    method: 'PATCH',
    token: tokens.propertyStaff,
    body: { status: 'Completed' },
  });
  assert.equal(completeRes.status, 200);
  assert.equal(completeRes.data.status, 'Completed');
});

test('Refund request & refund complete workflow', async () => {
  const reqRefund = await api('/payments/refund-request', {
    method: 'POST',
    token: tokens.customer,
    body: { bookingId: 'bkg_1001' },
  });
  assert.equal(reqRefund.status, 200);
  assert.equal(reqRefund.data.status, 'Refund pending');

  const compRefund = await api('/payments/refund-complete', {
    method: 'POST',
    token: tokens.propertyAdmin,
    body: { bookingId: 'bkg_1001' },
  });
  assert.equal(compRefund.status, 200);
  assert.equal(compRefund.data.status, 'Refunded');
});

test('Reviews & Admin Stats endpoints', async () => {
  const revRes = await api('/spaces/spc_cw_01/reviews', {
    method: 'POST',
    token: tokens.customer,
    body: {
      rating: 5,
      cleanliness: 5,
      ambience: 5,
      amenities: 4.5,
      staffSupport: 5,
      comment: 'Fantastic Wi-Fi and coffee!',
    },
  });
  assert.equal(revRes.status, 201);

  const spaceReviews = await api('/spaces/spc_cw_01/reviews');
  assert.equal(spaceReviews.status, 200);
  assert.ok(spaceReviews.data.totalReviews >= 2);

  const platStats = await api('/admin/stats', { token: tokens.platformAdmin });
  assert.equal(platStats.status, 200);
  assert.ok(platStats.data.totalSpaces >= 9);
  assert.ok(platStats.data.totalRevenue > 0);

  const propStats = await api('/admin/properties/prop_01/stats', { token: tokens.propertyAdmin });
  assert.equal(propStats.status, 200);
  assert.equal(propStats.data.propertyId, 'prop_01');
});

test('Calendar, blocked date deletion, and partner approval', async () => {
  const calendar = await api('/spaces/spc_fh_03/availability-calendar?month=2027-02');
  assert.equal(calendar.status, 200);
  assert.ok(calendar.data.dates['2027-02-14']);
  const remove = await api('/spaces/spc_cw_01/blocked-dates?date=2026-12-31', { method: 'DELETE', token: tokens.propertyAdmin });
  assert.equal(remove.status, 200);
  const partner = await api('/partners/apply', { method: 'POST', body: { ownerName: 'Test Owner', ownerEmail: 'owner@example.test', ownerPhone: '9000000000', businessName: 'Test Partner', city: 'Hyderabad', spaceCategory: 'Co-Working', spaceTitle: 'Test Coworking Venue', capacity: 20, basePrice: 500, pricingUnit: 'daily' } });
  assert.equal(partner.status, 201);
  const decision = await api(`/partners/applications/${partner.data.id}/decision`, { method: 'PATCH', token: tokens.platformAdmin, body: { status: 'Approved' } });
  assert.equal(decision.status, 200);
  const spaces = await api('/spaces');
  assert.ok(spaces.data.some(s => s.name === 'Test Coworking Venue'));
});

test('Site visit and support conversation', async () => {
  const visit = await api('/site-visits', { method: 'POST', body: { spaceId: 'spc_fh_01', customerName: 'Test Guest', customerPhone: '9000000001', preferredDate: '2027-03-03', timeSlot: '10:00 - 11:00' } });
  assert.equal(visit.status, 201);
  const changed = await api(`/site-visits/${visit.data.id}/status`, { method: 'PATCH', token: tokens.platformAdmin, body: { status: 'Confirmed' } });
  assert.equal(changed.status, 200);
  const sent = await api('/support/messages', { method: 'POST', token: tokens.customer, body: { message: 'Test support request' } });
  assert.equal(sent.status, 201);
  const threadId = sent.data.thread.id;
  const reply = await api(`/support/threads/${threadId}/reply`, { method: 'POST', token: tokens.platformAdmin, body: { message: 'Test response' } });
  assert.equal(reply.status, 201);
  const loaded = await api('/support/my-thread', { token: tokens.customer });
  assert.equal(loaded.status, 200);
  assert.equal(loaded.data.messages.length, 2);
});
